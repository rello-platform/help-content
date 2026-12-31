---
# FACTS-PFP-HELP-261209 H-5 (§2A "Signatures for loan officers who don't sign in", §1.3 add-ons). Rewritten for HA-340
# from PathfinderPro's People code at origin/main 3648dc36 (unchanged at 1fc4004b): settings/PeopleSection.tsx:201-218
# (Add sends the extra-signature count + 1, so Add itself buys the one this person needs), :172-178, :222-234 and :442-485 (when
# Rello asks for terms, nothing is bought or created until the box is checked and Confirm pressed, under People),
# gateway/extras/people.ts:648-654 (pay, then create), :713-717 ("Added <name>."), :164 (paidKept line),
# extras/service.ts:21-31 (a raise reads the quote; acceptance_needed shows the terms), ExtrasSection.tsx:266-277 (Remove one). No Extras step: buying one in
# Extras first, then pressing Add, can buy two (HA-340). The price is the extra signatures row's (extras/catalog.ts:26-29).
# Second read (328 amended), PathfinderPro 2c7e09bb, check-your-rate f22c7230: a new profile has no company NMLS, so Copy is refused
# (install-api.js:493-495); the hub fills the name and personal NMLS from the account's first loan officer (Rello 9920c58f
# provisioning/push-agent.ts:344-355, :530-531; Home Scout 1faa1ddb provisioning-utils.ts:532-533, site-profile.ts:308).
# HA-1086: missing numbers show as samples in Preview (signature/sample.js:32-33, 73-74), so the check comes before Copy.
# HA-1094: Name and the small print are saved apart (SignatureEditor.tsx:1366, :1501; signature-rules.ts:722-737); CopyPanel.tsx:154.
# A reload empties the People form and picks Team login (PeopleSection.tsx:81-84); the Extras row doesn't refresh after an Add (ExtrasSection.tsx:78, :271-273).
title: Make a signature for a loan officer who doesn't sign in
type: how-to
topic: email-signature
plans: [signature, rates]
routes: [/dashboard/settings?tab=billing, /dashboard/email-signature]
audience: owner
lastChecked: "2026-12-22"
checkedAt: "2c7e09bb"
quickAnswer: >-
  You can make a signature for a loan officer who never signs in. But you could pay for one you can't copy: it needs
  both NMLS numbers, and you can't add them for that person yet. To go ahead, add them under **People** on the Billing
  tab, which buys one extra signature. Then make theirs on Email Signature.
path: [Your name, Settings & Billing, Billing, People, Email Signature, Your loan officers]
shots:
  - id: pfp.settings.billing-tab
  - id: pfp.settings.people-no-login
  - id: pfp.settings.people-no-login-terms
  - id: pfp.email-signature.loan-officers
  - id: pfp.email-signature.loan-officers-new
  - id: pfp.email-signature.loan-officer-preview
  - id: pfp.email-signature.loan-officer-preview-name
  - id: pfp.email-signature.loan-officer-copy
video:
  src: make-a-signature-for-a-loan-officer-who-doesnt-sign-in.mp4
  captions: make-a-signature-for-a-loan-officer-who-doesnt-sign-in.vtt
  poster: make-a-signature-for-a-loan-officer-who-doesnt-sign-in.webp
  phone:
    src: make-a-signature-for-a-loan-officer-who-doesnt-sign-in-phone.mp4
    poster: make-a-signature-for-a-loan-officer-who-doesnt-sign-in-phone.webp
    madeFrom: "c2442c14"
  chapters:
    - { id: open-billing, title: "Open Billing", startSeconds: 0 }
    - { id: choose-the-kind-of-person, title: "Choose the kind of person", startSeconds: 10 }
    - { id: add-the-loan-officer, title: "Add the loan officer", startSeconds: 18 }
    - { id: agree-to-the-charge-if-asked, title: "Agree to the charge, if asked", startSeconds: 37 }
    - { id: open-their-signatures, title: "Open their signatures", startSeconds: 52 }
    - { id: make-their-signature, title: "Make their signature", startSeconds: 61 }
    - { id: check-the-name-the-phone-and-both-nmls-numbers, title: "Check the name, the phone and both NMLS numbers", startSeconds: 74 }
    - { id: copy-it-and-send-it, title: "Copy it and send it", startSeconds: 139 }
    - { id: go-back-to-your-own, title: "Go back to your own", startSeconds: 177 }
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

:::step{title="Open Billing" shot="pfp.settings.billing-tab" goTo="/dashboard/settings" guide="tab:billing"}
Click your name, photo or initials in the top right corner and choose **Settings & Billing**. Click the **Billing** tab.
:::

:::step{title="Choose the kind of person" shot="pfp.settings.people-no-login" goTo="/dashboard/settings?tab=billing" guide="section:team"}
Scroll to **People**. Click **Loan officer without a login**.
:::

:::step{title="Add the loan officer" shot="pfp.settings.people-no-login" goTo="/dashboard/settings?tab=billing" guide="section:team"}
Adding them buys one more extra signature. First see its price on the extra signatures row under **Extras**. Then type their **First name**, **Last name** and **Email**, and click **Add**.
:::

:::step{title="Agree to the charge, if asked" shot="pfp.settings.people-no-login-terms" goTo="/dashboard/settings?tab=billing" guide="section:team"}
If terms open under **People**, read them, check the box and click **Confirm**. Nothing is bought, and nobody is added, until you do. When it's done, it says **Added** and their name.
:::

:::step{title="Open their signatures" shot="pfp.email-signature.loan-officers" goTo="/dashboard/email-signature" guide="section:email-signature"}
Choose **Email Signature** from the menu. Under **Your loan officers**, click the loan officer's name.
:::

:::step{title="Make their signature" shot="pfp.email-signature.loan-officers-new" goTo="/dashboard/email-signature" guide="section:email-signature"}
Click **New signature**. Don't copy it yet: the next step comes first. Design it the way you design your own. See [[create-and-design-your-email-signature]].
:::

:::step{title="Check the name, the phone and both NMLS numbers" shot="pfp.email-signature.loan-officer-preview-name" goTo="/dashboard/email-signature" guide="section:email-signature"}
Look at **Preview** and do every check here, even if the signature looks right.

- **The name.** Read the name in two places: the signature itself and the small print at the bottom. Changing **Name** doesn't change the small print.
- **Wrong in the signature?** Type theirs in **Name** on the **Wording** step.
- **Wrong in the small print?** On the same step, find **Legal wording**. Put the right name in **Words before** and leave the other words.
- **The phone.** If it isn't theirs, type theirs in **Phone** on the **Wording** step.
- **Both NMLS numbers.** Compare their number and the company's number with the real person and company.
- **A number is missing, or isn't theirs?** Stop. Don't copy or send the signature. **Preview** can show sample numbers, like 123456 and 654321, when none is saved. Contact us with the loan officer's name, their NMLS number and your company's NMLS number. We'll look into it and write back.

When everything is right, look at **Preview** once more.

::figure{image="pfp.email-signature.loan-officer-preview"}
:::

:::step{title="Copy it and send it" shot="pfp.email-signature.loan-officer-copy" goTo="/dashboard/email-signature" guide="section:email-signature"}
Is everything right? On **Add to Email**, click **Copy signature**. Wait until it says **Copied. Paste it into your mail app's signature settings.** If it says your browser didn't allow copying, the signature is selected for you. Press Ctrl+C, or Cmd+C on a Mac, and don't wait for **Copied**. It goes in their mail app, not yours. Paste it into an email to them, check that it's the right signature, and send it. If it says an NMLS number is missing, nothing was copied. Stop and contact us, as in the step before. If it says something else, see [[my-signature-wont-copy]].
:::

:::step{title="Go back to your own" shot="pfp.email-signature.loan-officers" goTo="/dashboard/email-signature" guide="section:email-signature"}
Click **My signatures** to work on your own signatures again.
:::

## More about this

:::callout{kind="good-to-know"}
- Each loan officer without a login uses one extra signature. Adding them under **People** buys it, so don't add one under **Extras** first. Doing both can buy two.
- Loan officers who have their own login make and edit their own signatures.
:::

:::callout{kind="troubleshooting"}
### It says each loan officer without a login needs an extra signature.
First read the box at the top of this page: you could pay for a signature you can't copy. To go ahead, reload the page. Under **People**, click **Loan officer without a login**, type their name and email again, and click **Add**. **Add** buys the extra signature they need. Don't add one under **Extras** as well.

### It says the extra you added for them is still on your account.
The loan officer wasn't added, but their extra signature was bought and kept. If you won't add them, reload the page, then click **Remove one** on the extra signatures row under **Extras**. Before you add them again, read the box at the top of this page. **Add** then buys one more, so reload the page again afterward and click **Remove one** there.

### I don't see Loan officer without a login or Add.
Only your account's owner can add people. Ask your account's owner.

### I don't see Your loan officers.
It shows only for the account's owner, once a loan officer without a login is on the account.
:::
