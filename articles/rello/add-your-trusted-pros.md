---
# FACTS-RELLO-HELP-261222 HI.6 26. Checked at The Oven 51f85c40: components/service-providers/ServiceProvidersManager.tsx (every
# word). The Home Scout 1faa1ddb components/homeowner-hub/ServiceProviders.tsx (Who to call: six trades, More, the empty trade).
# The Oven's name, and the words around it: Rallyroo KA, 261222-1521Z point 3. Rello's Setup guide says the same way in
# (src/lib/home-insight/dashboard-words.ts:48 at 34c4c349).
# Prompt 472, 2026-12-24: the line about a pro you take off was read at The Oven 95429b59
# (components/service-providers/ServiceProvidersManager.tsx:448-450 the word "Hidden"; app/(dashboard)/service-providers/
# page.tsx:23 the order; handleDelete takes the card off at once; api/agent/service-providers/[id]/route.ts keeps the pro)
# and seen on its demo at 5b90f1d. Words by the Rallyroo KA. checkedAt is that The Oven version. The words about Rallyroo's own screens were not re-read.
title: Add your trusted pros
type: how-to
topic: get-set-up
plans: [home-insight-250, home-insight-1000, home-insight-2500]
roles: [lo-owner]
routes: [/apps]
audience: everyone
lastChecked: "2026-12-24"
checkedAt: "95429b59"
quickAnswer: >-
  In the menu, click **Apps**. Open **The Oven**, then **Service Providers**. Click **Add provider** and fill in a name, a
  category and a phone number. They show on your homeowner pages.
path: [Apps, Service Providers, Add provider]
shots:
  - id: rallyroo.apps.trusted-pros
  - id: rallyroo.trusted-pros.list
  - id: rallyroo.trusted-pros.add
video:
  src: add-your-trusted-pros.mp4
  captions: add-your-trusted-pros.vtt
  poster: add-your-trusted-pros.webp
  phone:
    src: add-your-trusted-pros-phone.mp4
    poster: add-your-trusted-pros-phone.webp
    madeFrom: "77bf8726"
  chapters:
    - { id: open-service-providers, title: "Open Service Providers", startSeconds: 0 }
    - { id: press-add-provider, title: "Click Add provider", startSeconds: 11 }
    - { id: fill-in-their-details, title: "Fill in their details", startSeconds: 17 }
    - { id: save-them, title: "Save them", startSeconds: 34 }
related:
  - what-your-homeowner-sees-and-the-monthly-email
  - get-started-with-home-insight
shortLink: trusted-pros
---

Your {{term:trusted pros}} are local people you'd send a homeowner to, like a plumber or a roofer.

## Steps

:::step{title="Open Service Providers" shot="rallyroo.apps.trusted-pros" goTo="/apps" guide="section:apps-the-oven"}
In the menu, click **Apps**. Open **The Oven**. Then open **Service Providers**.
:::

:::step{title="Click Add provider" shot="rallyroo.trusted-pros.list"}
<!-- No goTo from here on: these screens are in another app. -->
Click **Add provider**. A box opens.
:::

:::step{title="Fill in their details" shot="rallyroo.trusted-pros.add"}
Type the **Provider name**. Pick a **Category**, like plumber or roofer. Type their **Phone** number. You can add a **Website** and a **Description** too.
:::

:::step{title="Save them" shot="rallyroo.trusted-pros.add"}
Click **Add provider** at the bottom of the box. They're now on your list. Do the same for each pro.
:::

## What your homeowner sees

On their page, your pros are under **Who to call**. Each trade has its own tab, and other trades are under **More**. Your homeowner can click **Call** to call the pro. If you have no one for a trade, the tab says so and tells them to ask you for a name. Until you add your first pro, **Who to call** says **No providers yet.**

## More about this

:::callout{kind="good-to-know"}
- To change a pro, click the pencil beside their name. Then click **Save changes**.
- To take a pro off, click the trash can. We ask you first. Your homeowners no longer see them. Next time you open **Service Providers**, they're at the end of the list, marked **Hidden**.
:::

:::callout{kind="troubleshooting"}
### It says "Enter a full 10-digit phone number."
Type the area code and the number.

### I added a pro and they aren't on my homeowner's page.
Open the page again and look under **Who to call**. Pros outside the main trades are under **More**.
:::
