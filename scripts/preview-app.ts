/**
 * The preview's pages (P-8), shared by the server render (scripts/preview-render.ts) and the browser
 * (scripts/preview-client.ts) so the page the server sends and the page React hydrates are the same tree.
 *
 * Every help surface is the published rello-ui component (`@rello-platform/ui/help`, pinned in package.json), fed
 * the built bundle exactly as an app feeds it: HelpCenterHome (M1), HelpArticle variant="page" (M2), and HelpTab (M3)
 * in a 380 px frame with `articlesForPath` for the route. Whatever an app would do on a press (open the composer,
 * record feedback, go to a screen) is shown as a line in the preview's status bar instead: nothing is sent anywhere.
 *
 * Plain `createElement`, no JSX: scripts/ is typechecked without a JSX setting.
 */
import { createElement as h, useCallback, useMemo, useState, type ReactNode } from "react";
import type { HelpBubbleTabApi } from "@rello-platform/ui/client";
import { HelpArticle, HelpCenterHome, HelpTab } from "@rello-platform/ui/help";
import { articlesForPath } from "../src/routes.js";
import type { HelpArticle as HelpArticleData, HelpBundle, HelpGoTo, HelpSearchHit } from "../src/types.js";
import { PHONE_HEIGHT, PHONE_WIDTH, TAB_WIDTH, type PreviewPageData } from "./preview-page.js";

interface PreviewRootProps {
  bundle: HelpBundle;
  data: PreviewPageData;
  search: (query: string) => HelpSearchHit[];
}

const articleHref = (slug: string): string => `/${slug}`;

function withPlans(href: string, plans: string[] | null): string {
  if (!plans) return href;
  return `${href}${href.includes("?") ? "&" : "?"}plans=${encodeURIComponent(plans.join(","))}`;
}

function Bar(props: { data: PreviewPageData; slug: string | null }): ReactNode {
  const { data, slug } = props;
  const plans = data.userPlanKeys;
  const links: ReactNode[] = [
    h("a", { key: "home", href: withPlans("/", plans) }, "Home"),
    h("a", { key: "tab", href: withPlans(`/tab?path=${encodeURIComponent(data.view.kind === "tab" ? data.view.path : data.sampleRoute)}`, plans) }, "Help tab (380 px)"),
  ];
  if (slug) links.push(h("a", { key: "phone", href: withPlans(`/phone/${slug}`, plans) }, "Phone (390 px)"));
  if (slug && data.view.kind === "phone") links.push(h("a", { key: "page", href: withPlans(`/${slug}`, plans) }, "Full page"));
  return h(
    "nav",
    { className: "pv-bar", "aria-label": "Preview" },
    h("strong", null, "Preview"),
    h("code", null, data.summary),
    h("span", null, plans ? `Reader's plans: ${plans.join(", ") || "none"}` : "Reader's plan: not known (add ?plans=rates to try one)"),
    ...links,
  );
}

/** The whole page for one view. Same props → same tree on the server and in the browser. */
export function PreviewRoot(props: PreviewRootProps): ReactNode {
  const { bundle, data, search } = props;
  const [status, setStatus] = useState("");
  const say = useCallback((line: string) => setStatus(`Preview: ${line}`), []);
  const bySlug = useMemo(() => new Map(bundle.articles.map((a) => [a.slug, a])), [bundle]);
  const topicTitle = (key: string) => bundle.topics.find((t) => t.key === key)?.title ?? null;
  const goTo = (to: HelpGoTo) => say(`"Take me there" goes to ${to.path} in the app.`);
  const messageUs = () => say(`"Message us" opens the help bubble's message box in the app. Nothing is sent from the preview.`);
  const statusLine = h("div", { className: "pv-status", role: "status", "aria-live": "polite" }, status);
  const view = data.view;

  const articlePage = (a: HelpArticleData) =>
    h(HelpArticle, {
      article: a,
      images: bundle.images,
      glossary: bundle.glossary,
      plans: bundle.plans,
      userPlanKeys: data.userPlanKeys,
      seePlansHref: "/__preview/plans",
      articleHref,
      onFeedback: (helpful: boolean) => say(`"${helpful ? "Yes" : "No"}" is recorded by the app. Nothing is sent from the preview.`),
      onNote: async () => {
        say("the note goes to the app's feedback endpoint. Nothing is sent from the preview.");
        return { ok: true as const };
      },
      onMessageUs: messageUs,
      onGoTo: goTo,
      variant: "page",
      articleTitle: (slug: string) => bySlug.get(slug)?.title ?? null,
      crumbs: [{ label: "Help Center", href: "/" }, ...(topicTitle(a.topic) ? [{ label: topicTitle(a.topic) as string }] : [])],
    });

  if (view.kind === "home") {
    return h(
      "div",
      null,
      h(Bar, { data, slug: null }),
      statusLine,
      h(
        "div",
        { className: "pv-page" },
        h(HelpCenterHome, {
          bundle,
          search,
          popular: null,
          articleHref,
          onMessageUs: messageUs,
          footer: { commit: bundle.commit, builtAt: bundle.builtAt, stale: false },
          now: () => data.now,
        }),
      ),
    );
  }

  if (view.kind === "article") {
    const a = bySlug.get(view.slug);
    if (!a) return h(Missing, { data, path: `/${view.slug}` });
    if (view.embed) return h("div", null, statusLine, h("div", { className: "pv-embed" }, articlePage(a)));
    return h("div", null, h(Bar, { data, slug: a.slug }), statusLine, h("div", { className: "pv-page" }, articlePage(a)));
  }

  if (view.kind === "phone") {
    const a = bySlug.get(view.slug);
    if (!a) return h(Missing, { data, path: `/phone/${view.slug}` });
    return h(
      "div",
      null,
      h(Bar, { data, slug: a.slug }),
      h(
        "div",
        { className: "pv-stage" },
        h("h1", { className: "pv-h" }, `${a.title}, on a ${PHONE_WIDTH} px phone`),
        h("iframe", {
          src: withPlans(`/${a.slug}?embed=1`, data.userPlanKeys),
          width: String(PHONE_WIDTH),
          height: String(PHONE_HEIGHT),
          title: `${a.title}, on a ${PHONE_WIDTH} px phone`,
          className: "pv-phone",
        }),
      ),
    );
  }

  if (view.kind === "tab") {
    const [pathname, query] = splitRoute(view.path);
    const here = articlesForPath(bundle, pathname, query);
    const api: HelpBubbleTabApi = {
      close: () => say("the bubble closes."),
      openComposer: (prefill?: string) => say(`the bubble's message box opens${prefill ? ` with "${prefill}"` : ""}. Nothing is sent from the preview.`),
      selectTab: (id: string) => say(`the bubble shows its "${id}" tab.`),
    };
    return h(
      "div",
      null,
      h(Bar, { data, slug: null }),
      statusLine,
      h(
        "div",
        { className: "pv-stage" },
        h("h1", { className: "pv-h" }, `Help tab on ${view.path} (${here.length} ${here.length === 1 ? "article" : "articles"} for this page)`),
        h(
          "div",
          { "data-preview-frame": "tab", style: { width: TAB_WIDTH }, className: "pv-tab" },
          h(HelpTab, {
            api,
            articles: here,
            allArticles: bundle.articles,
            images: bundle.images,
            glossary: bundle.glossary,
            plans: bundle.plans,
            userPlanKeys: data.userPlanKeys,
            seePlansHref: "/__preview/plans",
            search,
            fullPageHref: articleHref,
            centerHref: "/",
            topics: bundle.topics,
            onHandoff: (a: { slug: string; title: string }) => say(`the app attaches "${a.slug}" to the message.`),
            onGoTo: goTo,
          }),
        ),
      ),
    );
  }

  return h(Missing, { data, path: view.path });
}

function Missing(props: { data: PreviewPageData; path: string }): ReactNode {
  return h(
    "div",
    null,
    h(Bar, { data: props.data, slug: null }),
    h("div", { className: "pv-page" }, h("h1", null, `No article at ${props.path}`), h("p", null, "The bundle has no article with that slug. ", h("a", { href: "/" }, "Back to the Help Center home"))),
  );
}

/** "/dashboard/rates?tab=x" → ["/dashboard/rates", "tab=x"]: the path, and the query `articlesForPath` reads `tab` from. */
export function splitRoute(route: string): [string, string | undefined] {
  const q = route.indexOf("?");
  return q < 0 ? [route, undefined] : [route.slice(0, q), route.slice(q + 1)];
}
