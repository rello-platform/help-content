---
# FACTS-PFP-HELP-261209 H-5 (§2A "Signatures for loan officers who don't sign in", §1.3 add-ons). Rewritten for HA-340
# from PathfinderPro's People code at origin/main 3648dc36 (unchanged at 1fc4004b): settings/PeopleSection.tsx:201-218
# (Add sends the extra-signature count + 1, so Add itself buys the one this person needs), :172-178, :222-234 and :442-485 (when
# Rello asks for terms, nothing is bought or created until the box is ticked and Confirm pressed, under People),
# gateway/extras/people.ts:648-654 (pay, then create), :713-717 ("Added <name>."), :164 (paidKept line),
# extras/service.ts:21-31 (a raise reads the quote; acceptance_needed shows the terms), ExtrasSection.tsx:266-277 (Remove one). No Extras step: buying one in
# Extras first, then pressing Add, can buy two (HA-340). The price is the extra signatures row's (extras/catalog.ts:26-29).
# Second read (328 amended), PathfinderPro 2c7e09bb, check-your-rate f22c7230: a new profile has no company NMLS, so Copy is refused
# (install-api.js:493-495); the hub fills the name and personal NMLS from the account's first loan officer (Rello 9920c58f
# provisioning/push-agent.ts:344-355, :530-531; Home Scout 1faa1ddb provisioning-utils.ts:532-533, site-profile.ts:308).
# HA-1086: missing numbers show as samples in Preview (signature/sample.js:32-33, 73-74), so the check comes before Copy.
title: Make a signature for a loan officer who doesn't sign in
type: how-to
topic: email-signature
plans: [signature, rates]
routes: [/dashboard/settings?tab=billing, /dashboard/email-signature]
audience: owner
lastChecked: "2026-12-22"
checkedAt: "2c7e09bb"
quickAnswer: >-
  You can make signatures for loan officers who never sign in. Add each one under **People** on the Billing tab.
  That buys one extra signature. Then make theirs from **Your loan officers** on Email Signature. Before you copy
  it, check the name and both NMLS numbers. You can't add those numbers for them yourself yet.
path: [Your name, Settings & Billing, Billing, People, Email Signature, Your loan officers]
shots:
  - id: pfp.settings.people-signature
  - id: pfp.settings.people-no-login
  - id: pfp.settings.people-no-login-terms
  - id: pfp.email-signature.loan-officers
video: coming-soon
related:
  - create-and-design-your-email-signature
  - add-your-signature-to-gmail-outlook-or-apple-mail
  - get-started-with-check-your-rate-team
shortLink: signature-for-officer
---

:::callout{kind="before-you-start"}
- Adding someone here buys an extra signature, so read this first. Their signature needs their own NMLS number and your company's NMLS number. It can't be copied while either one is missing. You can't add those numbers for them yourself yet, so you could pay for a signature you can't use.
- You need to be your account's owner. Only the owner can add people.
- Have each loan officer's first name, last name and email.
:::

## Steps

:::step{title="Open Billing" shot="pfp.settings.people-signature" goTo="/dashboard/settings" guide="tab:billing"}
Click your name in the top right corner and choose **Settings & Billing**. Press the **Billing** tab.
:::

:::step{title="Choose the kind of person" shot="pfp.settings.people-no-login" goTo="/dashboard/settings?tab=billing" guide="section:team"}
Scroll to **People**. Press **Loan officer without a login**.
:::

:::step{title="Add the loan officer" shot="pfp.settings.people-no-login" goTo="/dashboard/settings?tab=billing" guide="section:team"}
Type their **First name**, **Last name** and **Email**. Press **Add**. Adding them buys one more extra signature. Its price shows on the extra signatures row under **Extras**.
:::

:::step{title="Agree to the charge, if asked" shot="pfp.settings.people-no-login-terms" goTo="/dashboard/settings?tab=billing" guide="section:team"}
If terms open under **People**, read them, tick the box and press **Confirm**. Nothing is bought, and nobody is added, until you do. When it's done, it says **Added** and their name.
:::

:::step{title="Open their signatures" shot="pfp.email-signature.loan-officers" goTo="/dashboard/email-signature" guide="section:email-signature"}
Choose **Email Signature** from the menu. Under **Your loan officers**, press the loan officer's name.
:::

:::step{title="Make their signature" shot="pfp.email-signature.loan-officers" goTo="/dashboard/email-signature" guide="section:email-signature"}
Press **New signature** and design it the way you design your own. See [[create-and-design-your-email-signature]]. Don't copy it yet.
:::

:::step{title="Check the name and both NMLS numbers" shot="pfp.email-signature.loan-officers" goTo="/dashboard/email-signature" guide="section:email-signature"}
Look at **Preview**. Compare the name, their NMLS number and the company's NMLS number with the real person and company.

- **The name is wrong?** Type theirs in **Name** on the **Wording** step. Then read the small print at the bottom of the signature. If it names someone else, find **Legal wording** on the same step and put the right name in **Words before**.
- **A number is missing, or isn't theirs?** Stop. Don't copy or send the signature. **Preview** can show sample numbers, like 123456 and 654321, when none is saved. Contact us with the loan officer's name, their NMLS number and your company's NMLS number. We'll look into it and write back.
:::

:::step{title="Copy it and send it" shot="pfp.email-signature.loan-officers" goTo="/dashboard/email-signature" guide="section:email-signature"}
Is everything right? On **Add to Email**, press **Copy signature**. Send it to them to paste into their mail app. If it says an NMLS number is missing, nothing was copied. Stop and contact us, as in the step before.
:::

:::step{title="Go back to your own" shot="pfp.email-signature.loan-officers" goTo="/dashboard/email-signature" guide="section:email-signature"}
Press **My signatures** to work on your own signatures again.
:::

## More about this

:::callout{kind="good-to-know"}
- Each loan officer without a login uses one extra signature. Adding them under **People** buys it, so don't add one under **Extras** first. Doing both can buy two.
- Check the phone in **Preview** too. If it isn't theirs, type theirs on **Wording**.
- Loan officers who have their own login make and edit their own signatures.
:::

:::callout{kind="troubleshooting"}
### It says each loan officer without a login needs an extra signature.
Reload the page, then press **Add** under **People** again. **Add** buys the extra signature they need. Don't add one under **Extras** as well.

### It says the extra you added for them is still on your account.
The loan officer wasn't added, but their extra signature was bought and kept. If you won't add them, press **Remove one** on the extra signatures row under **Extras**. If you add them again, **Add** buys one more, so press **Remove one** there afterwards.

### I don't see Loan officer without a login or Add.
Only your account's owner can add people. Ask your account's owner.

### I don't see Your loan officers.
It shows only for the account's owner, once a loan officer without a login is on the account.
:::
