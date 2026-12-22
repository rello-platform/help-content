/**
 * The reader roles an app really has (R-121, HA-1138). The schema can only check that `apps/<app>.yaml` agrees with
 * itself, so a misspelled role nobody else names used to build: every guide then carried a role no reader has, and the
 * reader who has the real one lost those guides with no error. The build refuses that here, before it writes anything.
 *
 * One list per app, copied from the app's own code; scripts/content.test.ts reads it too. An app that isn't listed may
 * declare any roles.
 */
import type { AppSlug } from "@rello-platform/slugs";
import type { HelpAppConfig } from "../types.js";

export const APP_READER_ROLES: Partial<Record<AppSlug, readonly string[]>> = {
  // GUIDE_ROLES, in its order: Rello src/lib/home-insight/guide-steps.ts:44 @ 9d74c48a8.
  rello: ["lo-owner", "lo-invited", "sponsored-agent", "agent-owner", "broker-owner"],
};

/** Every role the app file declares that the app doesn't have, and every one it has that the file leaves out. */
export function roleNameProblems(app: Pick<HelpAppConfig, "app" | "name" | "roles">): { path: string; message: string }[] {
  const real = Object.entries(APP_READER_ROLES).find(([slug]) => slug === app.app)?.[1];
  if (!real) return [];
  const declared = (app.roles ?? []).map((r) => r.key);
  const known = `its roles are ${real.join(", ")} (src/build/app-roles.ts)`;
  return [
    ...declared.flatMap((key, i) => (real.includes(key) ? [] : [{ path: `roles[${i}].key`, message: `"${key}" is not a role in ${app.name}; ${known}` }])),
    ...real.filter((key) => !declared.includes(key)).map((key) => ({ path: "roles", message: `"${key}" is missing: ${app.name} has it, and its readers would lose every guide that names it; ${known}` })),
  ];
}
