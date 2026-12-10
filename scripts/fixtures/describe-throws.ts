/**
 * Control for scripts/strict-test.mjs: a describe() callback that throws while registering. Node 22's runner prints
 * `not ok` for the suite, drops its tests, and exits 0. Not a test of this repo; never in `npm test`'s glob.
 */
import assert from "node:assert/strict";
import { describe, it, test } from "node:test";

test("a passing test beside it", () => {
  assert.ok(true);
});

describe("a suite whose setup throws at registration", () => {
  const value: number = (() => {
    throw new Error("setup failed");
  })();
  it("never registers", () => {
    assert.equal(value, 1);
  });
});
