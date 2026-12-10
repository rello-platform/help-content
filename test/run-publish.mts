// Child-process driver for the interleaving tests: runs ONE publishCi in its own process (as two Workers Builds runs
// would be), answering its post-deploy read from the real Worker handler over the shared fake bucket. argv[2] is the
// JSON options; the printed lines go to stdout; the exit code is publishCi's.
import { publishCi } from "../scripts/publish-ci.mjs";
import { workerFetch } from "./file-bucket.js";

const o = JSON.parse(process.argv[2] ?? "{}") as Parameters<typeof publishCi>[0] & { env: Record<string, string> };
const fetchImpl = await workerFetch(o.env.FAKE_R2_DIR ?? "", "rello-help-content");
// The one post-deploy wait (HA-102) is skipped here: each run reads through its own fresh Worker over the bucket.
const code = await publishCi({ ...o, fetch: fetchImpl, wait: async () => undefined, log: (l: string) => console.log(l) });
process.exit(code);
