// Types for worker/paths.mjs (plain ESM so publish-ci.mjs can import it under node without a build step).
export declare const BUCKET: "rello-help-content";
export declare const CACHE: Readonly<{ bundle: string; image: string; pointer: string; record: string; stats: string; none: string }>;
export declare const CONTENT_TYPE: Readonly<{ json: string; webp: string }>;
export declare const APP_KEY: RegExp;
export declare const COMMIT: RegExp;
export declare const SHA8: RegExp;
export declare const RECORD_TIME_MAX: number;
export declare const POINTER_CACHE_MS: number;
export declare const MAX_RECORD_WALK: number;
export declare const BEACON_MAX_BYTES: number;
export declare function bundleKey(app: string, commit: string): string;
export declare function imageKey(app: string, sha8: string): string;
export declare function recordPrefix(app: string): string;
export declare function recordKey(app: string, commitTime: string, commit: string): string;
export declare function parseRecordKey(key: string): { app: string; ms: number; commit: string } | null;
