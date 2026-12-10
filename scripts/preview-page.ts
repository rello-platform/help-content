/**
 * The preview's page data, widths and stylesheet (P-8): everything about a preview page that doesn't need React or
 * rello-ui, so the server (scripts/preview-core.ts) can import it without loading the components (rello-ui's
 * `/client` entry imports `next/link`, which only the esbuild bundles alias; see scripts/preview-next-link.ts).
 */
/** The width of the bubble's panel (rello-ui HelpBubble `.rhb-panel`) and of the phone frame (spec §4.2). */
export const TAB_WIDTH = 380;
export const PHONE_WIDTH = 390;
export const PHONE_HEIGHT = 844;

export type PreviewView =
  | { kind: "home" }
  | { kind: "article"; slug: string; embed: boolean }
  | { kind: "tab"; path: string }
  | { kind: "phone"; slug: string }
  | { kind: "missing"; path: string };

/** What the server puts in the page for the browser: everything but the bundle, which the client fetches. */
export interface PreviewPageData {
  app: string;
  view: PreviewView;
  /** The reader's plan keys from `?plans=a,b` (R-20: the app decides; the preview lets a writer try one). */
  userPlanKeys: string[] | null;
  /** The server's clock when it rendered, so the footer's age reads the same on both sides of hydration. */
  now: number;
  /** The build's summary line (`BUILD <app>: …`). */
  summary: string;
  /** A route that has articles, for the bar's "Help tab" link. */
  sampleRoute: string;
}

export const PREVIEW_CSS = `
html,body{margin:0;padding:0}
body{font-family:var(--font-body, system-ui), system-ui, -apple-system, "Segoe UI", sans-serif;background:var(--page-background, #F3F4F6);color:var(--foreground, #111827);line-height:1.5}
.pv-bar{display:flex;flex-wrap:wrap;align-items:center;gap:4px 16px;padding:8px 16px;background:var(--neutral-900, #1F2937);color:var(--neutral-50, #F9FAFB);font-size:13px}
.pv-bar strong{font-weight:700}
.pv-bar code{font-size:12px;color:var(--neutral-200, #E5E7EB)}
.pv-bar a{display:inline-flex;align-items:center;min-height:44px;padding:0 4px;color:var(--neutral-50, #F9FAFB);text-decoration:underline}
.pv-bar a:focus-visible{outline:2px solid var(--neutral-50, #F9FAFB);outline-offset:2px}
.pv-status{min-height:20px;padding:4px 16px;font-size:13px;background:var(--help-tint, #EEF4FB);color:var(--foreground, #111827)}
.pv-status:empty{display:none}
.pv-page{max-width:1100px;margin:0 auto;padding:24px 16px;background:var(--card-background, #FFFFFF)}
.pv-embed{padding:16px}
.pv-h{font-size:16px;font-weight:600;margin:0 0 12px}
.pv-stage{padding:24px 16px}
/* The bubble body (rello-ui .rhb-body): no padding, so HelpTab's sticky "Message us" sits on the frame's edge. */
.pv-tab{box-sizing:border-box;max-width:100%;height:min(70vh, 560px);overflow:auto;background:var(--card-background, #FFFFFF);border:1px solid var(--card-border, #D1D5DB);border-radius:14px;box-shadow:0 20px 25px -5px rgba(0,0,0,.1),0 8px 10px -6px rgba(0,0,0,.1);font-size:14px;line-height:1.45;padding:0}
.pv-phone{display:block;max-width:100%;border:12px solid var(--neutral-900, #1F2937);border-radius:40px;background:var(--card-background, #FFFFFF)}
`;
