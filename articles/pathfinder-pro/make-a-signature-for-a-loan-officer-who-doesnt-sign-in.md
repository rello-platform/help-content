---
# FACTS-PFP-HELP-261209 H-5 (§2A "Signatures for loan officers who don't sign in", §1.3 add-ons).
# Labels checked at PathfinderPro origin/main 3648dc36. FACTS says $5 a month (the live pricing page); PathfinderPro's
# code holds no price (extras/catalog.ts:26-29: prices come only from Rello's catalog read, "no price literal in PFP"),
# so the article points to the price on the Extras row instead of typing a number.
# No goTo on the two Extras steps: the Extras section carries no data-guide key (BillingTab.tsx:168 renders it bare).
title: Make a signature for a loan officer who doesn't sign in
type: how-to
topic: email-signature
plans: [signature, rates]
routes: [/dashboard/settings?tab=billing, /dashboard/email-signature]
audience: owner
lastChecked: "2026-12-10"
checkedAt: "3648dc36"
quickAnswer: >-
  You can make and edit signatures for loan officers who never sign in. Each one needs one extra signature, which you
  add under **Extras** in Billing. Then add them under **People** as a loan officer without a login, and make their
  signature from **Your loan officers** on Email Signature.
path: [Your name, Settings & Billing, Billing, Extras, People, Email Signature, Your loan officers]
shots:
  - id: pfp.settings.extras
    standIn: true
  - id: pfp.settings.people-signature
    standIn: true
  - id: pfp.email-signature.loan-officers
    standIn: true
video: coming-soon
related:
  - create-and-design-your-email-signature
  - add-your-signature-to-gmail-outlook-or-apple-mail
  - get-started-with-check-your-rate-team
shortLink: signature-for-officer
---

:::callout{kind="before-you-start"}
- You need to be your account's owner. Only the owner can add people.
- Have each loan officer's first name, last name and email.
:::

## Steps

:::step{title="Open Billing" shot="pfp.settings.extras" goTo="/dashboard/settings" guide="tab:billing"}
Click your name in the top right corner and choose **Settings & Billing**. Press the **Billing** tab.
:::

:::step{title="Add an extra signature" shot="pfp.settings.extras"}
Under **Extras**, find extra signatures. Its price shows on that row. Press **Add one**.
:::

:::step{title="Agree to the charge" shot="pfp.settings.extras"}
Read the terms that open under the row. Tick the box, then press **Confirm**. The row then says how many you have.
:::

:::step{title="Choose the kind of person" shot="pfp.settings.people-signature" goTo="/dashboard/settings?tab=billing" guide="section:team"}
Scroll to **People**. Press **Loan officer without a login**.
:::

:::step{title="Add the loan officer" shot="pfp.settings.people-signature" goTo="/dashboard/settings?tab=billing" guide="section:team"}
Type their **First name**, **Last name** and **Email**. Press **Add**.
:::

:::step{title="Open their signatures" shot="pfp.email-signature.loan-officers" goTo="/dashboard/email-signature" guide="section:email-signature"}
Choose **Email Signature** from the menu. Under **Your loan officers**, press the loan officer's name.
:::

:::step{title="Make their signature" shot="pfp.email-signature.loan-officers" goTo="/dashboard/email-signature" guide="section:email-signature"}
Press **New signature** and design it the way you design your own. See [[create-and-design-your-email-signature]]. On **Add to Email**, press **Copy signature**. Send it to them to paste into their mail app.
:::

:::step{title="Go back to your own" shot="pfp.email-signature.loan-officers" goTo="/dashboard/email-signature" guide="section:email-signature"}
Press **My signatures** to work on your own signatures again.
:::

## More about this

:::callout{kind="good-to-know"}
- Each loan officer without a login uses one extra signature. Add one under **Extras** for each person.
- Their name, phone and other contact details come from their own profile, not yours.
- Loan officers who have their own login make and edit their own signatures.
:::

:::callout{kind="troubleshooting"}
### It says "You pay for … extra signatures, and each loan officer without a login needs one."
Every extra signature you pay for is in use. Press **Add one** under **Extras**, then add the person again.

### I don't see Add one or Add.
Only your account's owner can add people, and only the owner or an admin can change extras. Ask your account's owner.

### I don't see Your loan officers.
It shows only for the account's owner, once a loan officer without a login is on the account.
:::
