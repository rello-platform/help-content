// Types for worker/pointer.mjs: the one pointer validator, shared by publish-ci and the Worker (R-30).
import type { HelpPointer } from "../dist/types.js";
export declare const POINTER_FIELDS: readonly string[];
export type PointerCheck = { ok: true; pointer: HelpPointer } | { ok: false; reason: string };
export declare function validatePointer(value: unknown, app: string): PointerCheck;
export declare function validateRecord(key: string, text: string, app: string): PointerCheck;
