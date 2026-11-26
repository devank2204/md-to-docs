import { test } from "node:test";
import assert from "node:assert/strict";
import {
  compareJSON,
  changesFromDelta,
  jsonError,
  sortJSON,
  formatJSON,
  minifyJSON,
  repairJSON,
  unescapeJSONString,
  extractJSONFromText,
  filterDynamicKeys,
  generateMarkdownDiffTable,
  applyChangeToJSON,
} from "./model";
import { Chunk } from "@codemirror/merge";
import { Text, EditorState } from "@codemirror/state";
for (const [name, a, b, count] of [
  ["key order", '{"a":1,"b":2}', '{"b":2,"a":1}', 0],
  ["nested", '{"user":{"role":"admin"}}', '{"user":{"role":"editor"}}', 1],
  ["missing/null", "{}", '{"a":null}', 1],
  ["number/string", "5", '"5"', 1],
  ["primitive", "null", "true", 1],
  ["duplicates", '{"a":1,"a":2}', '{"a":2}', 0],
  ["duplicate IDs", '[{"id":1},{"id":1}]', '[{"id":1}]', 1],
  [
    "unusual",
    '{"__proto__":1,"constructor":2,"a.b":3}',
    '{"__proto__":2,"constructor":3,"a.b":4}',
    3,
  ],
  ["array reorder", "[1,2]", "[2,1]", 2],
  ["nested array", '[[{"a":1}]]', '[[{"a":2}]]', 1],
] as const)
  test(name, () =>
    assert.equal(changesFromDelta(compareJSON(a, b).delta).length, count),
  );
test("invalid JSON", () => assert.ok(jsonError("{")));
test("sortJSON recursively orders keys", () => {
  const input = { z: 1, a: { d: 4, b: 2 }, m: [3, 2, 1] };
  const sorted = sortJSON(input) as Record<string, unknown>;
  assert.deepEqual(Object.keys(sorted), ["a", "m", "z"]);
  assert.deepEqual(Object.keys(sorted.a as object), ["b", "d"]);
});
test("formatJSON sorts keys when enabled", () => {
  const result = formatJSON('{"b": 2, "a": 1}', true);
  assert.equal(result, '{\n  "a": 1,\n  "b": 2\n}');
});
test("minifyJSON produces compact JSON", () => {
  const result = minifyJSON('{\n  "a": 1,\n  "b": 2\n}');
  assert.equal(result, '{"a":1,"b":2}');
});
test("repairJSON fixes trailing commas and single quotes", () => {
  const bad = "{ 'a': 1, 'b': [2, 3, ], }";
  const { fixed, repaired } = repairJSON(bad);
  assert.equal(fixed, true);
  assert.deepEqual(JSON.parse(repaired), { a: 1, b: [2, 3] });
});
test("unescapeJSONString unescapes stringified JSON", () => {
  const escaped = '"{\\"user\\": \\"alice\\", \\"active\\": true}"';
  const { unescaped, wasEscaped } = unescapeJSONString(escaped);
  assert.equal(wasEscaped, true);
  assert.deepEqual(JSON.parse(unescaped), { user: "alice", active: true });
});
test("extractJSONFromText extracts JSON from log line", () => {
  const log = "2026-11-26 12:00:00 [ERROR] req: {\"status\": 500, \"msg\": \"failed\"} done";
  const { extracted, found } = extractJSONFromText(log);
  assert.equal(found, true);
  assert.deepEqual(JSON.parse(extracted), { status: 500, msg: "failed" });
});
test("filterDynamicKeys removes timestamps and IDs", () => {
  const payload = {
    id: "123-abc",
    name: "Widget",
    createdAt: "2026-11-26T00:00:00Z",
    nested: { timestamp: 123456789, value: 42 }
  };
  const filtered = filterDynamicKeys(payload) as Record<string, unknown>;
  assert.deepEqual(filtered, {
    name: "Widget",
    nested: { value: 42 }
  });
});
test("generateMarkdownDiffTable formats markdown table", () => {
  const table = generateMarkdownDiffTable([
    {
      path: "$.status",
      segments: ["status"],
      type: "Modified",
      old: "draft",
      next: "published"
    }
  ]);
  assert.ok(table.includes("| `$.status` | **Modified** | `\"draft\"` | `\"published\"` |"));
});
test("applyChangeToJSON applies modified and added fields", () => {
  const orig = '{\n  "user": {\n    "role": "viewer"\n  }\n}';
  const updated = applyChangeToJSON(orig, {
    path: "$.user.role",
    segments: ["user", "role"],
    type: "Modified",
    next: "admin",
  });
  assert.deepEqual(JSON.parse(updated), { user: { role: "admin" } });

  const withAdded = applyChangeToJSON(updated, {
    path: "$.user.active",
    segments: ["user", "active"],
    type: "Added",
    next: true,
  });
  assert.deepEqual(JSON.parse(withAdded), { user: { role: "admin", active: true } });
});



for (const [name, a, b, count] of [
  ["empty", "", "", 0],
  ["identical", "same", "same", 0],
  ["add", "", "x", 1],
  ["remove", "x", "", 1],
  ["unicode", "😃 café é", "😄 café é", 1],
  ["spaces", "x y", "xy", 1],
  ["case", "A", "a", 1],
  ["long line", "a".repeat(20000), "b".repeat(20000), 1],
] as const)
  test(`text ${name}`, () =>
    assert.equal(
      Chunk.build(Text.of(a.split("\n")), Text.of(b.split("\n")), {
        scanLimit: 500,
        timeout: 50,
      }).length,
      count,
    ));
// Adapted from CodeMirror merge test-chunk.ts, MIT (see THIRD_PARTY_NOTICES).
test("bounded fallback is labelled", () => {
  const head = "---\n".repeat(500);
  const left = EditorState.create({ doc: head + "a\n".repeat(1000) });
  const right = EditorState.create({ doc: "///" + head + "b\n" });
  const chunks = Chunk.build(left.doc, right.doc);
  const transaction = right.update({
    changes: { from: right.doc.length, insert: "b\n".repeat(999) },
  });
  const updated = Chunk.updateB(
    chunks,
    left.doc,
    transaction.newDoc,
    transaction.changes,
    { scanLimit: 100 },
  );
  assert.ok(updated.some((c) => !c.precise));
});
