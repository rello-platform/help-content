/** Control for scripts/strict-test.mjs: every test passes, so strict-test must exit 0. */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

describe("a healthy suite", () => {
  it("passes", () => {
    assert.ok(true);
  });
});
