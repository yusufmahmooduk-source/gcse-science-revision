// Static file server for the exported site in out/, plus the AI marking endpoint.
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { markAnswer, examinerAvailable } from "./examiner.mjs";

const root = path.resolve("out");
const port = Number(process.env.PORT) || 3000;
const types = {
  ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8", ".svg": "image/svg+xml", ".png": "image/png", ".ico": "image/x-icon",
  ".txt": "text/plain; charset=utf-8", ".woff2": "font/woff2", ".webp": "image/webp",
};

function resolveFile(urlPath) {
  let p = decodeURIComponent(urlPath.split("?")[0]);
  const full = path.normalize(path.join(root, p));
  if (!full.startsWith(root)) return null;
  for (const c of [full, path.join(full, "index.html"), full + ".html"]) {
    try { if (fs.statSync(c).isFile()) return c; } catch {}
  }
  return null;
}

// ---------- Marking API ----------
const questions = new Map();
for (const f of ["biology", "chemistry", "physics", "practicals"]) {
  try {
    const d = JSON.parse(fs.readFileSync(path.join(root, "data", `${f}.json`), "utf8"));
    for (const q of d.questions) if (q.type === "short" || q.type === "extended") questions.set(q.id, q);
  } catch {}
}

// Cost guards: per-visitor and whole-site limits per day (UTC).
const PER_VISITOR = Number(process.env.MARK_LIMIT_PER_VISITOR) || 60;
const PER_DAY = Number(process.env.MARK_LIMIT_PER_DAY) || 500;
let day = "";
let dayTotal = 0;
const perIp = new Map();
function allow(ip) {
  const today = new Date().toISOString().slice(0, 10);
  if (today !== day) {
    day = today;
    dayTotal = 0;
    perIp.clear();
  }
  const n = perIp.get(ip) ?? 0;
  if (n >= PER_VISITOR) return "visitor";
  if (dayTotal >= PER_DAY) return "site";
  perIp.set(ip, n + 1);
  dayTotal++;
  return null;
}

function sendJson(res, status, body) {
  res.writeHead(status, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" });
  res.end(JSON.stringify(body));
}

function handleMark(req, res) {
  let body = "";
  req.on("data", (c) => {
    body += c;
    if (body.length > 20000) req.destroy();
  });
  req.on("end", async () => {
    let qid, answer;
    try {
      ({ qid, answer } = JSON.parse(body));
    } catch {
      return sendJson(res, 400, { error: "bad_request" });
    }
    const q = questions.get(String(qid));
    if (!q || typeof answer !== "string") return sendJson(res, 400, { error: "bad_request" });
    answer = answer.trim().slice(0, 4000);
    if (!answer) return sendJson(res, 200, { score: 0, max: q.marks, points: [], level: "", summary: "You didn't write an answer, so no marks can be awarded. In the exam, always write something: a sensible attempt can earn marks.", examTip: "Never leave a written question blank." });
    if (!examinerAvailable()) return sendJson(res, 503, { error: "unavailable" });
    const ip = String(req.headers["x-forwarded-for"] || req.socket.remoteAddress || "").split(",")[0].trim();
    const limited = allow(ip);
    if (limited) return sendJson(res, 429, { error: limited === "visitor" ? "visitor_limit" : "site_limit" });
    try {
      sendJson(res, 200, await markAnswer(q, answer));
    } catch (e) {
      console.error("marking failed:", e?.code || "", e?.status || "", e?.message);
      sendJson(res, 502, { error: e?.code || "failed" });
    }
  });
}

http.createServer((req, res) => {
  const urlPath = (req.url || "/").split("?")[0];
  if (urlPath === "/api/mark") {
    if (req.method !== "POST") return sendJson(res, 405, { error: "method" });
    return handleMark(req, res);
  }
  if (urlPath === "/api/status") return sendJson(res, 200, { examiner: examinerAvailable() });
  let file;
  try { file = resolveFile(req.url || "/"); } catch { file = null; }
  const status = file ? 200 : 404;
  file = file || path.join(root, "404.html");
  const ext = path.extname(file);
  const headers = { "Content-Type": types[ext] || "application/octet-stream", "X-Content-Type-Options": "nosniff" };
  // Hashed build files never change; everything else (pages, data) must be re-checked
  // on every visit so a new deploy can never be mixed with old cached pieces.
  headers["Cache-Control"] = file.includes(`${path.sep}_next${path.sep}static${path.sep}`) ? "public, max-age=31536000, immutable" : "no-cache";
  try {
    const st = fs.statSync(file);
    const etag = `W/"${st.size.toString(16)}-${Math.floor(st.mtimeMs).toString(16)}"`;
    headers["ETag"] = etag;
    if (req.headers["if-none-match"] === etag && status === 200) {
      res.writeHead(304, headers);
      return res.end();
    }
  } catch {}
  res.writeHead(status, headers);
  if (req.method === "HEAD") return res.end();
  fs.createReadStream(file).on("error", () => res.end()).pipe(res);
}).listen(port, "0.0.0.0", () => console.log(`Serving out/ on port ${port}; ${questions.size} markable questions; AI examiner ${examinerAvailable() ? "on" : "off"}`));
