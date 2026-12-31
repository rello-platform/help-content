/**
 * Prompt 550: the mode probe asks once, leaves no connection behind for the next probe, and says why it got no answer.
 * A server closes a connection that has been idle for a while. A process that was held up can send its next question on that
 * connection before it has seen the close, and the question is lost. So the probe never keeps one. It has no second try.
 */
import assert from "node:assert/strict";
import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import type { AddressInfo } from "node:net";
import { afterEach, describe, test } from "node:test";
import { setTimeout as pause } from "node:timers/promises";
import { probeMode } from "./shoot-core.js";

const PATH = "/api/dev/help-shoot-mode";
const DEMO = { helpShoot: { dbBranch: "br-fixture-demo-123456", nodeEnv: "development", persona: "officer" } };
const json = (res: ServerResponse, status: number, body: unknown, headers: Record<string, string> = {}) => void res.writeHead(status, { "Content-Type": "application/json", ...headers }).end(JSON.stringify(body));

interface Stand {
  origin: string;
  asked: number;
  connections: number;
  close: () => Promise<void>;
}
const stands: Stand[] = [];
/** An app on this machine that gives `answer`. `nth`: which question this is on its connection, from 1. */
async function app(answer: (res: ServerResponse, nth: number, req: IncomingMessage) => void): Promise<Stand> {
  const stand: Stand = { origin: "", asked: 0, connections: 0, close: () => Promise.resolve() };
  const on = new WeakMap<object, number>();
  const server = createServer((req, res) => {
    stand.asked += 1;
    const nth = (on.get(req.socket) ?? 0) + 1;
    on.set(req.socket, nth);
    answer(res, nth, req);
  });
  server.on("connection", () => void (stand.connections += 1));
  await new Promise<void>((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", () => resolve());
  });
  stand.origin = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  stand.close = () =>
    new Promise<void>((resolve) => {
      server.closeAllConnections();
      server.close(() => resolve());
    });
  stands.push(stand);
  return stand;
}
afterEach(async () => {
  await Promise.all(stands.splice(0).map((s) => s.close()));
});
const probe = (origin: string) => probeMode(origin, PATH, fetch, undefined);
const reason = async (origin: string): Promise<string> => {
  const p = await probe(origin);
  return p.ok ? "let in" : p.reason;
};

describe("prompt 550: the mode probe leaves no connection behind for the next probe", () => {
  /** An app that has let go of a connection by the time a second question comes on it. */
  const letsGo = () => app((res, nth) => (nth > 1 ? void res.socket?.resetAndDestroy() : json(res, 200, DEMO)));

  test("two probes of one app are both answered, though the app lets go of a kept connection", async () => {
    const it = await letsGo();
    const first = await probe(it.origin);
    await pause(100); // a kept connection is free for the next question only a moment after the answer (the control below)
    assert.deepEqual([first, await probe(it.origin)], Array(2).fill({ ok: true, branch: "br-fixture-demo-123456", persona: "officer" }));
    assert.deepEqual([it.asked, it.connections], [2, 2]);
  });

  test("control: on a kept connection the second question to that app is lost", async () => {
    const it = await letsGo();
    await (await fetch(it.origin)).text();
    await pause(100);
    await assert.rejects(fetch(it.origin), (err: Error) => (err.cause as NodeJS.ErrnoException).code === "ECONNRESET");
    assert.equal(it.connections, 1);
  });
});

describe("prompt 550: no answer is refused at once, and the refusal names the cause", () => {
  test("a port where nobody listens", async () => {
    const it = await app((res) => json(res, 200, DEMO));
    await it.close();
    assert.match(await reason(it.origin), /^the mode probe GET \S+ got no answer \(fetch failed: ECONNREFUSED\); start the app/);
  });

  test("a connection that is dropped before the answer: asked once", async () => {
    const it = await app((res) => void res.socket?.resetAndDestroy());
    assert.match(await reason(it.origin), / got no answer \(fetch failed: ECONNRESET\); start the app/);
    assert.deepEqual([it.asked, it.connections], [1, 1]);
  });

  // With a length, Node says what is missing; without one, the half that came is no JSON.
  for (const [what, length, why] of [
    ["its length given", { "Content-Length": "500" }, /terminated: UND_ERR_RES_CONTENT_LENGTH_MISMATCH/],
    ["no length given", {}, /JSON/],
  ] as const) {
    test(`a connection that is dropped in the middle of the answer, ${what}: asked once`, async () => {
      const it = await app((res) => {
        // No length and no chunks: the answer ends when its connection closes. A newer Node 22 refuses a chunked one cut short.
        if (!("Content-Length" in length)) res.useChunkedEncodingByDefault = false;
        res.writeHead(200, { "Content-Type": "application/json", ...length });
        res.write(JSON.stringify(DEMO).slice(0, -1), () => res.socket?.destroy());
      });
      const said = /answered 200 with no JSON \((.*)\)$/.exec(await reason(it.origin))?.[1] ?? "";
      assert.match(said, why);
      assert.equal(it.asked, 1);
    });
  }

  test("a cause with no code is named by its words, and a code the message already says isn't said twice", async () => {
    const said = async (err: Error) => {
      const p = await probeMode("http://127.0.0.1:1", PATH, () => Promise.reject(err), undefined);
      return p.ok ? "let in" : /got no answer \((.*)\); start/.exec(p.reason)?.[1];
    };
    assert.equal(await said(new TypeError("fetch failed", { cause: new Error("bad port") })), "fetch failed: bad port");
    assert.equal(await said(Object.assign(new Error("read ECONNRESET"), { code: "ECONNRESET" })), "read ECONNRESET");
    const nested = Object.assign(new Error("read ECONNRESET"), { code: "ECONNRESET" });
    assert.equal(await said(new Error("read ECONNRESET", { cause: nested })), "read ECONNRESET");
    assert.equal(await said(new Error("no app here")), "no app here");
    const shorter = Object.assign(new Error("closed"), { code: "ERR_SOCKET_CLOSED" });
    assert.equal(await said(new Error("ERR_SOCKET_CLOSED_BEFORE_CONNECTION", { cause: shorter })), "ERR_SOCKET_CLOSED_BEFORE_CONNECTION: ERR_SOCKET_CLOSED");
    // An empty code is no code: the cause's words, and no dangling colon when it has none.
    const blank = (words: string) => Object.assign(new Error(words), { code: "" });
    assert.equal(await said(new TypeError("fetch failed", { cause: blank("bad port") })), "fetch failed: bad port");
    assert.equal(await said(new TypeError("fetch failed", { cause: blank("") })), "fetch failed");
  });
});

describe("prompt 550: an answer that isn't the demo's is refused at once, asked once", () => {
  const cases: [string, (res: ServerResponse) => void, RegExp][] = [
    ["404", (res) => json(res, 404, DEMO), /answered 404: the app is outside its dev guard/],
    ["500, though its body is the demo's", (res) => json(res, 500, DEMO), /answered 500$/],
    ["a redirect", (res) => json(res, 302, DEMO, { Location: PATH }), /answered 302 \(a redirect\)/],
    ["a body that isn't JSON", (res) => void res.writeHead(200).end("<h1>It works</h1>"), /answered 200 with no JSON/],
    ["JSON that names no demo branch", (res) => json(res, 200, { ok: true }), /answered 200 without the demo branch/],
    ["a branch that isn't a demo's", (res) => json(res, 200, { helpShoot: { ...DEMO.helpShoot, dbBranch: "main" } }), /answered 200 without the demo branch/],
    ["production", (res) => json(res, 200, { helpShoot: { ...DEMO.helpShoot, nodeEnv: "production" } }), /answered 200 without the demo branch/],
  ];
  for (const [what, answer, why] of cases) {
    test(what, async () => {
      const it = await app((res, nth, req) => (req.url === PATH && nth === 1 && it.asked === 1 ? answer(res) : json(res, 200, DEMO)));
      assert.match(await reason(it.origin), why);
      assert.equal(it.asked, 1);
    });
  }

  test("an answer that comes after the 5 s", async () => {
    const it = await app((res) => void setTimeout(() => json(res, 200, DEMO), 6_000).unref());
    const from = performance.now();
    assert.match(await reason(it.origin), /did not finish within 5 s/);
    assert.ok(performance.now() - from >= 4_900, "refused at the deadline, not before");
    assert.equal(it.asked, 1);
  });
});
