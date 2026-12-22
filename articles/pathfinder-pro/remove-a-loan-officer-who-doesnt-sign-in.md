---
# Prompt 356. Read at PathfinderPro 6d75a9ae and Rello 2445f7e8. Section D 7 of a1-328's FRESHNESS-LIST. BLOCKER: NEEDS KA in the paste-back.
# Nobody can remove them in the app: People lists logins only (gateway/extras/people.ts:93-97, :162; settings/PeopleSection.tsx:263 sends
# kind "login" only), and lowering the count first is refused (gateway/extras/service.ts:196-201). The hub's remove route has no screen.
# The charge follows the count of extra signatures, not the person: Rello lib/billing/addon-quantity.ts:365-389 (prorated when lowered).
# Who can press Remove one: settings/ExtrasSection.tsx:192, :264-277 (the account owner).
title: Remove a loan officer who doesn't sign in
type: how-to
topic: plan-billing
plans: [signature, rates]
routes: [/dashboard/settings?tab=billing]
audience: owner
lastChecked: "2026-12-22"
checkedAt: "6d75a9ae"
quickAnswer: >-
  You can't remove them yourself yet, so write to us with their name and email. When we write back that they're removed,
  open the **Billing** tab and press **Remove one** on the extra signatures row. That last press is what stops the charge.
path: [Your name, Settings & Billing, Billing, Extras]
shots:
  - id: pfp.settings.people-signature
video: coming-soon
related:
  - make-a-signature-for-a-loan-officer-who-doesnt-sign-in
  - cancel-or-manage-your-billing
shortLink: remove-officer
---

:::callout{kind="before-you-start"}
- You need to be your account's owner.
- This is for a loan officer without a login, the kind you make a signature for. Someone with a login has their own **Remove** button under **People**.
:::

## Steps

:::step{title="Write to us"}
Send us the loan officer's first name, last name and email. Say you want them removed. They aren't listed under **People**, so there is no button for it there.
:::

:::step{title="Wait for our answer"}
Don't press **Remove one** yet. If every extra signature is in use, it refuses, and nothing changes until they're removed.
:::

:::step{title="Open Extras" shot="pfp.settings.people-signature" goTo="/dashboard/settings?tab=billing" guide="tab:billing"}
Click your name in the top right corner and choose **Settings & Billing**. Press the **Billing** tab and find **Extras**.
:::

:::step{title="Press Remove one" shot="pfp.settings.people-signature" goTo="/dashboard/settings?tab=billing" guide="tab:billing"}
On the extra signatures row, press **Remove one**. Check that the number goes down by one.
:::

:::step{title="Ask them to delete the signature"}
Ask the loan officer to delete the signature from their mail app. We can't take it out for them.
:::

## More about this

:::callout{kind="good-to-know"}
- You pay for the number on the extra signatures row. Removing the person doesn't lower it. **Remove one** does.
- When the number goes down, the time you paid for and didn't use comes back as a credit on your bill.
- Are you adding someone in their place? Tell us when you write. Adding a loan officer without a login under **People** buys one more extra signature.
:::

:::callout{kind="troubleshooting"}
### It says "Remove one first, then lower this. Nobody was removed."
The loan officer is still on your account. Write to us, and wait until we say they're removed.
:::
