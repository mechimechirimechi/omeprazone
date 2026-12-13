// Pemindai rahasia: working tree (berkas terlacak), seluruh riwayat git, dan bundle klien .next/static.
// Keluar dengan kode 1 bila ada temuan. Tidak pernah mencetak nilai lengkap (dipotong).
import { execSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const PATTERNS = [
  ["jwt", /eyJ[A-Za-z0-9_-]{15,}\.eyJ[A-Za-z0-9_-]{15,}\.[A-Za-z0-9_-]{10,}/],
  ["supabase-secret", /sb_secret_[A-Za-z0-9_-]{16,}/],
  ["private-key", /-----BEGIN [A-Z ]*PRIVATE KEY-----/],
  ["github-token", /gh[pousr]_[A-Za-z0-9]{30,}/],
  ["service-role-assign", /SUPABASE_SERVICE_ROLE_KEY\s*=\s*['"]?(?!sb_secret_\.\.\.|<|$)[A-Za-z0-9_.-]{20,}/m],
];
const mask = (s) => `${s.slice(0, 6)}…(${s.length} char)`;
const findings = [];
const scan = (where, text) => {
  for (const [id, re] of PATTERNS) {
    const g = new RegExp(re.source, re.flags.includes("g") ? re.flags : re.flags + "g");
    for (const m of text.matchAll(g)) findings.push({ where, id, sample: mask(m[0]) });
  }
};

const tracked = execSync("git ls-files -z", { encoding: "utf8" }).split("\0").filter(Boolean);
for (const f of tracked) {
  if (/\.(png|jpg|ico|webp|ogg|mp3|woff2?)$/i.test(f) || f === "package-lock.json") continue;
  try { scan(`tree:${f}`, fs.readFileSync(f, "utf8")); } catch {}
}
const history = execSync("git log -p --all --no-color", { encoding: "utf8", maxBuffer: 1 << 30 });
scan("git-history", history);

let bundleFiles = 0;
const walk = (d) => {
  if (!fs.existsSync(d)) return;
  for (const f of fs.readdirSync(d)) {
    const p = path.join(d, f);
    if (fs.statSync(p).isDirectory()) walk(p);
    else if (/\.(js|css|html|json)$/.test(p)) {
      bundleFiles += 1;
      const t = fs.readFileSync(p, "utf8");
      scan(`bundle:${p}`, t);
      if (t.includes("SUPABASE_SERVICE_ROLE_KEY")) findings.push({ where: `bundle:${p}`, id: "service-role-name-in-client", sample: "SUPABASE_SERVICE_ROLE_KEY" });
    }
  }
};
walk(".next/static");

const ignoredEnv = execSync("git check-ignore .env.local .env .env.production || true", { encoding: "utf8" });
const envTracked = tracked.filter((f) => /^\.env/.test(f) && f !== ".env.example");
if (envTracked.length) findings.push({ where: envTracked.join(","), id: "env-tracked", sample: "-" });

const out = { trackedFiles: tracked.length, bundleFiles, envIgnored: ignoredEnv.trim().split("\n").filter(Boolean), findings };
fs.mkdirSync("reports/security", { recursive: true });
fs.writeFileSync("reports/security/secrets.json", JSON.stringify(out, null, 2));
console.log(`scan-secrets: ${tracked.length} berkas, riwayat git, ${bundleFiles} berkas bundle → ${findings.length} temuan`);
for (const f of findings) console.log(` - ${f.id} @ ${f.where}: ${f.sample}`);
process.exit(findings.length ? 1 : 0);
