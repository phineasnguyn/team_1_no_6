import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import process from "node:process";
import {
  board,
  worktree,
  inScope,
  allowedPath,
  git,
  hash,
} from "./workflow/plans.mjs";

const ROOTS = ["scripts/", "tests/", "final-frontend/src/", "final-api/app/"];
const EXTS = new Set([".mjs", ".js", ".vue", ".css", ".php"]);
const BAD_SEG = new Set([
  "node_modules",
  "vendor",
  "__proto__",
  "constructor",
  "prototype",
]);
const WIN_DEV = /^(con|prn|aux|nul|com[1-9]|lpt[1-9])(\..*)?$/i;
const SAFE_SEG = /^[A-Za-z0-9_-]+(?:\.[A-Za-z0-9_-]+)*$/;
const SECRET_RE =
  /-----BEGIN [A-Z0-9 ]*PRIVATE KEY-----|\b(?:AIza[0-9A-Za-z_-]{20,}|A(?:KIA|SIA)[0-9A-Z]{16}|sk-[A-Za-z0-9_-]{16,}|gh[pousr]_[A-Za-z0-9_]{20,}|github_pat_[A-Za-z0-9_]{20,}|xox[baprs]-[A-Za-z0-9-]{10,}|eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,})\b|\bBearer\s+[A-Za-z0-9._~+/=-]{16,}|\b[a-z][a-z0-9+.-]*:\/\/[^/\s:@]+:[^/\s@]+@|(?:^|[^A-Za-z0-9])[A-Za-z0-9_]*?(?:api[_-]?key|secret|token|password|passwd|pwd|private[_-]?key|access[_-]?key)\s*[:=]\s*["']?(?!(?:string|number|boolean|null|undefined|true|false)\b)[^\s"']{8,}/i;
const SCHEMA =
  '{"type":"object","properties":{"code":{"type":"string"}},"required":["code"],"additionalProperties":false}';
const MAX_BRIEF = 6000;
const MAX_CODE = 120_000;

const fail = (msg) => {
  throw Object.assign(new Error(msg), { safe: true });
};

export function validate(tasks, id, target, brief) {
  if (!(tasks instanceof Map) || typeof id !== "string" || !id.trim())
    fail("Mã tác vụ không hợp lệ.");
  const task = tasks.get(id);
  if (!task || task.status !== "doing")
    fail("Tác vụ không tồn tại hoặc không ở trạng thái doing.");
  if ([...tasks.values()].filter((t) => t?.status === "doing").length !== 1)
    fail("Chỉ cho phép một tác vụ doing.");
  if (typeof target !== "string" || !target || target !== target.trim())
    fail("Đường dẫn mục tiêu không hợp lệ.");
  if (
    target.includes("\\") ||
    target.startsWith("/") ||
    path.isAbsolute(target) ||
    target.includes(":")
  )
    fail("Không chấp nhận đường dẫn tuyệt đối hoặc dấu gạch chéo ngược.");
  if (
    target
      .split("/")
      .some(
        (p) =>
          !p ||
          p.startsWith(".") ||
          !SAFE_SEG.test(p) ||
          WIN_DEV.test(p) ||
          BAD_SEG.has(p.toLowerCase()),
      )
  )
    fail("Đường dẫn chứa tên tệp hoặc thư mục không an toàn.");
  if (
    !ROOTS.some((r) => target.startsWith(r) && target.length > r.length) ||
    !EXTS.has(path.posix.extname(target))
  )
    fail("Mục tiêu phải nằm trong thư mục và định dạng mã nguồn cho phép.");
  try {
    allowedPath(target);
  } catch {
    fail("Đường dẫn mục tiêu thuộc phạm vi riêng tư bị chặn.");
  }
  if (!inScope(target, task.scope))
    fail("Đường dẫn mục tiêu nằm ngoài phạm vi (scope) của tác vụ.");
  if (
    typeof brief !== "string" ||
    !brief.trim() ||
    brief.length > MAX_BRIEF ||
    brief.includes("\0")
  )
    fail("Nội dung brief trống, không hợp lệ hoặc vượt quá 6000 ký tự.");
  if (
    /\b[\w.+-]+@[\w.-]+\.[a-z]{2,}\b|(?:\b[a-z]:[\\/]|\/Users\/|\/home\/)|(?:cookie|authorization|phpsessid|session[_-]?id|smtp[_-]?pass|password|token|api[_-]?key|secret)["']?\s*[:=]\s*\S/i.test(
      brief,
    ) ||
    SECRET_RE.test(brief)
  )
    fail("Nội dung brief có dấu hiệu chứa thông tin bí mật.");
  return { id, target, brief: brief.trim() };
}

export function unpack(cliResult) {
  let data = cliResult;
  if (typeof cliResult === "string") {
    try {
      data = JSON.parse(cliResult);
    } catch {
      fail("Phản hồi từ agy không phải JSON hợp lệ.");
    }
  }
  if (!data || typeof data !== "object" || data.status !== "SUCCESS")
    fail("Trạng thái phản hồi từ agy không thành công.");
  const code = data.structured_output?.code;
  if (
    typeof code !== "string" ||
    !code.trim() ||
    code.includes("\0") ||
    Buffer.byteLength(code, "utf8") > MAX_CODE
  )
    fail("Mã nguồn trả về trống hoặc vượt giới hạn kích thước.");
  return code;
}

function resolveAgyBin() {
  if (process.platform !== "win32") return "agy";
  const base = process.env.LOCALAPPDATA;
  const bin =
    base && path.isAbsolute(base)
      ? path.join(base, "agy", "bin", "agy.exe")
      : "";
  if (!bin || !fs.existsSync(bin))
    fail("Không tìm thấy agy.exe tại LOCALAPPDATA/agy/bin/agy.exe.");
  return bin;
}

function main() {
  const argv = process.argv.slice(2);
  const send = argv[2] === "--send";
  if (
    (argv.length !== 2 && !(argv.length === 3 && send)) ||
    argv[0].startsWith("-") ||
    argv[1].startsWith("-")
  )
    fail(
      "Cách dùng: node scripts/agy-task.mjs <ID> <target> [--send] (nhập brief qua stdin).",
    );
  const [id, target] = argv;
  const brief = process.stdin.isTTY ? "" : fs.readFileSync(0, "utf8");
  const checked = validate(board(worktree()), id, target, brief);
  if (!send)
    return void console.log(
      `Chạy thử hợp lệ: ${checked.id} -> ${checked.target}. Thêm --send để gửi yêu cầu.`,
    );
  const stamp = () => {
    const task = board(worktree()).get(id);
    const head = git("rev-parse", "HEAD").trim();
    const branch = git("branch", "--show-current").trim();
    if (!branch || branch === "main") fail("Hãy dùng nhánh công việc riêng.");
    const source = fs.existsSync(target) ? hash(fs.readFileSync(target)) : null;
    return { id, target, branch, head, source, plan: hash(task.text) };
  };
  const before = stamp();
  const bin = resolveAgyBin();
  const prompt = `Do not call tools, run commands, or access files. Return only source code text in JSON field "code".\nTarget: ${checked.target}\nBrief:\n${checked.brief}`;
  const runDir = fs.mkdtempSync(path.join(os.tmpdir(), "agy-run-"));
  let proc;
  try {
    const args = [
      "--mode",
      "plan",
      "--model",
      "gemini-4-carbon-medium",
      "--output-format",
      "json",
      "--print-timeout",
      "300s",
      "--json-schema",
      SCHEMA,
      "-p",
      prompt,
    ];
    proc = spawnSync(bin, args, {
      cwd: runDir,
      shell: false,
      windowsHide: true,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
      timeout: 315_000,
      maxBuffer: 2 * 1024 * 1024,
    });
  } finally {
    if (fs.readdirSync(runDir).length)
      fail("Có tệp phát sinh trong thư mục thử. Kiểm tra thủ công.");
    fs.rmdirSync(runDir);
  }
  if (proc.error || proc.status !== 0 || !proc.stdout)
    fail("Lệnh agy thất bại hoặc quá thời gian chờ.");
  const code = unpack(proc.stdout);
  validate(board(worktree()), id, target, brief);
  if (JSON.stringify(stamp()) !== JSON.stringify(before))
    fail("Nhánh, kế hoạch hoặc tệp đích đã thay đổi. Bỏ đề xuất cũ.");
  const outDir = fs.mkdtempSync(path.join(os.tmpdir(), "agy-proposal-"));
  fs.writeFileSync(path.join(outDir, "proposal.txt"), code, {
    encoding: "utf8",
    flag: "wx",
    mode: 0o600,
  });
  fs.writeFileSync(
    path.join(outDir, "target.json"),
    JSON.stringify(before, null, 2),
    { encoding: "utf8", flag: "wx", mode: 0o600 },
  );
  console.log(`Đã lưu đề xuất tại: ${outDir}`);
}

if (import.meta.main) {
  try {
    main();
  } catch (err) {
    console.error(
      err?.safe ? err.message : "Đã xảy ra lỗi khi thực thi tác vụ.",
    );
    process.exitCode = 1;
  }
}
