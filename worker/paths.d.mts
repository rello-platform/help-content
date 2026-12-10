// Types for worker/paths.mjs (plain ESM so publish-ci.mjs can import it under node without a build step).
export declare const BUCKET: "rello-help-content";
export declare const CACHE: Readonly<{ bundle: string; image: string; pointer: string; none: string; imageIndex: string }>;
export declare const CONTENT_TYPE: Readonly<{ json: string; webp: string }>;
export declare const APP_KEY: RegExp;
export declare const COMMIT: RegExp;
export declare const SHA8: RegExp;
export declare function pointerKey(app: string): string;
export declare function bundleKey(app: string, commit: string): string;
export declare function imageKey(app: string, sha8: string): string;
export declare function imageIndexKey(app: string): string;
