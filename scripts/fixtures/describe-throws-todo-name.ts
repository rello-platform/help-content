/**
 * Control for scripts/strict-test.mjs (HA-181): the describe-throw case under a suite NAME that contains "# TODO".
 * Node escapes a "#" in a name as "\#", so the not-ok line carries no TODO directive and must still refuse.
 * Not a test of this repo; never in `npm test`'s glob.
 */
import assert from "node:assert/strict";
import { describe, it, test } from "node:test";

test("a passing test beside it", () => {
  assert.ok(true);
});

describe("a suite whose setup throws # TODO later", () => {
  const value: number = (() => {
    throw new Error("setup failed");
  })();
  it("never registers", () => {
    assert.equal(value, 1);
  });
});
