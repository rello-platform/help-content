---
# FACTS-RELLO-HELP-261222 HI.6 21. Checked at Rello 7a14fc7d: components/team/brand-white-label/sections/brand-identity-section.tsx,
# shared.tsx:74-135 (Upload primary logo, Replace, Cancel, Remove), lib/branding/upload-logo.ts:6 (2 MB), lib/team-settings/tabs.ts:44,75,
# lib/configurations/tabs.ts:30, lib/auth/role-gates.ts:22-33 (who has each menu).
# Prompt 481, read at Rello 8e17ba33: step 3 only (brand-identity-section.tsx:294-295, brand-white-label/shared.tsx:108-115:
# Cancel is there while a chosen file is not saved yet; after the save it is gone and Remove shows). So Cancel is told before
# Save changes. The rest was not re-read.
title: Add your logo
type: how-to
topic: get-set-up
# Every plan but Free, which locks this screen (surface-route-map.ts; middleware.rallyroo-plan-access.test.ts:47-58).
plans: [home-insight-250, home-insight-1000, home-insight-2500, home-insight-agent-250, home-insight-agent-1000, home-insight-agent-2500, growth, professional, team, enterprise]
routes: [/team-settings/brand-tenant/brand, /configurations/brand]
audience: everyone
lastChecked: "2026-12-24"
checkedAt: "8e17ba33"
quickAnswer: >-
  Go to **Team Settings**, then **Brand & Tenant**, then **Brand & White-Label**. Add your logo under **Primary logo** and
  click **Save changes**. It isn't saved until you do.
path: [Team Settings, Brand & Tenant, Brand & White-Label]
shots:
  - id: rallyroo.brand.tab
  - id: rallyroo.brand.logo-empty
  - id: rallyroo.brand.logo
video:
  src: add-your-logo.mp4
  captions: add-your-logo.vtt
  poster: add-your-logo.webp
  phone:
    src: add-your-logo-phone.mp4
    poster: add-your-logo-phone.webp
    madeFrom: "f3f8db48"
  chapters:
    - { id: open-brand-white-label, title: "Open Brand & White-Label", startSeconds: 0 }
    - { id: choose-your-logo, title: "Choose your logo", startSeconds: 14 }
    - { id: press-save-changes, title: "Click Save changes", startSeconds: 28 }
related:
  - add-your-photo
  - add-your-nmls-and-company
shortLink: add-logo
---

:::callout{kind="before-you-start"}
- Only the account owner can change the logo.
- Use a PNG or JPEG file, up to 2 MB. It looks best at least 400 pixels wide, and wider than it is tall.
:::

## Steps

:::step{title="Open Brand & White-Label" shot="rallyroo.brand.tab" goTo="/team-settings/brand-tenant/brand" guide="section:brand-logo"}
Open **Team Settings** in the menu, then **Brand & Tenant**, then **Brand & White-Label**. If your menu says **Configurations** instead, open that, then **Brand & White-Label**.
:::

:::step{title="Choose your logo" shot="rallyroo.brand.logo-empty" goTo="/team-settings/brand-tenant/brand" guide="section:brand-logo"}
Stay on the **Brand Identity** tab. Under **Primary logo**, click **Upload primary logo** and pick your file. If you already have a logo, click **Replace**.
:::

:::step{title="Click Save changes" shot="rallyroo.brand.logo" goTo="/team-settings/brand-tenant/brand" guide="section:brand-logo"}
You see your new logo before it's saved. If it looks wrong, click **Cancel** under the logo and pick another file. If it looks right, click **Save changes**. The button says **Saved**.
:::

## More about this

:::callout{kind="good-to-know"}
- Your logo shows at the top of your homeowners' pages.
- You can upload a WebP file, but emails don't show that kind. Use a PNG or JPEG.
- To take your logo off, click **Remove**, then **Save changes**. Your homeowners' pages keep the old logo until you add a new one. If you need it off those pages too, message us.
:::

:::callout{kind="troubleshooting"}
### There is no Team Settings in my menu.
Look for **Configurations**. If you don't see that either, you aren't the account owner. Ask the owner to add the logo.

### It says the logo exceeds the size limit.
Your file is over 2 MB. Save a smaller copy and choose it again.
:::
