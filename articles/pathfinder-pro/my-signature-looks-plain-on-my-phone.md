---
# FACTS-PFP-HELP-261209 §4.4 T-7 (§2A Known limits). Checked at PathfinderPro origin/main 1fc4004b: ES/CopyPanel.tsx:62-92
# (the Gmail steps start "Open Gmail on a computer"), :97 (the Gmail phone app known limit). FACTS's "phone replies then
# use the computer signature" is not in code and is left out.
# HA-1084 (audit 32): the button reads Copy again once this signature has been copied (CopyPanel.tsx:518).
title: My signature looks plain on my phone
type: troubleshooting
topic: email-signature
plans: [signature, rates]
routes: [/dashboard/email-signature]
audience: everyone
lastChecked: "2026-12-22"
checkedAt: "c83804f2"
quickAnswer: >-
  The Gmail phone app sends signatures as plain text, so your photo, logo and rates don't show. Set up your signature in
  Gmail on a computer instead, and pick it for new emails and replies.
path: [Your name, Email Signature, Add to Email]
shots:
  - id: pfp.email-signature.copy-panel
related:
  - add-your-signature-to-gmail-outlook-or-apple-mail
  - my-signature-wont-copy
shortLink: sig-plain-phone
---

## What you see

Emails you send from your phone show your signature as plain words, with no photo, logo, buttons or rates.

## Likely cause

You set up your signature in the Gmail phone app. That app sends signatures as plain text.

## Fix it

:::step{title="Copy your signature" shot="pfp.email-signature.copy-panel" goTo="/dashboard/email-signature" guide="section:email-signature"}
On a computer, open **Email Signature**, press **Edit**, then the **Add to Email** step. Press **Copy signature**, or **Copy again** if you've copied it before.
:::

:::step{title="Paste it in Gmail on a computer"}
Open Gmail on a computer, then Settings (the gear), then See all settings. Under General, then Signature, paste it into a new signature. See [[add-your-signature-to-gmail-outlook-or-apple-mail]].
:::

:::step{title="Pick it for new emails and replies"}
Under Signature defaults, pick it for new emails and replies. Press Save Changes at the bottom.
:::

## More about this

:::callout{kind="good-to-know"}
- Gmail keeps a copy of images for a few minutes, so a change can take a little while to show.
:::
