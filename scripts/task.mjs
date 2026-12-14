import { mkdirSync, unlinkSync, writeFileSync, readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import {
  board,
  proof,
  checklist,
  ensure,
  git,
  governed,
  inScope,
  parse,
  prefix,
  snapshot,
  split,
  validId,
  worktree,
} from "./workflow/plans.mjs";

const now = () => new Date().toISOString();
const stamp = () =>
  new Intl.DateTimeFormat("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" }).format(
    new Date(),
  );
const json = (data) => "```json\n" + JSON.stringify(data, null, 2) + "\n```";
function save(file, text, create = false) {
  parse(file, text, readFileSync(checklist, "utf8"));
  mkdirSync(file.slice(0, file.lastIndexOf("/")), { recursive: true });
  writeFileSync(file, text, { flag: create ? "wx" : "w" });
}
function run() {
  process.chdir(git("rev-parse", "--show-toplevel").trim());
  const [action = "list", id, ...args] = process.argv.slice(2);
  const view = worktree(),
    tasks = board(view);
  if (action === "list") {
    for (const t of tasks.values())
      console.log(
        t.id,
        t.status,
        t.passed + "/" + t.checks,
        t.title,
        t.data.reason ?? "",
      );
    return;
  }
  validId(id, view.read(checklist));
  const item = tasks.get(id);
  if (action === "new") {
    ensure(!item, "Mã đã dùng. Thử hậu tố -2.");
    const [title, ...scope] = args;
    ensure(title?.trim() && scope.length, 'new MÃ "Mục tiêu" đường-dẫn ...');
    save(
      prefix + "active/" + id + ".md",
      "# " +
        title +
        "\n\n" +
        json({ status: "todo", scope }) +
        "\n\n## Nghiệm thu\n- [ ] " +
        title +
        "\n\n## Nhật ký\n- " +
        stamp() +
        " · Tạo nhiệm vụ.\n",
      true,
    );
    console.log(
      "Đã tạo " +
        id +
        ". Bổ sung tiêu chí rồi chạy node scripts/task.mjs start " +
        id,
    );
    return;
  }
  ensure(item, "Không có việc " + id);
  if (action === "show") return console.log(item.text);
  const data = { ...item.data };
  const doing = [...tasks.values()].find((t) => t.status === "doing");
  if (action === "start") {
    ensure(
      !doing && ["todo", "blocked"].includes(item.status),
      "Chỉ bắt đầu todo hoặc blocked khi không có việc doing.",
    );
    data.status = "doing";
    delete data.reason;
  } else if (action === "block") {
    ensure(
      item.status === "doing" && args.join(" ").trim(),
      'block MÃ "Lý do" dành cho việc doing.',
    );
    data.status = "blocked";
    data.reason = args.join(" ").trim();
  } else if (action === "finish" || action === "recheck") {
    const recheck = action === "recheck";
    if (recheck)
      ensure(
        item.status === "done" && !snapshot("HEAD").files.has(item.file),
        "Chỉ recheck việc vừa đóng chưa commit.",
      );
    else ensure(item.status === "doing", "Chỉ đóng việc doing.");
    const gate = args[0] ?? data.evidence?.gate ?? "quick";
    ensure(["quick", "full"].includes(gate), "Chọn quick hoặc full.");
    const staged = () => {
      const pending = [
        ...split(git("diff", "--name-only", "-z")),
        ...split(git("ls-files", "--others", "--exclude-standard", "-z")),
      ].filter(governed);
      ensure(
        !pending.length,
        "Cần stage mã trước khi kiểm tra: " + pending.join(", "),
      );
      return snapshot(git("write-tree").trim());
    };
    const view = staged();
    for (const file of split(
      git("diff", "--cached", "--name-only", "--no-renames", "-z"),
    ).filter(governed))
      ensure(inScope(file, data.scope), "Ngoài scope: " + file);
    const target = prefix + "completed/" + id + ".md";
    data.status = "done";
    data.evidence = { gate, digest: view.digest(), at: now() };
    const render = () => item.text.replace(item.block, () => json(data));
    parse(target, render(), view.read(checklist));
    execFileSync(process.execPath, ["scripts/check.mjs", gate], {
      stdio: "inherit",
    });
    ensure(
      staged().digest() === data.evidence.digest &&
        readFileSync(item.file, "utf8") === item.text,
      "Mã hoặc kế hoạch thay đổi trong lúc chạy. Kiểm tra lại.",
    );
    data.evidence.at = now();
    data.evidence.digest = proof(view, id, data);
    save(target, render(), !recheck);
    if (!recheck) unlinkSync(item.file);
    const link = "[" + id + "](plans/completed/" + id + ".md) · PASS ";
    const progress = readFileSync("docs/progress.md", "utf8")
      .split(/\r?\n/)
      .filter((line) => !recheck || !line.includes(link))
      .join("\n")
      .trimEnd();
    writeFileSync(
      "docs/progress.md",
      progress + "\n- " + stamp() + " · " + link + gate + "\n",
    );
    console.log(
      "Đã đóng " +
        id +
        ". Kiểm tra diff và stage cả hai thư mục kế hoạch cùng docs/progress.md.",
    );
    return;
  } else
    throw Error("Dùng list, show, new, start, block, finish hoặc recheck.");
  const change = item.text
    .replace(item.block, () => json(data))
    .replace(
      /^## Nhật ký\r?$/m,
      () =>
        "## Nhật ký\n- " +
        stamp() +
        " · " +
        data.status +
        (data.reason ? " · " + data.reason : ""),
    );
  save(item.file, change);
  console.log(id, data.status);
}
try {
  run();
} catch (e) {
  console.error(e.message);
  process.exitCode = 1;
}
