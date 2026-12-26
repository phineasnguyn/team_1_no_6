import {
  mkdirSync,
  writeFileSync,
  existsSync,
  readFileSync,
  readdirSync,
} from "node:fs";
import { spawnSync, execFileSync } from "node:child_process";
import { join, resolve } from "node:path";
import {
  git,
  split,
  ensure,
  proof,
  journal,
  board,
  snapshot,
  allowedPath,
  governed,
  isPlan,
  inScope,
} from "./plans.mjs";

// Commits through the existing checkpoint-t2.1 tag predate this policy.
const legacy = "ff0b09431211caec0a836ec2466faf47a311c534";
// This independent T4 line started before the hooks were introduced.
const t4Base = "db99b37b017df3e239c3db37dee03a019a08c815";
// These two ancestors establish provenance only. Both histories still need evidence.
const releasedT2 = "359a7e414b70e70cfe1f0e1654492ede76c98108";
const reviewedT4 = "ee8f5be3039cf584b9cf7bd21841754ecd77b5a1";
const t5Base = "4afe3fc38b41e609805cccdf60a9a48183572664";
const candidateT4 = "1c79e93a28aa0f624a2b154546999b3b0d19db0d";
const reviewedT5 = "1108af30e33f3e3404556c8aafae796e636f13fd";
// Work branches must include the published T5.1 tree in their history.
// It is a provenance check, never an exemption from commit verification.
const releasedT51 = "49545ff2e2c41218545a3bd252403c30eb22e87b";
const nullOid = /^0+$/;
const has = (...args) =>
  spawnSync("git", args, { stdio: "ignore" }).status === 0;
const gitDir = () => git("rev-parse", "--absolute-git-dir").trim();
const readConfig = () =>
  has("config", "--get", "core.hooksPath")
    ? git("config", "--get", "core.hooksPath").trim()
    : null;
export function install(remove = false) {
  const current = readConfig();
  const target =
    git("rev-parse", "--path-format=absolute", "--git-common-dir").trim() +
    "/winter-hooks";
  if (remove) {
    ensure(
      current === target && has("config", "--local", "--get", "core.hooksPath"),
      "Không có cấu hình hook riêng để gỡ.",
    );
    git("config", "--local", "--unset", "core.hooksPath");
    return;
  }
  ensure(
    current === null || current === target,
    "Đã có core.hooksPath khác. Giữ nguyên và đối chiếu hook đang dùng.",
  );
  if (current === null) {
    const dir = git("rev-parse", "--git-path", "hooks").trim();
    const conflicts =
      existsSync(dir) && readdirSync(dir).filter((f) => !f.endsWith(".sample"));
    ensure(
      !conflicts?.length,
      "Đã có hook riêng trong " + dir + ". Kiểm tra trước khi cài.",
    );
  }
  const names = ["pre-commit", "commit-msg", "pre-push"];
  const driver = readFileSync(".githooks/dispatch", "utf8");
  mkdirSync(target, { recursive: true });
  for (const name of names) {
    ensure(existsSync(".githooks/" + name), "Thiếu " + name);
    const path = join(target, name);
    if (existsSync(path))
      ensure(
        readFileSync(path, "utf8").startsWith("#!/bin/sh\n# winter-managed\n"),
        "Không ghi đè " + path,
      );
    writeFileSync(path, driver, { mode: 0o755 });
  }
  git("config", "--local", "core.hooksPath", target);
  console.log("Hook cục bộ: " + git("rev-parse", "--git-path", "hooks").trim());
}
function assertMessage(message, id, merge) {
  const subject =
    message
      .split(/\r?\n/)
      .find((line) => line.trim() && !line.startsWith("#")) ?? "";
  if (merge && /^Merge /.test(subject)) return;
  ensure(
    /^(feat|fix|docs|test|refactor|perf|build|ci|chore|revert|style)(\([^)]+\))?!?: \S/.test(
      subject,
    ),
    "Dùng Conventional Commits, ví dụ fix(cart): kiểm tra số lượng [T4-C16]",
  );
  if (id)
    ensure(
      subject.endsWith("[" + id + "]") || subject.includes("(" + id + "):"),
      "Thêm [" + id + "] vào cuối tiêu đề commit.",
    );
}

export function verifyChange(view, previous, changes, message, merge = false) {
  const paths = changes.filter(governed);
  for (const file of changes) if (view.files.has(file)) allowedPath(file);
  const tasks = board(view);
  const updated = [...tasks.values()].filter((t) => changes.includes(t.file));
  const closing = updated.filter((t) => t.status === "done");
  for (const file of changes.filter(isPlan)) {
    if (!view.files.has(file)) {
      const replacement = file.replace("/active/", "/completed/");
      ensure(
        file !== replacement && closing.some((t) => t.file === replacement),
        "Không xóa kế hoạch " +
          file +
          ". Hãy ghi lý do tạm dừng hoặc dùng finish.",
      );
    }
  }
  ensure(closing.length <= 1, "Tách mỗi lần đóng việc thành một commit.");
  const candidates = updated.filter((t) =>
    ["doing", "done"].includes(t.status),
  );
  const owner = closing[0] ?? candidates[0];
  if (paths.length) {
    ensure(
      candidates.length === 1,
      "Cần stage một kế hoạch doing hoặc vừa đóng kèm nhật ký. Xem node scripts/task.mjs list.",
    );
    if (owner.status === "doing" && previous?.files.has(owner.file)) {
      const old = journal(previous.read(owner.file));
      ensure(
        journal(owner.text).some((entry) => !old.includes(entry)),
        "Bổ sung một dòng mới vào Nhật ký của " + owner.id,
      );
    }
    for (const path of paths)
      ensure(
        inScope(path, owner.scope),
        path +
          " ngoài scope " +
          owner.id +
          ". Tách thay đổi hoặc cập nhật kế hoạch.",
      );
  }
  if (closing.length) {
    ensure(
      !previous?.files.has(owner.file),
      "Mã việc đã đóng. Tạo mã có hậu tố cho lần sửa sau.",
    );
    ensure(
      changes.includes("docs/progress.md") &&
        view
          .read("docs/progress.md")
          .includes(
            "plans/completed/" +
              owner.id +
              ".md) · PASS " +
              owner.data.evidence.gate,
          ),
      "Thiếu liên kết bàn giao trong docs/progress.md.",
    );
    ensure(
      owner.data.evidence.digest === proof(view, owner.id, owner.data),
      "Mã đã đổi sau kiểm thử " + owner.id + ". Chạy lại bước xác minh.",
    );
  }
  if (message !== undefined)
    assertMessage(
      message,
      paths.length || closing.length ? owner.id : null,
      merge,
    );
}

function lintIndexed(view, changes) {
  for (const file of changes.filter((f) => view.files.has(f))) {
    const run = (bin, args, cwd = ".") => {
      const r = spawnSync(bin, args, {
        cwd,
        input: view.read(file),
        encoding: "utf8",
      });
      ensure(
        r.status === 0,
        file +
          " không đạt. " +
          (r.error?.message ?? r.stderr ?? "") +
          (r.stdout ?? ""),
      );
    };
    if (/\.(?:mjs|cjs|js)$/.test(file))
      run(process.execPath, [
        "--check",
        "--input-type=" + (file.endsWith(".cjs") ? "commonjs" : "module"),
      ]);
    if (file.endsWith(".json")) {
      try {
        JSON.parse(view.read(file));
      } catch {
        throw Error("JSON sai: " + file);
      }
    }
    if (file.endsWith(".php")) {
      const r = spawnSync("php", ["-v"], { stdio: "ignore" });
      if (r.status === 0) run("php", ["-l"]);
      else run("docker", ["compose", "exec", "-T", "api", "php", "-l"]);
    }
    if (/^final-frontend\/src\/.*\.(js|vue|css)$/.test(file)) {
      const name = file.slice("final-frontend/".length);
      const bin = "node_modules/";
      if (!file.endsWith(".css"))
        run(
          process.execPath,
          [bin + "eslint/bin/eslint.js", "--stdin", "--stdin-filename", name],
          "final-frontend",
        );
      run(
        process.execPath,
        [
          bin + "prettier/bin/prettier.cjs",
          "--check",
          "--stdin-filepath",
          name,
        ],
        "final-frontend",
      );
    }
  }
}
function indexGate(messageFile) {
  const view = snapshot(git("write-tree").trim());
  const previous = has("rev-parse", "--verify", "HEAD")
    ? snapshot("HEAD")
    : null;
  const against = (ref = []) =>
    split(
      git(
        "diff",
        "--cached",
        "--no-renames",
        "--name-only",
        "-z",
        ...ref,
        "--",
      ),
    );
  let paths = against();
  const merging = existsSync(join(gitDir(), "MERGE_HEAD"));
  if (merging) {
    for (const parent of readFileSync(join(gitDir(), "MERGE_HEAD"), "utf8")
      .trim()
      .split(/\s+/)) {
      const fromParent = new Set(against([parent]));
      paths = paths.filter((path) => fromParent.has(path));
    }
  }
  const message = messageFile ? readFileSync(messageFile, "utf8") : undefined;
  verifyChange(view, previous, paths, message, merging);
  if (!messageFile) {
    git("diff", "--cached", "--check");
    lintIndexed(view, paths);
  }
}
function releaseGate(view, branch, end, prior, stage) {
  const t4 = [
    "final-api/app/common/mail.php",
    "final-api/app/common/upload.php",
    ...["accounts", "cart", "order", "products"].map(
      (n) => "final-api/app/model/" + n + ".php",
    ),
    "final-frontend/src/components/Filters.vue",
    "final-frontend/src/components/PhotoField.vue",
    "final-frontend/src/components/ZoomPhoto.vue",
    "final-frontend/src/details.css",
    "database/03-orders.sql",
    "final-api/shop/cart.php",
    "final-api/shop/checkout.php",
    ...["order", "products", "users"].map(
      (n) => "final-api/admin/" + n + ".php",
    ),
    ...["activate", "forgot", "register"].map(
      (n) => "final-api/user/" + n + ".php",
    ),
    ...["Account", "Products", "Users", "Cart", "Orders"].map(
      (n) => "final-frontend/src/views/" + n + ".vue",
    ),
  ];
  const t5 = [
    "final-api/app/model/profile.php",
    "final-api/app/model/report.php",
    "final-frontend/src/components/ReportChart.vue",
    "scripts/winter.cron",
    "database/04-history.sql",
    "final-api/admin/report.php",
    "final-api/user/profile.php",
    "final-api/shop/orders.php",
    "final-api/shop/order_cancel.php",
    "final-api/batch/delete_inactive_users.php",
    "final-frontend/src/views/Report.vue",
    "final-frontend/src/views/Profile.vue",
  ];
  const excluded = stage === "T2" ? [...t4, ...t5] : stage === "T4" ? t5 : [];
  for (const file of excluded)
    ensure(
      !view.files.has(file),
      branch + " đang ở " + stage + ". Phát hiện " + file + ". Không đẩy sớm.",
    );
  if (excluded.length)
    ensure(
      !git(
        "rev-list",
        "--full-history",
        "-1",
        end,
        ...prior,
        "--",
        ...excluded,
      ).trim(),
      "Lịch sử đưa vào " +
        branch +
        " có nội dung sau " +
        stage +
        ". Tách nhánh nộp đúng mốc.",
    );
}
export function range(base, tip, branch) {
  const end = git(
    "rev-parse",
    "--verify",
    "--end-of-options",
    tip + "^{commit}",
  ).trim();
  const prior =
    base && !nullOid.test(base)
      ? git(
          "rev-parse",
          "--verify",
          "--end-of-options",
          base + "^{commit}",
        ).trim()
      : null;
  const exclusions = prior ? ["^" + prior] : [];
  const final = snapshot(end);
  const onT4 = has("merge-base", "--is-ancestor", t4Base, end);
  // Keep the trusted T2 tag as the historical boundary for T2 release checks.
  if (has("merge-base", "--is-ancestor", legacy, end))
    exclusions.push("^" + legacy);
  const t4Release =
    branch === "release/t4" ||
    /^refs\/tags\/checkpoint-t4(?:\.\d+)*$/.test(branch);
  const t5Release =
    branch === "release/t5" ||
    /^refs\/tags\/checkpoint-t5(?:\.\d+)*$/.test(branch);
  const t5Work =
    branch === "design/nordic-atelier" ||
    /^(?:chore|design|feat|fix|test)\/t5-[a-z0-9]+(?:-[a-z0-9]+)*$/.test(
      branch,
    );
  const releasing =
    t5Work ||
    t5Release ||
    t4Release ||
    ["release/t2.2", "main"].includes(branch);
  if (
    releasing ||
    onT4 ||
    branch === "fix/t4-retest" ||
    branch === "development/t4"
  ) {
    const submission = final.read("docs/requirements/submission.txt").trim();
    const promoteT4 =
      t4Release ||
      (submission === "T4" &&
        (branch === "main" ||
          (branch.startsWith("fix/t4-") && branch !== "fix/t4-retest")));
    const promoteT5 =
      t5Work || t5Release || (branch === "main" && submission === "T5");
    const expected = promoteT5 ? "T5" : promoteT4 ? "T4" : "T2";
    ensure(
      submission === expected,
      "Mốc nộp hiện tại phải là " + expected + ".",
    );
    if (promoteT5) {
      ensure(
        onT4 &&
          [candidateT4, reviewedT5, t5Base].every((ref) =>
            has("merge-base", "--is-ancestor", ref, end),
          ),
        branch + " thiếu lịch sử ứng viên T4 hoặc bản T5 đã kiểm tra.",
      );
      if (t5Work)
        ensure(
          has("merge-base", "--is-ancestor", releasedT51, end),
          branch + " thiếu lịch sử phát hành T5.1.",
        );
      if (branch === "main") {
        // The incoming tree cannot authorize a jump from T2 directly to T5.
        ensure(
          prior &&
            has("merge-base", "--is-ancestor", candidateT4, prior) &&
            has("merge-base", "--is-ancestor", prior, end) &&
            ["T4", "T5"].includes(
              snapshot(prior).read("docs/requirements/submission.txt").trim(),
            ),
          "main chưa tích hợp T4 hoặc đã thay đổi. Kiểm tra lại nhánh đích.",
        );
      }
      // Only this line predates its T5 task board. Do not exempt the reviewed tips.
      exclusions.push("^" + t5Base);
    }
    if (promoteT4) {
      ensure(
        onT4 &&
          [releasedT2, reviewedT4].every((ref) =>
            has("merge-base", "--is-ancestor", ref, end),
          ),
        branch + " thiếu lịch sử T2.2 hoặc bản T4 đã kiểm tra.",
      );
    }
    releaseGate(final, branch, end, exclusions, releasing ? submission : "T4");
  }
  // The historical exemption applies to task evidence only, never to stage checks.
  if (onT4) exclusions.push("^" + t4Base);
  const commits = git("rev-list", "--reverse", end, ...exclusions)
    .trim()
    .split("\n")
    .filter(Boolean);
  for (const hash of commits) {
    try {
      const parents = git("show", "-s", "--format=%P", hash)
        .trim()
        .split(" ")
        .filter(Boolean);
      const merge = parents.length > 1;
      const diff = split(
        git(
          "diff-tree",
          "--no-renames",
          "--no-commit-id",
          "--name-only",
          "-z",
          "-r",
          "--root",
          ...(merge ? ["--cc"] : []),
          hash,
        ),
      );
      git("diff-tree", "--check", "--root", ...(merge ? ["--cc"] : []), hash);
      verifyChange(
        snapshot(hash),
        parents[0] ? snapshot(parents[0]) : null,
        diff,
        git("show", "-s", "--format=%B", hash),
        merge,
      );
    } catch (e) {
      throw Error(hash.slice(0, 10) + " " + e.message);
    }
  }
  const tasks = board(final);
  if (releasing)
    ensure(
      ![...tasks.values()].some((t) => t.status === "doing"),
      branch + " còn việc doing. Hoàn thành và ghi bằng chứng trước khi nộp.",
    );
  console.log(
    "PASS · " + commits.length + " commit sau mốc cũ · " + end.slice(0, 10),
  );
}
function push() {
  const lines = readFileSync(0, "utf8").trim().split(/\r?\n/).filter(Boolean);
  let check = false;
  for (const line of lines) {
    const [, local, destination, remote] = line.split(" ");
    if (nullOid.test(local)) continue; // deletion has no new tree
    const target = git("rev-parse", "--verify", local + "^{commit}").trim();
    ensure(
      target === git("rev-parse", "HEAD").trim(),
      "Checkout đúng commit cần đẩy để kiểm tra. Đích " + destination,
    );
    range(remote, target, destination.replace(/^refs\/heads\//, ""));
    check = true;
  }
  if (!check) return;
  ensure(
    !git("status", "--porcelain", "--untracked-files=all").trim(),
    "Cần cây làm việc sạch để chạy quick đúng commit sắp đẩy.",
  );
  execFileSync(process.execPath, ["scripts/check.mjs", "quick"], {
    stdio: "inherit",
  });
}
export function gate([action, ...args]) {
  if (action === "commit-msg") args[0] = resolve(args[0]);
  process.chdir(git("rev-parse", "--show-toplevel").trim());
  switch (action) {
    case "install":
      return install();
    case "uninstall":
      return install(true);
    case "pre-commit":
      return indexGate();
    case "commit-msg":
      return indexGate(args[0]);
    case "pre-push":
      return push();
    case "range":
      return range(...args);
    case "ci":
      return range(
        process.env.GATE_BASE,
        process.env.GATE_HEAD || "HEAD",
        process.env.GATE_BRANCH,
      );
    default:
      throw Error(
        "Dùng install, uninstall, pre-commit, commit-msg, pre-push, range hoặc ci.",
      );
  }
}
