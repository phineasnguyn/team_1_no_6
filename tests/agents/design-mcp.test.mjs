import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { isDeepStrictEqual } from "node:util";

const configPath = new URL("../../scripts/design-mcp.json", import.meta.url);
const expected = {
  mcpServers: {
    curated: { serverUrl: "https://curated.design/api/mcp/" },
    twentyfirst: { serverUrl: "https://21st.dev/api/mcp" },
  },
};

function check(file) {
  // Không đưa nội dung cấu hình (có thể chứa header riêng) vào log.
  let ok = false;
  try {
    ok = isDeepStrictEqual(JSON.parse(readFileSync(file, "utf8")), expected);
  } catch {
    assert.fail("Không đọc được cấu hình MCP hợp lệ.");
  }
  assert.ok(ok, "Cấu hình MCP khác danh sách cho phép.");
}

test("cấu hình design-mcp khớp chính xác và không có thuộc tính thừa", () => {
  check(configPath);
});

if (process.env.NO6_DESIGN_CONFIG) {
  test("cấu hình trong thư mục thiết kế cũng khớp", () => {
    check(process.env.NO6_DESIGN_CONFIG);
  });
}
