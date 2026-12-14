import { readFileSync, writeFileSync, existsSync, lstatSync } from "node:fs";
import { relative, resolve, sep } from "node:path";
import {
  board,
  git,
  hash,
  workingChanges,
  worktree,
  ownPatch,
  governed,
  isPlan,
  allowedPath,
  ensure,
} from "./workflow/plans.mjs";

// Never persist user prompts, paths, patches, transcripts or assistant messages.
function changes() {
  const names = workingChanges().filter((f) => governed(f) || isPlan(f));
  return Object.fromEntries(
    names.map((f) => {
      const stat = lstatSync(f, { throwIfNoEntry: false });
      const value = stat?.isFile()
        ? hash(readFileSync(f))
        : stat
          ? "other"
          : "deleted";
      return [hash(f), value];
    }),
  );
}
function hook(input) {
  const event = input.hook_event_name;
  const context = (text) => ({
    hookSpecificOutput: { hookEventName: event, additionalContext: text },
  });
  if (event === "SessionStart") {
    const tasks = [...board(worktree()).values()];
    const active = tasks.find((t) => t.status === "doing");
    return context(
      "Team 1 · Đọc AGENTS.md và docs/progress.md. " +
        (active
          ? "Đang làm " +
            active.id +
            " (" +
            active.passed +
            "/" +
            active.checks +
            "). Đọc " +
            active.file +
            " trước khi sửa."
          : "Chưa có việc doing. Chạy node scripts/task.mjs list trước khi sửa mã.") +
        " Mốc nộp hiện tại xem docs/requirements/submission.txt. Không tự push.",
    );
  }
  if (event === "PreToolUse" && input.tool_name === "apply_patch") {
    const patch = input.tool_input?.command;
    try {
      ensure(typeof patch === "string", "Thiếu nội dung patch.");
      const targets = [];
      for (const [line, target] of patch.matchAll(
        /^\*\*\* (?:Add File|Delete File|Update File|Move to): (.+)$/gm,
      )) {
        const path = relative(
          process.cwd(),
          resolve(input.cwd || process.cwd(), target.trim()),
        )
          .split(sep)
          .join("/");
        ensure(
          path !== ".." && !path.startsWith("../") && !path.includes(":"),
          "Patch ra ngoài dự án. Hãy tách phạm vi.",
        );
        const deleting = line.startsWith("*** Delete File: ");
        if (!deleting) allowedPath(path);
        if (isPlan(path))
          ensure(
            !deleting && !line.startsWith("*** Move to: "),
            "Giữ nhật ký và dùng task.mjs finish để đóng việc.",
          );
        targets.push(path);
      }
      if (targets.some(governed)) ownPatch(targets, board(worktree()));
      return {};
    } catch (e) {
      return {
        hookSpecificOutput: {
          hookEventName: event,
          permissionDecision: "deny",
          permissionDecisionReason: e.message,
        },
      };
    }
  }
  if (!input.session_id || !["UserPromptSubmit", "Stop"].includes(event))
    return {};
  const file = git(
    "rev-parse",
    "--git-path",
    "winter-" + hash(input.session_id) + ".json",
  ).trim();
  if (event === "UserPromptSubmit") {
    writeFileSync(file, JSON.stringify(changes()), { mode: 0o600 });
    return {};
  }
  if (input.stop_hook_active || !existsSync(file)) return {};
  const before = JSON.parse(readFileSync(file, "utf8"));
  const after = changes();
  const edited = workingChanges().filter(
    (f) => after[hash(f)] !== before[hash(f)],
  );
  if (!edited.some(governed)) return {};
  try {
    const tasks = board(worktree());
    const changed = [...tasks.values()].filter((t) => edited.includes(t.file));
    const plan = changed.find(
      (t) => t.status === "doing" || t.status === "done",
    );
    ensure(plan, "Thiếu cập nhật kế hoạch.");
    ownPatch(edited, new Map([[plan.id, { ...plan, status: "doing" }]]));
    for (const path of edited) if (existsSync(path)) allowedPath(path);
  } catch {
    return {
      decision: "block",
      reason:
        "Đã thay đổi mã nhưng kế hoạch hoặc phạm vi chưa khớp. Kiểm tra git diff và node scripts/task.mjs list. Chỉ cập nhật theo nhiệm vụ đã giao. Nếu đang dừng hoặc thiếu quyền, báo phần chưa kiểm tra, không tự mở rộng phạm vi.",
    };
  }
  return {};
}
try {
  const input = JSON.parse(readFileSync(0, "utf8").replace(/^\uFEFF/, ""));
  console.log(JSON.stringify(hook(input)));
} catch {
  console.log(
    JSON.stringify({
      systemMessage:
        "Không đọc được trạng thái Team 1. Kiểm tra node scripts/task.mjs list.",
    }),
  );
}
