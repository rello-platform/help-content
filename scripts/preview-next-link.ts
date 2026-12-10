/**
 * The preview's stand-in for `next/link` (P-8). rello-ui's `/client` entry imports `next/link` for components the
 * help pages never render; `next` is an optional peer of rello-ui and this repo doesn't install it, so the preview's
 * esbuild alias points the import here. A plain anchor, so anything that did use it would still be a real link.
 */
import { createElement, type AnchorHTMLAttributes, type ReactNode } from "react";

type LinkProps = Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "href"> & { href: string | { pathname?: string }; children?: ReactNode; prefetch?: unknown; replace?: unknown; scroll?: unknown; shallow?: unknown };

export default function Link(props: LinkProps) {
  const { href, children, prefetch: _p, replace: _r, scroll: _s, shallow: _sh, ...rest } = props;
  void _p;
  void _r;
  void _s;
  void _sh;
  const to = typeof href === "string" ? href : (href.pathname ?? "/");
  return createElement("a", { ...rest, href: to }, children);
}
