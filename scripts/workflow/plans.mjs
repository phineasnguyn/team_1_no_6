import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

export function ensure(ok, message) {
  if (!ok) throw new Error(message);
}
export function git(...args) {
  return execFileSync("git", args, {
    encoding: "utf8",
    maxBuffer: 16 * 1024 * 1024,
    stdio: ["ignore", "pipe", "pipe"],
  });
}
export const split = (data) => data.split("\0").filter(Boolean);
export const hash = (text) => createHash("sha256").update(text).digest("hex");
export const checklist = "docs/requirements/checkpoints.md";
export const prefix = "docs/plans/";
const legacy = new Set(
  ["setup.md", "checkout.md", "t5.md"].map(
    (file) => prefix + "completed/" + file,
  ),
);

export function isPlan(file) {
  return (
    /^docs\/plans\/(active|completed)\/[^/]+\.md$/.test(file) &&
    !legacy.has(file)
  );
}
export const governed = (file) =>
  file.startsWith("docs/requirements/") ||
  (!file.startsWith("docs/") &&
    !["README.md", "CONTRIBUTING.md"].includes(file));
export function inScope(file, scope) {
  return scope.some((entry) =>
    entry.endsWith("/") ? file.startsWith(entry) : file === entry,
  );
}
// Keep this shipped collection allowlist in sync with both .gitignore and final-api/.dockerignore.
const COLLECTION_DIR = "final-api/web/collection";
const COLLECTION_PATH_RE =
  /^(?:\.[\\/]|[\\/])*final-api[\\/]+web[\\/]+collection(?:[\\/]|$)/i;
const SHIPPED_COLLECTION_FILES = new Set(
  [0, 5, 7, 9, 12, 13, 14, 16, 17, 18, 19, 20, 21, 22, 24, 25, 26].map(
    (id) => `${COLLECTION_DIR}/${id}.jpg`,
  ),
);

export function allowedPath(file) {
  ensure(
    !/(^|\/)(?:\.env(?:\..*)?|node_modules|vendor|\.idea|\.vscode|playwright-report|test-results)(?:\/|$)|\.(?:key|pem|pfx|log|local)$|^output\/|^final-api\/(?:batch\/log\/|web\/avatar\/(?!\.gitkeep$))/i.test(
      file,
    ) || file === ".env.example",
    "Tệp riêng hoặc sinh tự động, bỏ khỏi stage: " + file,
  );
  if (COLLECTION_PATH_RE.test(file)) {
    ensure(
      SHIPPED_COLLECTION_FILES.has(file),
      "Tệp riêng trong collection chưa cho phép phát hành, bỏ khỏi stage: " +
        file,
    );
  }
}

// Use the object ids of the index or commit. Never read working files for an index decision.
export function snapshot(ref) {
  const files = new Map();
  for (const entry of split(git("ls-tree", "-rz", ref))) {
    const [meta, name] = [
      entry.slice(0, entry.indexOf("\t")),
      entry.slice(entry.indexOf("\t") + 1),
    ];
    files.set(name, meta);
  }
  const cache = new Map();
  return {
    files,
    read(file) {
      ensure(files.has(file), "Thiếu " + file);
      if (!cache.has(file))
        cache.set(file, git("cat-file", "blob", files.get(file).split(" ")[2]));
      return cache.get(file);
    },
    digest() {
      return hash(JSON.stringify([...files].filter(([f]) => governed(f))));
    },
  };
}
export function worktree() {
  const names = split(
    git(
      "ls-files",
      "--cached",
      "--others",
      "--exclude-standard",
      "-z",
      "--",
      "docs/plans",
      "docs/requirements",
    ),
  );
  const files = new Map(names.map((name) => [name, null]));
  for (const name of split(git("ls-files", "-d", "-z"))) files.delete(name);
  return { files, read: (file) => readFileSync(resolve(file), "utf8") };
}

export function validId(id, requirements) {
  ensure(
    /^OPS-\d{3,}$/.test(id) ||
      (/^(?:T[245]|NC)-[ABC]\d{2}(?:-\d+)?$/.test(id) &&
        requirements.includes(
          "| " + id.split("-").slice(0, 2).join("-") + " |",
        )),
    "Mã việc chưa có trong checklist. Dùng mã mục, mã có hậu tố số hoặc OPS-001.",
  );
}
export function proof(view, id, data) {
  const { gate, at } = data.evidence;
  return hash(JSON.stringify([id, data.scope, gate, at, view.digest()]));
}
export function journal(text) {
  return (
    text
      .split(/^## Nhật ký\r?$/m)[1]
      ?.split(/^## /m)[0]
      .split(/\r?\n/)
      .filter((l) => l.startsWith("- ")) ?? []
  );
}
export function parse(file, text, requirements) {
  const id = file.split("/").at(-1).slice(0, -3);
  validId(id, requirements);
  const block = text.match(/^```json\r?\n([\s\S]*?)\r?\n```$/m);
  ensure(block, file + " cần khối JSON. Xem PLANS.md.");
  let data;
  try {
    data = JSON.parse(block[1]);
  } catch {
    throw new Error("JSON không hợp lệ trong " + file);
  }
  const title = text.match(/^# (.+)$/m)?.[1]?.trim();
  const { status, scope, reason, evidence } = data;
  ensure(
    title && ["todo", "doing", "blocked", "done"].includes(status),
    file + " thiếu tiêu đề hoặc sai status.",
  );
  ensure(
    file ===
      prefix + (status === "done" ? "completed/" : "active/") + id + ".md",
    file + " sai thư mục cho trạng thái " + status,
  );
  ensure(
    Array.isArray(scope) &&
      scope.length &&
      scope.every(
        (s) =>
          typeof s === "string" &&
          s.trim() === s &&
          s &&
          !/^[./]\/|^\/|[\x00-\x1f\\*?:]|\/\/|(?:^|\/)\.{1,2}(?:\/|$)/.test(s),
      ),
    file +
      " cần scope gồm đường dẫn tương đối cụ thể, thư mục kết thúc bằng /.",
  );
  ensure(
    status !== "blocked" || (typeof reason === "string" && reason.trim()),
    id + " thiếu lý do bị chặn.",
  );
  const checks = [...text.matchAll(/^- \[([ xX])\] (.+)$/gm)];
  ensure(
    checks.length && checks.every((c) => c[2].trim()),
    id + " cần tiêu chí dạng - [ ] ...",
  );
  ensure(
    /^## Nhật ký\r?\n(?:\r?\n)?- \S.+/m.test(text),
    id + " thiếu nhật ký.",
  );
  if (status === "done") {
    const sensitive =
      /^(?:database\/|final-api\/(?:login\.php|user\/|admin\/(?:order|users)\.php|shop\/(?:checkout|order_cancel|cart)\.php|app\/(?:common\/auth\.php|model\/(?:order|cart|accounts|products|profile)\.php)))/;
    if (
      scope.some(
        (p) =>
          sensitive.test(p) ||
          [
            "database/",
            "final-api/",
            "final-api/app/",
            "final-api/app/model/",
            "final-api/shop/",
            "final-api/admin/",
            "final-api/app/common/",
          ].includes(p),
      )
    ) {
      ensure(
        evidence?.gate === "full",
        "Thay đổi nhạy cảm cần finish " + id + " full trên DB thử.",
      );
      ensure(
        /^## Review\r?\n(?:\r?\n)?\S.+/m.test(text),
        "Bổ sung ## Review và ghi kết quả rà soát độc lập hoặc giới hạn.",
      );
    }
    ensure(
      checks.every((c) => c[1] !== " "),
      id + " còn tiêu chí chưa đạt.",
    );
    ensure(
      /^## Kết quả\r?\n(?:\r?\n)?\S.+/m.test(text),
      id + " cần kết quả kiểm thử và giới hạn.",
    );
    ensure(
      ["quick", "full"].includes(evidence?.gate) &&
        /^[0-9a-f]{64}$/.test(evidence.digest) &&
        Number.isFinite(Date.parse(evidence.at)),
      id + " thiếu bằng chứng. Dùng node scripts/task.mjs finish " + id,
    );
  } else ensure(!evidence, id + " chưa đóng, hãy bỏ evidence cũ.");
  return {
    file,
    id,
    title,
    text,
    data,
    block: block[0],
    status,
    scope,
    checks: checks.length,
    passed: checks.filter((c) => c[1] !== " ").length,
  };
}
export function board(view) {
  const tasks = new Map();
  for (const file of view.files.keys()) {
    if (!isPlan(file)) continue;
    const task = parse(file, view.read(file), view.read(checklist));
    ensure(!tasks.has(task.id), "Mã trùng " + task.id);
    tasks.set(task.id, task);
  }
  ensure(
    [...tasks.values()].filter((t) => t.status === "doing").length <= 1,
    "Chỉ để một việc doing trên nhánh cá nhân. Hoàn thành hoặc ghi lý do tạm dừng việc trước.",
  );
  return tasks;
}
export function workingChanges() {
  return [
    ...new Set([
      ...split(git("diff", "--no-renames", "--name-only", "-z", "HEAD", "--")),
      ...split(git("ls-files", "--others", "--exclude-standard", "-z")),
    ]),
  ];
}
export function ownPatch(paths, tasks) {
  const plan = [...tasks.values()].find((t) => t.status === "doing");
  for (const name of paths.filter(governed)) {
    ensure(
      plan,
      "Chưa có việc doing. Xem node scripts/task.mjs list và PLANS.md trước khi sửa mã.",
    );
    ensure(
      inScope(name, plan.scope),
      "Ngoài scope " +
        plan.id +
        ": " +
        name +
        ". Đối chiếu yêu cầu trước khi sửa kế hoạch.",
    );
  }
}
