/**
 * R-191: the voice tool. No test here calls ElevenLabs: each hands the tool a stand-in for `fetch`, and the global one fails the test.
 * The tests that make a video need ffmpeg with libx264 and are skipped by name without it.
 */
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { after, before, describe, it } from "node:test";
import { fileURLToPath } from "node:url";
import { parseDocument } from "yaml";
import { readMp4 } from "../src/build/video.js";
import { mp4 } from "../test/mp4-fixture.js";
import { withoutGitLocation } from "./git-env.mjs";
import { captionsOf, chapterSeconds, filterFor, inThePause, keyFrom, layLines, reachesTheEnd, readAnswer, readScript, replaceFiles, runVoice, spoken, takeText, VoiceStop, withSeconds, type VoiceOptions, type VoiceScript } from "./voice-core.js";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const BLOB = "a".repeat(40);
const KEY = "test-key-that-is-not-one";
const encoders = spawnSync("ffmpeg", ["-hide_banner", "-encoders"], { encoding: "utf8" });
const skip = encoders.status === 0 && encoders.stdout.includes("libx264") ? false : "ffmpeg with libx264 is not installed (brew install ffmpeg)";

const SCRIPT = `film: ${BLOB}
seconds: 12
lines:
  - at: 1
    chapter: open-it
    say: "Open Brand & Tenant."
  - at: 5
    say: "Click Save."
  - at: 8
    chapter: look
    say: "That's it!"
`;
const TEXT = "Open Brand and Tenant. Click Save. That's it!";
const CHAPTERS = ["open-it", "look"];
const ARTICLE = `---
title: "A guide"
video:
  src: a-guide.mp4
  captions: a-guide.vtt
  chapters:
    - { id: open-it, title: "Open it", startSeconds: 0 }
    - id: look
      title: "Look"
      startSeconds: 8
---

The words id: look and startSeconds: 8 stay here.
`;

const stops = (f: () => unknown, why: RegExp): void => {
  assert.throws(f, (err: unknown) => {
    assert.ok(err instanceof VoiceStop, String(err));
    assert.match(err.message, why);
    return true;
  });
};

/** An answer whose letters each take `each` seconds, with sound to match. */
function answer(text: string, each = 0.05, mp3: Buffer = Buffer.alloc(Math.round(text.length * each * 16_000))): string {
  const characters = [...text];
  return JSON.stringify({
    audio_base64: mp3.toString("base64"),
    alignment: { characters, character_start_times_seconds: characters.map((_, i) => i * each), character_end_times_seconds: characters.map((_, i) => (i + 1) * each) },
  });
}
const lettersOf = (text: string, each = 0.05) => readAnswer(answer(text, each), text).letters;

describe("a script", () => {
  it("is read, and its app names are spoken with and", () => {
    const s = readScript(SCRIPT, CHAPTERS);
    assert.deepEqual(s.lines[0], { at: 1, chapter: "open-it", say: "Open Brand & Tenant." });
    assert.equal(spoken("Brand & Tenant"), "Brand and Tenant");
    const { text, at } = takeText(s);
    assert.equal(text, TEXT);
    assert.deepEqual(at.map((p) => text.slice(p.from, p.to)), ["Open Brand and Tenant.", "Click Save.", "That's it!"]);
  });

  it("is refused when its words or moments can't be right", () => {
    const bad = (from: string, to: string, why: RegExp): void => {
      assert.ok(SCRIPT.includes(from), from);
      stops(() => readScript(SCRIPT.replace(from, to), CHAPTERS), why);
    };
    bad(BLOB, "main", /git blob id/);
    bad("seconds: 12", "seconds: 0", /running time/);
    bad("at: 5", "at: 1", /line 2: at 1 must be after the line before it/);
    bad("at: 5", "at: -5", /line 2: at must be a second/);
    bad("at: 8", "at: 12", /line 3: at 12 is at or past the end of the film/);
    bad('"Click Save."', '" Click Save."', /line 2: say must be one line/);
    bad('"Click Save."', '""', /line 2: say must be one line/);
    bad('"Click Save."', '"[whispers] Click Save."', /line 2: say holds a mark/);
    bad("chapter: look", "chapter: other", /its chapters are open-it, other; the article's are open-it, look/);
    bad("chapter: look", "chaptr: look", /line 3: unknown key chaptr/);
    bad("seconds: 12", "seconds: 12\nvoice: x", /unknown key voice/);
    stops(() => readScript("", CHAPTERS), /needs film, seconds and lines/);
    stops(() => readScript(`film: ${BLOB}\nseconds: 3\nlines: []\n`, []), /at least one line/);
    stops(() => readScript(SCRIPT.replace("    chapter: open-it\n", "").replace("at: 5\n", "at: 5\n    chapter: open-it\n"), CHAPTERS), /first line opens the first chapter/);
  });

  for (const app of ["rello", "pathfinder-pro"]) {
    it(`${app}: every script fits its article, and says nothing a colleague wouldn't`, () => {
      const folder = join(ROOT, "voice", app);
      const files = readdirSync(folder);
      const voiced = readdirSync(join(ROOT, "videos", app)).filter((f) => f.endsWith(".mp4")).map((f) => f.replace(/mp4$/, "yaml"));
      assert.deepEqual(files.sort(), voiced.sort(), "one script for each video");
      for (const f of files) {
        const slug = f.replace(/\.yaml$/, "");
        const front = /^---\n([\s\S]*?)\n---\n/.exec(readFileSync(join(ROOT, "articles", app, `${slug}.md`), "utf8"))?.[1] ?? "";
        const chapters = (parseDocument(front).toJS() as { video: { chapters: { id: string }[] } }).video.chapters.map((c) => c.id);
        const s = readScript(readFileSync(join(folder, f), "utf8"), chapters);
        const { text } = takeText(s);
        assert.doesNotMatch(text, /&|\bAI\b|\b(?:NMLS|MLO|CSV|DNC|DTI|LTV|APR|LPC|BPC|YSP|EIN|MERS|URL|DNS|CNAME|HTML|PNG)\b/, `${slug}: an abbreviation is spelled out letter by letter`);
      }
    });
  }
});

describe("ElevenLabs' answer", () => {
  it("gives the sound and a time for each letter", () => {
    const { mp3, letters } = readAnswer(answer("Hi!"), "Hi!");
    assert.equal(mp3.length, 2400);
    assert.deepEqual(letters.characters, ["H", "i", "!"]);
    // A letter of two UTF-16 units keeps every later letter in its place.
    assert.deepEqual(readAnswer(answer("😀a"), "😀a").letters.starts, [0, 0, 0.05]);
  });

  it("is refused when its sound ends before its last letter", () => {
    const { letters } = readAnswer(answer("Hi there"), "Hi there"); // 0.4 s
    const heard = (seconds: number): Int16Array => new Int16Array(Math.round(seconds * 16_000));
    reachesTheEnd(heard(0.4), letters);
    reachesTheEnd(heard(0.31), letters); // a tenth of a second is the coding's own
    stops(() => reachesTheEnd(heard(0.29), letters), /the sound ends at 0\.29 s, and its last letter at 0\.40 s/);
    stops(() => reachesTheEnd(heard(0), letters), /the sound ends at 0\.00 s/);
  });

  it("is refused when its letter times don't match the script", () => {
    const with_ = (change: (a: { characters: unknown[]; character_start_times_seconds: unknown[]; character_end_times_seconds: unknown[] }) => void): string => {
      const v = JSON.parse(answer("Hi there")) as { alignment: Parameters<typeof change>[0] };
      change(v.alignment);
      return JSON.stringify(v);
    };
    stops(() => readAnswer(answer("Hi thera"), "Hi there"), /don't match the script: they are for other words/);
    stops(() => readAnswer(with_((a) => a.character_end_times_seconds.pop()), "Hi there"), /some letters have no time/);
    stops(() => readAnswer(with_((a) => a.character_start_times_seconds.pop()), "Hi there"), /some letters have no time/);
    stops(() => readAnswer(with_((a) => (a.character_start_times_seconds[3] = null)), "Hi there"), /letter 4 has no good time/);
    stops(() => readAnswer(with_((a) => (a.character_start_times_seconds[3] = 0)), "Hi there"), /letter 4 has no good time/);
    stops(() => readAnswer(with_((a) => (a.character_end_times_seconds[3] = 0)), "Hi there"), /letter 4 has no good time/);
    stops(() => readAnswer(`{"audio_base64":"AAAA"}`, "Hi there"), /no letter times/);
    stops(() => readAnswer("<html>", "Hi there"), /isn't JSON/);
  });
});

describe("laying the lines", () => {
  const script = readScript(SCRIPT, CHAPTERS);

  it("cuts between two lines, keeps a pause, and runs the film at most twice as fast", () => {
    const laid = layLines(script, lettersOf(TEXT));
    const [a, b, c] = laid.pieces;
    assert.ok(a && b && c);
    assert.deepEqual(laid.opening, { filmTo: 1, runs: 0.5 });
    // Line 1 ends with letter 22 (1.10 s), line 2 starts with letter 24 (1.15 s): the cut lies between.
    assert.equal(a.cutFrom, 0);
    assert.ok(Math.abs(a.cutTo - 1.125) < 1e-9 && a.cutTo === b.cutFrom, `${a.cutTo}`);
    // 4 s of film for 1.04 s of speech: twice as fast, and the rest is quiet.
    assert.equal(a.runs, 2);
    assert.equal(a.speed, 2);
    assert.equal(a.startsAt, 0.5);
    assert.equal(b.startsAt, 2.5);
    assert.equal(c.filmTo, 12);
    assert.ok(Math.abs(laid.seconds - (c.startsAt + c.runs)) < 1e-9);
  });

  it("keeps a cut inside the nearest pause, clear of the words on both sides", () => {
    // 16,000 samples a second: a word to 1.00 s, a pause to 1.30 s, the next word.
    const sound = (spans: [number, number][]): Int16Array => Int16Array.from({ length: 48_000 }, (_, i) => (spans.some(([a, b]) => i >= a * 16_000 && i < b * 16_000) ? (i % 2 ? 6000 : -6000) : 20));
    const words = sound([[0, 1], [1.3, 3]]);
    const near = (got: number, want: number): void => assert.ok(Math.abs(got - want) < 0.011, `${got}, not ${want}`);
    near(inThePause(words, 0.95), 1.04); // on the end of the word before
    near(inThePause(words, 1.01), 1.04); // too close to it
    near(inThePause(words, 1.32), 1.26); // on the start of the word after
    near(inThePause(words, 1.29), 1.26);
    assert.equal(inThePause(words, 1.1), 1.1, "a cut well inside the pause stays");
    // The breath held inside "p" is no pause: 0.05 s of quiet, then the rest of the letter.
    near(inThePause(sound([[0, 0.9], [0.95, 1.05], [1.3, 3]]), 0.92), 1.09);
    // The nearer of two pauses.
    near(inThePause(sound([[0, 0.8], [0.95, 1.15], [1.3, 3]]), 1.0), 0.91);
    // No pause near: the cut stays where the letter times put it.
    assert.equal(inThePause(sound([[0, 3]]), 0.95), 0.95);
    assert.equal(inThePause(sound([[0, 1.4]]), 0.95), 0.95, "the pause is more than 0.3 s away");
    const laid = layLines(script, lettersOf(TEXT), (t) => t + 0.01).pieces;
    assert.ok(Math.abs((laid[0]?.cutTo ?? 0) - 1.135) < 1e-9 && laid[0]?.cutTo === laid[1]?.cutFrom, "both lines are cut at the same place");
  });

  it("slows the film when the line is longer than its moment, never below half its speed", () => {
    const tight: VoiceScript = { film: BLOB, seconds: 9, lines: [{ at: 0, say: "One two three four." }, { at: 2, say: "Five." }] };
    const text = takeText(tight).text;
    const slowed = layLines(tight, lettersOf(text, 0.12)).pieces[0];
    assert.ok(slowed && slowed.speed < 1 && slowed.speed >= 0.5, `${slowed?.speed}`);
    // The line and its pause, whole: speech at 1.08 and 0.45 s.
    assert.ok(Math.abs(slowed.runs - ((slowed.cutTo - slowed.cutFrom) / 1.08 + 0.45)) < 1e-9);
    stops(() => layLines(tight, lettersOf(text, 0.25)), /line 1 doesn't fit: "One two three four\." takes \d\.\d s and the film has 2\.0 s for it/);
    // The last line has to fit too.
    stops(() => layLines({ ...tight, seconds: 2.3 }, lettersOf(text, 0.05)), /line 2 doesn't fit/);
  });

  it("writes each line as its caption, with the app's own spelling", () => {
    const { pieces } = layLines(script, lettersOf(TEXT));
    assert.equal(
      captionsOf(script, pieces),
      ["WEBVTT", "", "1", "00:00:00.500 --> 00:00:02.500", "Open Brand &amp; Tenant.", "", "2", "00:00:02.500 --> 00:00:04.000", "Click Save.", "", "3", "00:00:04.000 --> 00:00:06.000", "That's it!", ""].join("\n"),
    );
  });

  it("starts each chapter on the second its first line starts in, and changes nothing else in the article", () => {
    const { pieces } = layLines(script, lettersOf(TEXT));
    const seconds = chapterSeconds(script, pieces);
    assert.deepEqual([...seconds], [["open-it", 0], ["look", 4]]);
    assert.equal(withSeconds(ARTICLE, seconds), ARTICLE.replace("startSeconds: 8\n---", "startSeconds: 4\n---"));
    stops(() => withSeconds(ARTICLE, new Map([["lo", 3]])), /doesn't name chapter lo once/);
    const near: VoiceScript = { film: BLOB, seconds: 5, lines: [{ at: 0, chapter: "a", say: "A" }, { at: 0.4, chapter: "b", say: "B" }] };
    stops(() => chapterSeconds(near, [{ startsAt: 0 }, { startsAt: 0.9 }] as never), /start in the same second/);
  });

  it("asks ffmpeg for one loudness, one speed for the voice, and no opening when the first line starts at 0", () => {
    const f = filterFor(layLines(script, lettersOf(TEXT)));
    assert.match(f, /atempo=1\.08/);
    assert.match(f, /loudnorm=I=-17:TP=-1\.5/);
    assert.match(f, /concat=n=4:/);
    const at0 = { ...script, lines: script.lines.map((l, i) => (i === 0 ? { ...l, at: 0 } : l)) };
    assert.match(filterFor(layLines(at0, lettersOf(TEXT))), /concat=n=3:/);
  });
});

describe("a run", () => {
  let dir = "";
  let film = new Uint8Array();
  let mp3 = Buffer.alloc(0);
  const realFetch = globalThis.fetch;
  before(() => {
    globalThis.fetch = (() => assert.fail("a test reached for the network")) as typeof fetch;
    dir = mkdtempSync(join(tmpdir(), "help-voice-"));
    film = new Uint8Array(mp4({ timescale: 1000, duration: 12_000 }));
    if (skip) return;
    const ff = (args: string[]): void => void execFileSync("ffmpeg", ["-v", "error", "-y", ...args]);
    ff(["-f", "lavfi", "-i", "testsrc=size=320x200:rate=30:duration=12", "-c:v", "libx264", "-pix_fmt", "yuv420p", "-movflags", "+faststart", join(dir, "film.mp4")]);
    ff(["-f", "lavfi", "-i", "sine=frequency=300:duration=4", "-b:a", "128k", join(dir, "take.mp3")]);
    film = new Uint8Array(readFileSync(join(dir, "film.mp4")));
    mp3 = readFileSync(join(dir, "take.mp3"));
  });
  after(() => {
    globalThis.fetch = realFetch;
    rmSync(dir, { recursive: true, force: true });
  });

  let made = 0;
  /** A repository with one or more guides, a stand-in for ElevenLabs, and what a run asked it. */
  function setup(slugs = ["a-guide"], o: Partial<VoiceOptions> & { reply?: (n: number) => Response | Promise<Response>; script?: string } = {}) {
    const base = join(dir, `run-${++made}`);
    const root = join(base, "repo");
    for (const f of ["voice/app", "articles/app", "videos/app"]) mkdirSync(join(root, f), { recursive: true });
    for (const slug of slugs) {
      writeFileSync(join(root, "voice/app", `${slug}.yaml`), o.script ?? SCRIPT);
      writeFileSync(join(root, "articles/app", `${slug}.md`), ARTICLE.replaceAll("a-guide", slug));
      writeFileSync(join(root, "videos/app", `${slug}.mp4`), "silent");
      writeFileSync(join(root, "videos/app", `${slug}.vtt`), "old");
    }
    const asked: { url: string; init: RequestInit }[] = [];
    const lines: string[] = [];
    const state = (): Record<string, string> =>
      Object.fromEntries(readdirSync(root, { recursive: true, withFileTypes: true }).filter((e) => e.isFile()).map((e) => [join(e.parentPath, e.name).slice(root.length + 1), readFileSync(join(e.parentPath, e.name), "latin1")]));
    const { reply, script: _script, ...rest } = o;
    const opts: VoiceOptions = {
      root,
      app: "app",
      slugs,
      work: join(base, "work"),
      maxCharacters: 1000,
      key: () => KEY,
      film: () => film,
      say: (l) => lines.push(l),
      fetch: (async (url: string, init: RequestInit) => {
        asked.push({ url, init });
        return reply ? reply(asked.length) : new Response(answer(TEXT, 0.05, mp3), { status: 200 });
      }) as unknown as typeof fetch,
      ...rest,
    };
    return { opts, asked, lines, state, root, work: opts.work };
  }
  type Setup = ReturnType<typeof setup>;
  async function refuses(s: Setup, why: RegExp, calls: number): Promise<void> {
    const was = s.state();
    const r = await runVoice(s.opts);
    const said = s.lines.join("\n");
    assert.equal(r.code, 1, said);
    assert.match(said, why);
    assert.match(said, /Nothing was written in the repository/);
    assert.equal(s.asked.length, calls, "requests sent");
    assert.equal(r.calls, calls);
    assert.deepEqual(s.state(), was, "the repository changed");
    assert.ok(!said.includes(KEY), "the key was printed");
  }

  it("asks once with the approved voice, writes the three files, and uses the paid answer again", { skip }, async () => {
    const s = setup();
    const was = s.state();
    const r = await runVoice(s.opts);
    assert.deepEqual(r, { code: 0, calls: 1, characters: TEXT.length }, s.lines.join("\n"));
    const sent = s.asked[0];
    assert.equal(sent?.url, "https://api.elevenlabs.io/v1/text-to-speech/kPzsL2i3teMYv0FxEYQ6/with-timestamps?output_format=mp3_44100_128");
    assert.deepEqual(JSON.parse(String(sent?.init.body)), { text: TEXT, model_id: "eleven_v3", seed: 1229, voice_settings: { stability: 0.5 } });
    const now = s.state();
    assert.deepEqual(Object.keys(now), Object.keys(was), "no file more, no file less");
    assert.deepEqual(Object.keys(now).filter((k) => now[k] !== was[k]).sort(), ["articles/app/a-guide.md", "videos/app/a-guide.mp4", "videos/app/a-guide.vtt"]);
    const read = readMp4(new Uint8Array(readFileSync(join(s.root, "videos/app/a-guide.mp4"))));
    assert.ok(read.ok && read.value.durationSeconds === 6, JSON.stringify(read));
    assert.equal(spawnSync("ffprobe", ["-v", "error", "-show_entries", "stream=codec_name,pix_fmt,channels,width,height", "-of", "csv=p=0", join(s.root, "videos/app/a-guide.mp4")], { encoding: "utf8" }).stdout.trim(), "h264,320,200,yuv420p\naac,1");
    assert.ok(!s.lines.join("\n").includes(KEY));
    // Again: the answer is kept, no key is asked for, and the captions are the same.
    const again = await runVoice({ ...s.opts, maxCharacters: 0, key: () => assert.fail("no key is needed") });
    assert.deepEqual(again, { code: 0, calls: 0, characters: 0 });
    assert.equal(s.asked.length, 1);
    // One other word is another purchase.
    writeFileSync(join(s.root, "voice/app/a-guide.yaml"), SCRIPT.replace("Click Save.", "Click Send."));
    await refuses({ ...s, opts: { ...s.opts, maxCharacters: 0 }, asked: [] }, /letters are more than --max-characters 0/, 0);
  });

  it("cuts the take in its real pause, not where the letter times put it", { skip }, async () => {
    const take = join(dir, "pause.mp3");
    // A voice until 3.42 s, a pause until 3.72 s, a voice again. By the letter times the first line ends at 3.38 s.
    execFileSync("ffmpeg", ["-v", "error", "-y", "-f", "lavfi", "-i", "sine=frequency=1000:duration=7", "-af", "volume=0:enable='between(t,3.42,3.72)'", "-b:a", "128k", take]);
    const s = setup(undefined, { reply: () => new Response(answer(TEXT, 0.15, readFileSync(take)), { status: 200 }) });
    const r = await runVoice(s.opts);
    assert.equal(r.code, 0, s.lines.join("\n"));
    const second = /^2\n00:00:(\S+) -->/m.exec(readFileSync(join(s.root, "videos/app/a-guide.vtt"), "utf8"))?.[1];
    // 0.5 s of opening, the line up to 3.46 s at 1.08, and 0.45 s of quiet.
    assert.ok(Math.abs(Number(second) - (0.5 + 3.46 / 1.08 + 0.45)) < 0.03, `the second line starts at ${second}`);
  });

  it("stops before it asks: no key, too many letters, a missing film, script or article, a bad script", async () => {
    await refuses(setup(undefined, { key: () => null }), /no key: ELEVENLABS_API_KEY is not set/, 0);
    await refuses(setup(undefined, { maxCharacters: TEXT.length - 1 }), new RegExp(`${TEXT.length} letters are more than --max-characters ${TEXT.length - 1}`), 0);
    // The whole run counts, not each video.
    await refuses(setup(["a-guide", "b-guide"], { maxCharacters: TEXT.length * 2 - 1 }), /90 letters are more than/, 0);
    await refuses(setup(undefined, { film: () => null }), /at a-guide: the silent film a+ isn't in this clone's history/, 0);
    await refuses(setup(undefined, { film: () => new Uint8Array(mp4({ timescale: 1000, duration: 9000 })) }), /the film runs 9 s, and the script says 12 s/, 0);
    await refuses(setup(undefined, { slugs: ["other"] }), /voice\/app\/other\.yaml does not exist/, 0);
    await refuses(setup(undefined, { script: SCRIPT.replace("at: 5", "at: 0") }), /line 2: at 0 must be after/, 0);
    const s = setup();
    await refuses({ ...s, opts: { ...s.opts, work: join(s.root, "work") } }, /must be outside the repo/, 0);
    // The last script is looked at before the first one is bought.
    const two = setup(["a-guide", "b-guide"]);
    rmSync(join(two.root, "voice/app/b-guide.yaml"));
    await refuses(two, /at b-guide/, 0);
  });

  it("stops at 40 requests, or at --max-requests, before the first one", async () => {
    const many = Array.from({ length: 41 }, (_, i) => `guide-${i + 1}`);
    await refuses(setup(many, { maxCharacters: 100_000 }), /41 requests are more than --max-requests 40/, 0);
    // 40 may go: the first one is sent.
    await refuses(setup(many.slice(1), { maxCharacters: 100_000, reply: () => new Response("busy", { status: 429 }) }), /answered 429/, 1);
    await refuses(setup(["a-guide", "b-guide"], { maxRequests: 1 }), /2 requests are more than --max-requests 1/, 0);
    await refuses(setup(undefined, { maxRequests: 0 }), /1 requests are more than --max-requests 0/, 0);
  });

  it("looks at both limits, and at the key, again before each request", async () => {
    // Both answers are kept when the run is planned, and one is gone when its turn comes.
    const gone = async (o: Partial<VoiceOptions>, why: RegExp): Promise<void> => {
      const s = setup(undefined, { reply: () => new Response(answer("Other words."), { status: 200 }) });
      await runVoice(s.opts);
      const kept = readdirSync(join(s.work, "a-guide")).find((f) => f.startsWith("take-")) ?? assert.fail("nothing kept");
      s.lines.length = s.asked.length = 0;
      Object.assign(s.opts, o, { say: (l: string) => (s.lines.push(l), l.startsWith("VOICE app") && rmSync(join(s.work, "a-guide", kept))) });
      await refuses(s, why, 0);
      assert.match(s.lines.join("\n"), /0 letters to buy in 0 requests, 1 kept from before/);
    };
    await gone({ maxRequests: 0 }, /at a-guide: one more request is more than --max-requests 0/);
    await gone({ maxCharacters: TEXT.length - 1 }, new RegExp(`at a-guide: ${TEXT.length} letters are more than --max-characters ${TEXT.length - 1}`));
    await gone({ key: () => null }, /at a-guide: no key/);
  });

  it("never keeps an answer that holds the key", async () => {
    const good = JSON.parse(answer(TEXT)) as object;
    const written = [...KEY].map((c) => `\\u${c.charCodeAt(0).toString(16).padStart(4, "0")}`).join("");
    for (const body of [`{"echo":"${KEY}"}`, JSON.stringify({ ...good, echo: `Bearer ${KEY}` }), `<p>${KEY}</p>`, `{"echo":"${written}"}`, `{"${written}":1}`]) {
      const s = setup(undefined, { reply: () => new Response(body, { status: 200 }) });
      await refuses(s, /at a-guide: ElevenLabs' answer holds the key, so it isn't kept/, 1);
      const left = readdirSync(s.work, { recursive: true, withFileTypes: true }).filter((e) => e.isFile()).map((e) => e.name);
      assert.deepEqual(left, [], "something of the answer is on the disk");
    }
  });

  it("stops at an answer that isn't 200, and hides the key if it is in it", async () => {
    const s = setup(undefined, { reply: () => new Response(`{"detail":"bad key ${KEY}"}`, { status: 401 }) });
    await refuses(s, /ElevenLabs answered 401: .*bad key \*\*\*/, 1);
    assert.equal(existsSync(join(s.work, "a-guide")) && readdirSync(join(s.work, "a-guide")).some((f) => f.startsWith("take-")), false, "a refusal is not kept as an answer");
    // Only 200 is an answer: an empty or a partial one isn't.
    await refuses(setup(undefined, { reply: () => new Response(answer(TEXT), { status: 206 }) }), /answered 206/, 1);
    await refuses(setup(undefined, { reply: () => new Response(null, { status: 204 }) }), /answered 204/, 1);
  });

  it("stops when no answer comes in time or the line is down, and doesn't ask again", async () => {
    const hangs = setup(undefined, { timeoutMs: 30 });
    hangs.opts.fetch = ((_: string, init: RequestInit) => {
      hangs.asked.push({ url: "", init });
      // The timer behind AbortSignal.timeout doesn't hold the program open; this one does.
      const hold = setTimeout(() => undefined, 10_000);
      return new Promise((_ok, no) => init.signal?.addEventListener("abort", () => (clearTimeout(hold), no(init.signal?.reason))));
    }) as unknown as typeof fetch;
    await refuses(hangs, /didn't answer in time\. It may have been paid for/, 1);
    await refuses(setup(undefined, { reply: () => Promise.reject(new TypeError(`fetch failed ${KEY}`)) }), /couldn't be reached: fetch failed \*\*\*/, 1);
  });

  it("stops at an answer for other words, and keeps what was paid for", async () => {
    const other = setup(undefined, { reply: () => new Response(answer("Other words."), { status: 200 }) });
    await refuses(other, /letter times don't match the script.*The answer is kept in/, 1);
    assert.equal(readdirSync(join(other.work, "a-guide")).filter((f) => /^take-[0-9a-f]{16}\.json$/.test(f)).length, 1);
    await refuses({ ...other, asked: [], opts: { ...other.opts, fetch: (() => assert.fail("asked again")) as unknown as typeof fetch } }, /letter times don't match/, 0);
  });

  it("writes nothing for the first video when the second one stops, a line doesn't fit, or ffmpeg stops", { skip }, async () => {
    await refuses(setup(["a-guide", "b-guide"], { reply: (n) => (n === 1 ? new Response(answer(TEXT, 0.05, mp3), { status: 200 }) : new Response("busy", { status: 429 })) }), /at b-guide: ElevenLabs answered 429: busy/, 2);
    await refuses(setup(undefined, { reply: () => new Response(answer(TEXT, 0.6, Buffer.concat(Array<Buffer>(8).fill(mp3))), { status: 200 }) }), /line \d doesn't fit/, 1);
    await refuses(setup(undefined, { ffmpeg: "/nowhere/ffmpeg" }), /ffmpeg .*ENOENT/, 1);
  });

  it("stops at a take whose sound ends before its last letter, and the old video stays", { skip }, async () => {
    // As audited: a 12 s film, 46 letters over 10 s, and 9.6 s of sound, 95 in 100 of what the letters need.
    const text = "Open the page and look at each row, then stop.";
    const take = join(dir, "short.mp3");
    execFileSync("ffmpeg", ["-v", "error", "-y", "-f", "lavfi", "-i", "sine=frequency=300:duration=9.6", "-ar", "44100", "-b:a", "128k", take]);
    const script = `film: ${BLOB}\nseconds: 12\nlines:\n  - at: 0\n    chapter: open-it\n    say: "${text}"\n`;
    const s = setup(undefined, { script, reply: () => new Response(answer(text, 10 / text.length, readFileSync(take)), { status: 200 }) });
    writeFileSync(join(s.root, "articles/app/a-guide.md"), ARTICLE.replace(/ {4}- id: look\n.*\n.*\n/, ""));
    assert.equal(text.length, 46);
    await refuses(s, /at a-guide: the sound ends at 9\.\d\d s, and its last letter at 10\.00 s.*The answer is kept in/, 1);
  });

  it("counts what the run has sent already against both limits", { skip }, async () => {
    for (const [limit, why] of [
      [{ maxCharacters: TEXT.length }, /at b-guide: 90 letters are more than --max-characters 45/],
      [{ maxRequests: 1 }, /at b-guide: one more request is more than --max-requests 1/],
    ] as const) {
      const s = setup(["a-guide", "b-guide"]);
      assert.equal((await runVoice({ ...s.opts, slugs: ["b-guide"] })).code, 0);
      s.lines.length = s.asked.length = 0;
      // b's answer is kept when the run is planned, and gone when a is made.
      const drop = (l: string): void => (s.lines.push(l), l.startsWith("SPOKEN a-guide") ? rmSync(join(s.work, "b-guide"), { recursive: true }) : undefined);
      Object.assign(s.opts, limit, { say: drop });
      await refuses(s, why, 1);
    }
  });

  it("puts the old files back when one can't be moved to its place, and says so", { skip }, async () => {
    for (const nth of [1, 2, 3]) {
      let n = 0;
      const s = setup(undefined, { move: (from, to) => (++n === nth ? assert.fail("the disk is full") : renameSync(from, to)) });
      await refuses(s, /something broke: the disk is full\. Nothing was written in the repository/, 1);
      assert.ok(n >= nth, `${n} moves`);
    }
    // When the old film can't be put back either, the last sentence doesn't say that nothing was written.
    let n = 0;
    const s = setup(undefined, { move: (from, to) => (++n > 1 ? assert.fail("the disk is gone") : renameSync(from, to)) });
    const r = await runVoice(s.opts);
    const said = s.lines.join("\n");
    assert.equal(r.code, 1);
    assert.doesNotMatch(said, /Nothing was written/);
    assert.match(said, /the disk is gone\. Not put back: \S+videos\/app\/a-guide\.mp4 \(the old one is beside it, \.old\)\. ElevenLabs: 1 requests/);
  });

  it("reads the silent film from this repository's history, also when another file has its place", async () => {
    const s = setup();
    const git = (...a: string[]): string => execFileSync("git", ["-c", "user.name=t", "-c", "user.email=t@example.com", ...a], { cwd: s.root, env: withoutGitLocation(), encoding: "utf8" }).trim();
    git("init", "-q");
    const at = join(s.root, "videos/app/a-guide.mp4");
    writeFileSync(at, mp4({ timescale: 1000, duration: 9000 }));
    git("add", ".");
    git("commit", "-qm", "film");
    const blob = git("rev-parse", "HEAD:videos/app/a-guide.mp4");
    writeFileSync(at, "voiced");
    git("commit", "-qam", "voiced");
    writeFileSync(join(s.root, "voice/app/a-guide.yaml"), SCRIPT.replace(BLOB, blob));
    const { film: _film, ...opts } = s.opts;
    const code = await runVoice(opts);
    assert.equal(code.code, 1);
    assert.match(s.lines.join("\n"), /the film runs 9 s, and the script says 12 s/, "the old film was read");
    writeFileSync(join(s.root, "voice/app/a-guide.yaml"), SCRIPT);
    await runVoice(opts);
    assert.match(s.lines.join("\n"), /isn't in this clone's history/);
  });
});

describe("replacing files", () => {
  const inFolder = (f: (dir: string, state: () => Record<string, string>) => void): void => {
    const dir = mkdtempSync(join(tmpdir(), "help-voice-files-"));
    try {
      writeFileSync(join(dir, "one"), "old one");
      writeFileSync(join(dir, "two"), "old two");
      f(dir, () => Object.fromEntries(readdirSync(dir).sort().map((n) => [n, readFileSync(join(dir, n), "utf8")])));
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  };
  const files = (dir: string) => ["one", "two", "three"].map((n) => ({ path: join(dir, n), bytes: `new ${n}` }));

  it("writes every file, and leaves nothing beside them", () => {
    inFolder((dir, state) => {
      replaceFiles(files(dir));
      assert.deepEqual(state(), { one: "new one", three: "new three", two: "new two" });
    });
  });

  it("changes nothing when a file can't be written beside its place", () => {
    inFolder((dir, state) => {
      assert.throws(() => replaceFiles([...files(dir), { path: join(dir, "no", "four"), bytes: "x" }]), /ENOENT/);
      assert.deepEqual(state(), { one: "old one", two: "old two" });
    });
  });

  it("takes a file away again that wasn't there before", () => {
    inFolder((dir, state) => {
      const [one, two, three] = files(dir) as [{ path: string; bytes: string }, { path: string; bytes: string }, { path: string; bytes: string }];
      assert.throws(() => replaceFiles([three, one, two], (from, to) => (to === two.path && from.endsWith(".new") ? assert.fail("full") : renameSync(from, to))), /full/);
      assert.deepEqual(state(), { one: "old one", two: "old two" });
    });
  });

  it("says which file it couldn't put back, and keeps the old one beside it", () => {
    inFolder((dir, state) => {
      let n = 0;
      const once = (from: string, to: string): void => (++n > 1 ? assert.fail("the disk is gone") : renameSync(from, to));
      assert.throws(() => replaceFiles(files(dir), once), (err: Error & { notBack?: string[] }) => {
        assert.deepEqual(err.notBack, [join(dir, "one")]);
        return /the disk is gone/.test(err.message);
      });
      assert.deepEqual(state(), { one: "new one", "one.old": "old one", two: "old two" });
    });
  });
});

it("the key is read from the environment or one line of a file", () => {
  const dir = mkdtempSync(join(tmpdir(), "help-voice-key-"));
  try {
    const file = join(dir, "env");
    const read = (text: string): string | null => (writeFileSync(file, text), keyFrom({}, file));
    assert.equal(read(`A=1\nELEVENLABS_API_KEY="one"\n`), "one");
    assert.equal(read(`ELEVENLABS_API_KEY=two # mine\n`), "two");
    assert.equal(read(`export ELEVENLABS_API_KEY='three'\n`), "three");
    assert.equal(read(`OLD_ELEVENLABS_API_KEY=x\n#ELEVENLABS_API_KEY=y\nELEVENLABS_API_KEY=\nB=2\n`), null);
    assert.equal(keyFrom({ ELEVENLABS_API_KEY: " four " }, file), "four");
    assert.equal(keyFrom({}, undefined), null);
    assert.equal(keyFrom({}, join(dir, "none")), null);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

it("the command refuses bad arguments, and a key among them isn't a way in", () => {
  const run = (...args: string[]) => spawnSync(process.execPath, ["--import", "tsx", join(ROOT, "scripts", "voice.ts"), ...args], { cwd: ROOT, encoding: "utf8", env: { PATH: process.env.PATH } });
  for (const [args, why] of [
    [[], /are required/],
    [["--app", "rello", "--work", "/tmp/x", "--max-characters", "10"], /name at least one slug/],
    [["--app", "rello", "--work", "/tmp/x", "--max-characters", "many", "a"], /--max-characters must be a whole number/],
    [["--app", "rello", "--work", "/tmp/x", "--max-characters", "10", "--max-requests", "-1", "a"], /max-requests/],
    [["--app", "rello", "--work", "/tmp/x", "--max-characters", "10", "--max-requests", "some", "a"], /--max-requests must be a whole number/],
    [["--app", "rello", "--work", "/tmp/x", "--max-characters", "10", "a", "a"], /given twice/],
    [["--app", "rello", "--work", "/tmp/x", "--max-characters", "10", "../a"], /lowercase words/],
    [["--app", "rello", "--work", "/tmp/x", "--max-characters", "10", "--key", "k", "a"], /Unknown option '--key'/],
  ] as const) {
    const r = run(...args);
    assert.equal(r.status, 2, r.stderr);
    assert.match(r.stderr, why);
  }
  // Both limits reach the tool. Nothing is kept in this work folder, so one video needs one request.
  const work = mkdtempSync(join(tmpdir(), "help-voice-cli-"));
  try {
    const one = (...args: string[]) => run("--app", "rello", "--work", work, ...args, "add-your-photo");
    const none = one("--max-characters", "5000", "--max-requests", "0");
    assert.equal(none.status, 1, none.stderr);
    assert.match(none.stdout, /1 requests are more than --max-requests 0\. Nothing was written/);
    // Without --max-requests it goes on, to the key it doesn't have.
    assert.match(one("--max-characters", "5000").stdout, /no key: ELEVENLABS_API_KEY is not set/);
    assert.match(one("--max-characters", "9").stdout, /letters are more than --max-characters 9/);
  } finally {
    rmSync(work, { recursive: true, force: true });
  }
});
