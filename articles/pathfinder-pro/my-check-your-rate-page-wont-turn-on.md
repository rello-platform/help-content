---
# FACTS-PFP-HELP-261209 §4.4 T-8 (§2C "Going live: the one real rule"). Checked at PathfinderPro origin/main 1fc4004b:
# CYR/CheckYourRateEditor.tsx:477-540 (the switch goes back off on a 409 nmls_required), :1196-1215 (the message and its
# button), gateway/identity-editor-link.ts:36-41 ("Go to Identity →"), :60-62 (the message), site-config.ts:872
# (NMLS_UNKNOWN_MESSAGE), CheckYourRateEditor.tsx:500-506 (save failure lines), readiness.ts:1-10 (Ready to quote never
# blocks).
# Checked again at c83804f2 (prompt 328): Ready to quote has a "Your NMLS" row (readiness.ts:213) and going live needs it (api/check-your-rate/route.ts:559-563). Any other failed save leaves the switch on, with Try again (CheckYourRateEditor.tsx:567-577, :1244-1255).
# Second read (328 amended), PathfinderPro 2c7e09bb: on a team, only the owner can change the company NMLS
# (Home Scout 1faa1ddb IdentityEditorClient.tsx:437, :717-725).
title: My Check Your Rate page won't turn on
type: troubleshooting
topic: check-your-rate
plans: [check-your-rate, check-your-rate-team]
routes: [/dashboard/check-your-rate, /dashboard/setup/identity]
audience: everyone
lastChecked: "2026-12-22"
checkedAt: "2c7e09bb"
quickAnswer: >-
  Your page goes live only once your personal NMLS number is saved. If the **Page on** switch flips back off, click
  **Go to Identity →**, save your NMLS, then switch **Page on** again. Nothing else on
  the Ready to quote card stops it.
path: [Your name, Check Your Rate, Page on]
shots:
  - id: pfp.cyr.nmls-required
  - id: pfp.setup.identity-no-nmls
  - id: pfp.setup.identity-nmls
  - id: pfp.cyr.page-on-after-nmls
related:
  - put-your-check-your-rate-page-live-and-share-it
  - get-started-with-check-your-rate
  - my-page-says-live-but-borrowers-see-its-off
  - save-your-nmls-and-licensed-states
shortLink: cyr-wont-turn-on
---

## What you see

You switch **Page on**, and it flips back to off. A message says to add your personal NMLS in Setup → Identity before your Check Your Rate page can go live, and that your page stays off until then.

## Likely causes, in order

1. Your personal NMLS number isn't saved.
2. We couldn't check your NMLS at that moment. The switch stays on, but your page isn't live yet. The message says so and asks you to try again in a minute.
3. Your change didn't save, for example because your connection dropped. The switch stays on, but your page isn't live yet.

## Fix it

:::step{title="Open Identity" shot="pfp.cyr.nmls-required" goTo="/dashboard/check-your-rate" guide="section:check-your-rate"}
In the message at the top of your page, click **Go to Identity →**.
:::

:::step{title="Save your NMLS" shot="pfp.setup.identity-nmls" goTo="/dashboard/setup/identity" guide="section:identity"}
Add your personal NMLS number. If you own the account and the company NMLS number isn't there, add it too. Click **Save changes**. If you don't own the account, ask the owner to add the company number. Your page can go live without it. See [[save-your-nmls-and-licensed-states]].

::figure{image="pfp.setup.identity-no-nmls"}
:::

:::step{title="Switch Page on again" shot="pfp.cyr.page-on-after-nmls" goTo="/dashboard/check-your-rate" guide="section:check-your-rate"}
Click your name, photo or initials in the top right corner and choose **Check Your Rate**. Click **Edit** on your main page and switch **Page on**. The badge at the top says **Live**.
:::

## More about this

:::callout{kind="good-to-know"}
- Your personal NMLS is the only item on the **Ready to quote** card that can stop your page from going live. The rest help borrowers trust your quotes.
- On {{plan:signature}} or {{plan:rates}}, Check Your Rate opens only while your add-on is on. See [[put-your-check-your-rate-page-live-and-share-it]].
:::

:::callout{kind="troubleshooting"}
### It says "Your change was not saved. Check your connection."
Check your internet connection, then click **Try again** beside the message. Leave **Page on** as it is.

### It says my device clock looks wrong.
Set your computer's date and time to update by itself, then click **Try again** beside the message.

### It says it couldn't check my NMLS.
Wait a minute, then click **Try again** beside the message. Leave **Page on** as it is.
:::
