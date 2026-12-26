import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const root = new URL("../../", import.meta.url);
const read = (path) => readFileSync(new URL(path, root), "utf8");
const skills = [
  "implement-feature",
  "review-feature",
  "verify-checkpoint",
  "no6-handoff",
];

test("AGENTS.md đề cập no6-handoff và scripts/agy-task.mjs", () => {
  const agents = read("AGENTS.md");
  assert.match(agents, /no6-handoff/);
  assert.match(agents, /scripts\/agy-task\.mjs/);
});

test("các SKILL.md bắt đầu bằng frontmatter có name hợp lệ và description không rỗng", () => {
  for (const skill of skills) {
    const normalized = read(`.agents/skills/${skill}/SKILL.md`).replace(
      /\r\n?/g,
      "\n",
    );
    const fm = normalized.match(/^\uFEFF?---\n([\s\S]*?)\n---(?:\n|$)/)?.[1];
    assert.ok(fm, `Thiếu frontmatter: ${skill}`);
    const name = fm
      .match(/^name:[ \t]*(.+)$/m)?.[1]
      .trim()
      .replace(/^(['"])(.*)\1$/, "$2")
      .trim();
    assert.equal(name, skill, `Sai name: ${skill}`);
    const desc = fm.match(
      /^description:[ \t]*(.*)(?:\n(?:[ \t]*\n)*((?:[ \t]+\S.*(?:\n|$))+))?/m,
    );
    const head = (desc?.[1] ?? "")
      .trim()
      .replace(/^[>|][+-]?$/, "")
      .replace(/^(['"])(.*)\1$/, "$2")
      .trim();
    assert.ok(head || (desc?.[2] ?? "").trim(), `Thiếu description: ${skill}`);
  }
});
