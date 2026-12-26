import { test } from "node:test";
import assert from "node:assert/strict";
import {
  mkdtempSync,
  mkdirSync,
  cpSync,
  writeFileSync,
  readFileSync,
  chmodSync,
  rmSync,
  existsSync,
} from "node:fs";
import { spawnSync } from "node:child_process";
import { join, dirname } from "node:path";
import { tmpdir } from "node:os";
import {
  hash,
  allowedPath,
  inScope,
  validId,
  parse,
} from "../../scripts/workflow/plans.mjs";

test("Paths, ticket IDs and plan validation", () => {
  assert.ok(inScope("cart/a.js", ["cart/"]));
  assert.ok(!inScope("cart.json", ["cart/"]));
  assert.ok(!inScope("cart/b.js", ["cart/a.js"]));
  for (const name of [
    ".env",
    "x/.env.local",
    "private.key",
    "output/trace.zip",
    "final-api/web/avatar/test.jpg",
  ])
    assert.throws(() => allowedPath(name));
  allowedPath(".env.example");
  const requirements = "| T4-C17 | User | Checkout |";
  validId("T4-C17-2", requirements);
  assert.throws(() => validId("T5-C17", requirements));
  const file = "docs/plans/active/OPS-002.md";
  for (const scope of [["../"], ["."], ["/"], ["*"], [], ["a//b"]]) {
    const text =
      "# Test\n```json\n" +
      JSON.stringify({ status: "doing", scope }) +
      "\n```\n- [ ] Test\n## Nhật ký\n- Nov";
    assert.throws(() => parse(file, text, requirements), /scope/);
  }
});

test("Collection keeps only the exact stock JPG paths, even with force-add", (t) => {
  const f = fixture(t);
  f.write(".gitignore", readFileSync(".gitignore", "utf8"));
  f.git("config", "core.ignoreCase", "false");
  const base = "final-api/web/collection/";
  const sample = base + "a".repeat(32) + ".jpg";
  const stock = [
    0, 5, 7, 9, 12, 13, 14, 16, 17, 18, 19, 20, 21, 22, 24, 25, 26,
  ].map((n) => n + ".jpg");
  for (const name of stock) {
    const path = base + name;
    allowedPath(path);
    f.reject(["check-ignore", "--no-index", path], /^$/);
  }
  for (const path of [
    sample,
    base + "1".repeat(32) + ".jpg",
    base + "013.jpg",
    base + "27.jpg",
    base + "sub/13.jpg",
    base + "13.jpg/extra.png",
    base + "13.JPG",
    base + ".private",
    base + "portrait.png",
    base + "source.webp",
  ]) {
    assert.throws(() => allowedPath(path), /bỏ khỏi stage/);
    assert.equal(f.git("check-ignore", "--no-index", path), path);
  }
  assert.throws(() => allowedPath(base.toUpperCase() + "13.jpg"), /bỏ khỏi stage/);
  assert.throws(() => allowedPath(sample.replaceAll("/", "\\")), /bỏ khỏi stage/);
  allowedPath("final-api/web/collection-notes/1.jpg");
  assert.deepEqual(
    readFileSync("final-api/.dockerignore", "utf8")
      .split(/\r?\n/)
      .filter((line) => line.includes("web/collection/")),
    [
      "web/collection/**",
      ...stock.map((name) => "!web/collection/" + name),
      "web/collection/*/**",
    ],
  );
  f.write(sample, "synthetic fixture only\n");
  f.git("add", "-f", sample);
  f.reject(["commit", "-m", "test: synthetic private path [OPS-001]"], /bỏ khỏi stage/);
});

test("Order changes require full verification and a review note", () => {
  const file = "docs/plans/completed/T4-C17.md";
  const data = {
    status: "done",
    scope: ["final-api/shop/checkout.php"],
    evidence: {
      gate: "quick",
      digest: "a".repeat(64),
      at: new Date().toISOString(),
    },
  };
  const record = () =>
    "# Checkout\n```json\n" +
    JSON.stringify(data) +
    "\n```\n- [x] Test\n## Nhật ký\n- Tested\n## Kết quả\nPassed\n";
  const checks = "| T4-C17 | User | Checkout |";
  assert.throws(() => parse(file, record(), checks), /full/);
  data.evidence.gate = "full";
  assert.throws(() => parse(file, record(), checks), /Review/);
  assert.equal(
    parse(file, record() + "## Review\nReviewed by QA.\n", checks).status,
    "done",
  );
});

// Every Git operation below runs in a disposable fixture, never in the user's checkout.
function fixture(t, initialStage = "T2") {
  const dir = mkdtempSync(join(tmpdir(), "winter gate "));
  t.after(() => rmSync(dir, { force: true, recursive: true }));
  const root = join(dir, "project");
  mkdirSync(root);
  const env = Object.fromEntries(
    Object.entries(process.env).filter(([key]) => !key.startsWith("GIT_")),
  );
  Object.assign(env, {
    GIT_CONFIG_GLOBAL: join(dir, "global"),
    GIT_CONFIG_NOSYSTEM: "1",
    GIT_TERMINAL_PROMPT: "0",
  });
  function call(bin, args, { input, fail, cwd = root } = {}) {
    const r = spawnSync(bin, args, {
      encoding: "utf8",
      cwd,
      env,
      input,
      timeout: 30000,
    });
    const detail = [...args, r.error, r.stdout, r.stderr].join(" ");
    if (fail) {
      assert.notEqual(r.status, 0, detail);
      assert.match(r.stdout + r.stderr, fail, detail);
    } else assert.equal(r.status, 0, detail);
    return r.stdout.trim();
  }
  const git = (...args) => call("git", args);
  const node = (...args) => call(process.execPath, args);
  const write = (name, content) => {
    mkdirSync(dirname(join(root, name)), { recursive: true });
    writeFileSync(join(root, name), content);
  };
  const read = (name) => readFileSync(join(root, name), "utf8");
  const task = (...args) => node("scripts/task.mjs", ...args);
  const gate = (...args) => node("scripts/gate.mjs", ...args);
  const reject = (args, fail) => call("git", args, { fail });
  for (const file of [
    "scripts/workflow",
    "scripts/gate.mjs",
    "scripts/task.mjs",
    "scripts/codex-hook.mjs",
    ".codex/hooks.json",
    ".githooks",
  ])
    cpSync(file, join(root, file), { recursive: true });
  for (const name of ["pre-commit", "commit-msg", "pre-push"])
    chmodSync(join(root, ".githooks", name), 0o755);
  write(".gitattributes", "* text=auto eol=lf\n");
  write("docs/requirements/checkpoints.md", "| T4-C17 | User | Checkout |\n");
  write("docs/requirements/submission.txt", initialStage + "\n");
  write("docs/progress.md", "# Log\n");
  write("scripts/check.mjs", "if(process.argv[2]==='full')process.exit(7);\n");
  write("final-api/shop/checkout.php", "<?php\n");
  git("init", "-q", "-b", "dev");
  git("config", "user.name", "QA");
  git("config", "user.email", "qa@example.test");
  let earlierT2;
  if (initialStage === "T4") {
    write("docs/requirements/submission.txt", "T2\n");
    git("add", "docs");
    git("commit", "-qm", "earlier T2");
    earlierT2 = git("rev-parse", "HEAD");
    write("docs/requirements/submission.txt", "T4\n");
  }
  git("add", ".");
  git("commit", "-qm", "initial fixture");
  const base = git("rev-parse", "HEAD");
  gate("install");
  gate("install");
  return {
    call,
    node,
    git,
    gate,
    write,
    read,
    task,
    reject,
    base,
    earlierT2,
    root,
    remote: join(dir, "remote.git"),
  };
}
const plan = "docs/plans/active/OPS-001.md";
function start(f) {
  f.task("new", "OPS-001", "Test case", "demo/");
  f.task("start", "OPS-001");
}
test("Real commit hooks inspect only staged blobs and catch a wrong ID, scope and private path", (t) => {
  const f = fixture(t);
  const commit = ["commit", "-m", "fix: change [OPS-001]"];
  f.write("demo/f.mjs", "let value=1;\n");
  f.git("add", "demo");
  f.reject(commit, /stage.*doing/);
  start(f);
  f.git("add", "docs");
  f.write("outside.txt", "x\n");
  f.git("add", "outside.txt");
  f.reject(commit, /ngoài scope/);
  f.git("rm", "-qf", "outside.txt");
  f.write(".env", "test\n");
  f.git("add", "-f", ".env");
  f.reject(commit, /bỏ khỏi stage/);
  f.git("rm", "-qf", ".env");
  f.write("demo/f.mjs", "let = ;\n");
  f.git("add", "demo");
  f.write("demo/f.mjs", "let value=1;\n");
  f.reject(commit, /không đạt/);
  f.git("add", "demo");
  f.write("demo/f.mjs", "let = ;\n");
  f.reject(["commit", "-m", "update"], /Conventional/);
  f.reject(["commit", "-m", "fix: update [OPS-002]"], /OPS-001/);
  f.git(...commit);
  assert.match(f.git("show", "HEAD:demo/f.mjs"), /value=1/);
  assert.match(f.read("demo/f.mjs"), /let =/);
  f.gate("range", f.base, "HEAD", "dev");
  f.write("demo/f.mjs", "let value=2;\n");
  f.write(plan, f.read(plan).replace("# Test case", "# Renamed"));
  f.git("add", "demo", plan);
  f.reject(commit, /Nhật ký/);
  f.write(plan, f.read(plan) + "\n- Tested edits.\n");
  f.git("add", plan);
  f.git(...commit);
  f.write("README.md", "Notes\n");
  f.git("add", "README.md");
  f.git("commit", "-m", "docs: help");
});
test("Task lifecycle, failed checks, evidence invalidation, local push, CI replay and main scope", (t) => {
  const f = fixture(t);
  f.git("clone", "-q", "--bare", ".", f.remote);
  start(f);
  f.task("new", "OPS-002", "Another case", "lib/");
  f.call(process.execPath, ["scripts/task.mjs", "start", "OPS-002"], {
    fail: /doing/,
  });
  f.task("block", "OPS-001", "Waiting for QA");
  f.task("start", "OPS-001");
  f.write("demo/test.mjs", "export const a=1;\n");
  f.git("add", ".");
  const finish = ["scripts/task.mjs", "finish", "OPS-001"];
  f.call(process.execPath, finish, { fail: /chưa đạt/ });
  f.write(
    plan,
    f.read(plan).replace("[ ]", "[x]") + "\n## Kết quả\nQA case completed.\n",
  );
  f.call(process.execPath, [...finish, "full"], { fail: /failed/ });
  assert.ok(existsSync(join(f.root, plan)));
  f.node(...finish);
  f.git("add", "docs");
  const done = "docs/plans/completed/OPS-001.md",
    record = f.read(done);
  f.write(done, record.replace('"quick"', '"full"'));
  f.write(
    "docs/progress.md",
    f.read("docs/progress.md").replace("PASS quick", "PASS full"),
  );
  f.git("add", "docs");
  f.reject(["commit", "-m", "feat: example [OPS-001]"], /đổi sau kiểm thử/);
  f.write(done, record);
  f.write(
    "docs/progress.md",
    f.read("docs/progress.md").replace("PASS full", "PASS quick"),
  );
  f.git("add", "docs");
  f.write("demo/test.mjs", "export const a=2;\n");
  f.git("add", "demo");
  const commit = ["commit", "-m", "feat: test [OPS-001]"];
  f.reject(commit, /đổi sau kiểm thử/);
  f.task("recheck", "OPS-001");
  assert.equal(f.read("docs/progress.md").split("PASS quick").length, 2);
  f.git("add", "docs");
  f.git(...commit);
  f.gate("range", f.base, "HEAD", "dev");
  f.git("push", f.remote, "HEAD:dev");
  f.reject(["push", f.remote, "HEAD:main"], /main đang ở T2/);
  f.gate("uninstall");
  f.write("demo/extra.mjs", "export const x=1;\n");
  f.git("add", "demo");
  f.git("commit", "-qm", "unplanned");
  f.call(
    process.execPath,
    ["scripts/gate.mjs", "range", f.base, "HEAD", "dev"],
    { fail: /stage.*doing/ },
  );
});
test("Codex lifecycle allows plan edits, confines patches, avoids repeated continuation and saves no prompt", (t) => {
  const f = fixture(t);
  const message = "sensitive-example-never-store";
  const run = (event, extra = {}) =>
    JSON.parse(
      f.call(process.execPath, ["scripts/codex-hook.mjs"], {
        input: JSON.stringify({
          hook_event_name: event,
          session_id: "unit",
          cwd: f.root,
          prompt: message,
          ...extra,
        }),
      }),
    );
  const patch = (name) =>
    run("PreToolUse", {
      tool_name: "apply_patch",
      tool_input: {
        command:
          "*** Begin Patch\n*** Update File: " + name + "\n*** End Patch",
      },
    });
  assert.equal(
    patch("demo/a.mjs").hookSpecificOutput.permissionDecision,
    "deny",
  );
  assert.deepEqual(patch(plan), {});
  start(f);
  assert.match(
    run("SessionStart").hookSpecificOutput.additionalContext,
    /OPS-001/,
  );
  assert.deepEqual(patch("demo/a.mjs"), {});
  assert.equal(
    patch("demo/../other.mjs").hookSpecificOutput.permissionDecision,
    "deny",
  );
  assert.equal(
    patch("demo/a.mjs\n*** Move to: other.mjs").hookSpecificOutput
      .permissionDecision,
    "deny",
  );
  run("UserPromptSubmit");
  assert.deepEqual(run("Stop"), {});
  f.write("demo/a.mjs", "// " + message);
  assert.equal(run("Stop").decision, "block");
  assert.deepEqual(run("Stop", { stop_hook_active: true }), {});
  f.write(plan, f.read(plan) + "\n- Progress made.\n");
  assert.deepEqual(run("Stop"), {});
  const state = f.git("rev-parse", "--git-path", "hooks");
  assert.ok(state.includes("winter-hooks"));
  assert.equal(
    patch("demo/.env.local").hookSpecificOutput.permissionDecision,
    "deny",
  );
  assert.equal(
    patch("demo/a.mjs\n*** Move to: ../x").hookSpecificOutput
      .permissionDecision,
    "deny",
  );
  const note = f.read(".git/winter-" + hash("unit") + ".json");
  assert.equal(note.includes(message), false);
});
test("Legacy branch still runs dispatcher, main checks even reverted content", (t) => {
  const f = fixture(t);
  f.git(
    "-c",
    "core.hooksPath=empty",
    "rm",
    "-qr",
    ".githooks",
    "scripts/gate.mjs",
    "final-api/shop/checkout.php",
  );
  f.git(
    "-c",
    "core.hooksPath=empty",
    "commit",
    "-qm",
    "fixture without hook files",
  );
  f.call(process.execPath, ["scripts/task.mjs", "list"]);
  const r = spawnSync("git", ["hook", "run", "pre-commit"], {
    cwd: f.root,
    encoding: "utf8",
  });
  assert.equal(r.status, 0);
  assert.match(r.stderr, /nhánh cũ/);
  f.git("switch", "--detach", f.base);
  f.gate("uninstall");
  f.git("rm", "-q", "final-api/shop/checkout.php");
  f.git("commit", "-qm", "remove future file");
  const t2 = f.git("rev-parse", "HEAD");
  start(f);
  f.git("add", plan);
  f.git("commit", "-qm", "docs: plan");
  f.call(process.execPath, ["scripts/gate.mjs", "range", t2, "HEAD", "main"], {
    fail: /việc doing/,
  });
  const model = "final-api/app/model/cart.php";
  f.write(model, "<?php\n");
  f.git("add", model);
  f.git("commit", "-qm", "add model only");
  f.git("rm", "-q", model);
  f.git("commit", "-qm", "remove model");
  f.call(
    process.execPath,
    ["scripts/gate.mjs", "range", t2, "HEAD", "release/t2.2"],
    {
      fail: /Lịch sử/,
    },
  );
  const beforeRegister = f.git("rev-parse", "HEAD");
  f.write("final-api/user/register.php", "<?php\n");
  f.git("add", "final-api/user/register.php");
  f.git("commit", "-qm", "temporary feature");
  f.git("rm", "-q", "final-api/user/register.php");
  f.git("commit", "-qm", "undo temporary feature");
  f.call(
    process.execPath,
    ["scripts/gate.mjs", "range", beforeRegister, "HEAD", "main"],
    {
      fail: /Lịch sử/,
    },
  );
});
test("Installation preserves a pre-existing hook path", (t) => {
  const f = fixture(t);
  f.git("config", "--local", "core.hooksPath", "custom-hooks");
  f.call(process.execPath, ["scripts/gate.mjs", "install"], {
    fail: /core.hooksPath/,
  });
  assert.equal(
    f.git("config", "--local", "--get", "core.hooksPath"),
    "custom-hooks",
  );
});

test("New T2 release checks all commits after the pinned baseline and requires T2 metadata", (t) => {
  const f = fixture(t);
  f.gate("uninstall");
  f.git("rm", "-q", "final-api/shop/checkout.php");
  f.git("commit", "-qm", "legacy T2");
  const base = f.git("rev-parse", "HEAD");
  // Simulate the old tag in the disposable Git repository only.
  const policy = "scripts/workflow/gates.mjs";
  f.write(
    policy,
    f.read(policy).replace("ff0b09431211caec0a836ec2466faf47a311c534", base),
  );
  const args = ["range", "0".repeat(40), "HEAD", "release/t2.2"];
  assert.match(f.gate(...args), /PASS · 0 commit/);
  f.write("demo/bad.mjs", "export default 42;\n");
  f.git("add", "demo");
  f.git("commit", "-qm", "fix: no plan");
  f.call(process.execPath, ["scripts/gate.mjs", ...args], {
    fail: /stage.*doing/,
  });
  f.git("rm", "-q", "docs/requirements/submission.txt");
  f.git("commit", "-qm", "chore: remove metadata");
  f.call(process.execPath, ["scripts/gate.mjs", ...args], {
    fail: /Thiếu.*submission/,
  });
  f.call(
    process.execPath,
    ["scripts/gate.mjs", "range", base, "HEAD", "main"],
    { fail: /Thiếu.*submission/ },
  );
});

test("T4 checks new branches, missing plans, submission and reverted T5 paths", (t) => {
  const f = fixture(t);
  f.gate("uninstall");
  const policy = "scripts/workflow/gates.mjs";
  f.write(
    policy,
    f.read(policy).replace("db99b37b017df3e239c3db37dee03a019a08c815", f.base),
  );
  const args = ["range", "0".repeat(40), "HEAD", "fix/t4-retest"];
  assert.match(f.gate(...args), /PASS · 0 commit/);
  f.write("demo/bad.mjs", "export default 42;\n");
  f.git("add", "demo");
  f.git("commit", "-qm", "fix: no plan");
  const reject = (fail) =>
    f.call(process.execPath, ["scripts/gate.mjs", ...args], { fail });
  reject(/stage.*doing/);
  const later = "final-api/admin/report.php";
  f.write(later, "<?php\n");
  f.git("add", later);
  f.git("commit", "-qm", "feat: T5");
  reject(/report.php/);
  f.git("rm", "-q", later);
  f.git("commit", "-qm", "revert: T5");
  reject(/Lịch sử/);
  f.git("rm", "-q", "docs/requirements/submission.txt");
  f.git("commit", "-qm", "chore: missing stage");
  reject(/Thiếu.*submission/);
});

test("The T4 legacy exemption cannot hide T4 history on main", (t) => {
  const f = fixture(t);
  f.gate("uninstall");
  const policy = "scripts/workflow/gates.mjs";
  f.write(
    policy,
    f.read(policy).replace("db99b37b017df3e239c3db37dee03a019a08c815", f.base),
  );
  f.git("rm", "-q", "final-api/shop/checkout.php");
  f.git("commit", "-qm", "revert: remove checkout");
  f.call(
    process.execPath,
    ["scripts/gate.mjs", "range", "0".repeat(40), "HEAD", "main"],
    {
      fail: /Lịch sử/,
    },
  );
});

test("T4 promotion needs both approved histories, a closed task and the correct target", (t) => {
  const f = fixture(t);
  const policy = "scripts/workflow/gates.mjs";
  const original = f.read(policy);
  const pin = (main, repair) =>
    f.write(
      policy,
      original
        .replace("db99b37b017df3e239c3db37dee03a019a08c815", f.base)
        .replace("359a7e414b70e70cfe1f0e1654492ede76c98108", main)
        .replace("ee8f5be3039cf584b9cf7bd21841754ecd77b5a1", repair),
    );
  const zero = "0".repeat(40);
  const reject = (branch, fail) =>
    f.call(
      process.execPath,
      ["scripts/gate.mjs", "range", zero, "HEAD", branch],
      { fail },
    );
  pin(f.base, f.base);
  reject("release/t4", /phải là T4/);
  const stage = "docs/requirements/submission.txt";
  f.task("new", "OPS-001", "Candidate", stage);
  f.task("start", "OPS-001");
  f.write(stage, "T4\n");
  f.git("add", "docs");
  f.git("commit", "-qm", "chore: prepare [OPS-001]");
  reject("release/t4", /doing/);
  f.write(
    plan,
    f.read(plan).replace("[ ]", "[x]") +
      "\n## Kết quả\nVerified fixture.\n## Review\nQA.\n",
  );
  f.write(policy, original);
  f.task("finish", "OPS-001", "quick");
  f.git("add", "docs");
  f.git("commit", "-qm", "chore: ready [OPS-001]");
  const unknown = "a".repeat(40);
  pin(unknown, f.base);
  reject("main", /thiếu lịch sử/);
  pin(f.base, unknown);
  reject("release/t4", /thiếu lịch sử/);
  pin(f.base, f.base);
  assert.match(f.gate("range", zero, "HEAD", "release/t4"), /PASS · 2 commit/);
  assert.match(f.gate("range", f.base, "HEAD", "main"), /PASS · 2 commit/);
  for (const target of ["refs/tags/checkpoint-t4.1", "fix/t4-followup"])
    assert.match(f.gate("range", f.base, "HEAD", target), /PASS · 2 commit/);
  for (const target of [
    "development/t4",
    "release/t2.2",
    "refs/tags/checkpoint-t2.3",
  ])
    reject(target, /phải là T2/);
  // Forge invalid history only inside this temporary repository.
  f.gate("uninstall");
  const later = "final-api/admin/report.php";
  f.write(later, "<?php\n");
  f.git("add", later);
  f.git("commit", "-qm", "feat: T5");
  reject("release/t4", /report.php/);
  f.git("rm", "-q", later);
  f.git("commit", "-qm", "revert: T5");
  reject("main", /Lịch sử/);
});
test("T5 release checks both ancestors, active tasks, target stage and replay", (t) => {
  const f = fixture(t, "T4");
  const policy = "scripts/workflow/gates.mjs",
    original = f.read(policy);
  const zero = "0".repeat(40),
    stage = "docs/requirements/submission.txt";
  const pin = (t4, t5, baseline = f.base) =>
    f.write(
      policy,
      original
        .replace("db99b37b017df3e239c3db37dee03a019a08c815", f.base)
        .replace("4afe3fc38b41e609805cccdf60a9a48183572664", f.base)
        .replace("1c79e93a28aa0f624a2b154546999b3b0d19db0d", t4)
        .replace("1108af30e33f3e3404556c8aafae796e636f13fd", t5)
        .replace("49545ff2e2c41218545a3bd252403c30eb22e87b", baseline),
    );
  const reject = (target, fail, base = zero) =>
    f.call(
      process.execPath,
      ["scripts/gate.mjs", "range", base, "HEAD", target],
      { fail },
    );
  pin(f.base, f.base);
  const work = "chore/t5-quality-gate";
  reject("release/t5", /phải là T5/);
  reject(work, /phải là T5/);
  f.task("new", "OPS-001", "T5 candidate", stage);
  f.task("start", "OPS-001");
  f.write(stage, "T5\n");
  f.git("add", "docs");
  f.git("commit", "-qm", "chore: prepare [OPS-001]");
  reject("release/t5", /doing/);
  reject(work, /doing/);
  f.write(
    plan,
    f.read(plan).replace("[ ]", "[x]") +
      "\n## Kết quả\nVerified.\n## Review\nQA.\n",
  );
  f.write(policy, original);
  f.task("finish", "OPS-001", "quick");
  f.git("add", "docs");
  f.git("commit", "-qm", "chore: ready [OPS-001]");
  const unknown = "b".repeat(40);
  pin(f.base, unknown);
  reject("release/t5", /thiếu lịch sử/);
  pin(unknown, f.base);
  reject("release/t5", /thiếu lịch sử/);
  pin(f.base, f.base);
  pin(f.base, f.base, unknown);
  reject(work, /T5\.1/);
  assert.match(f.gate("range", zero, "HEAD", "release/t5"), /PASS · 2 commit/);
  pin(f.base, f.base);
  for (const branch of [
    work,
    "chore/t5-ai-workflow",
    "design/t5-nordic-system",
    "feat/t5-storefront",
    "feat/t5-product-variants",
    "feat/t5-design-polish",
    "test/t5-final-qa",
    "fix/t5-catalog",
    "design/nordic-atelier",
  ])
    assert.match(f.gate("range", zero, "HEAD", branch), /PASS · 2 commit/);
  assert.match(f.gate("range", f.base, "HEAD", work), /PASS · 2 commit/);
  for (const name of [
    "chore/t5-",
    "design/test",
    "feat/t5-a/b",
    "test/t50-a",
    "release/t5-extra",
  ])
    reject(name, /phải là T2/);
  assert.match(f.gate("range", f.base, "HEAD", "main"), /PASS · 2 commit/);
  reject("main", /main chưa/);
  reject("main", /main chưa/, f.earlierT2);
  for (const b of [
    "release/t4",
    "refs/tags/checkpoint-t4.1",
    "release/t2.2",
    "development/t4",
  ])
    reject(b, /phải là/);
  // Invalid history belongs only to the disposable test repository.
  f.gate("uninstall");
  f.write("demo/bad.mjs", "export default 1;\n");
  f.git("add", "demo");
  f.git("commit", "-qm", "fix: no plan");
  reject("release/t5", /stage.*doing/);
  reject(work, /stage.*doing/);
  f.git("rm", "-q", stage);
  f.git("commit", "-qm", "chore: missing stage");
  reject("release/t5", /Thiếu.*submission/);
});
