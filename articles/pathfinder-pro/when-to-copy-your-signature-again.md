---
# FACTS-PFP-HELP-261209 E-5 (§2A "When you must copy again"). Checked at PathfinderPro origin/main 1fc4004b.
# Re-copy fields: signature/signature-rules.ts:938-946 (RECOPY_FIELDS, D55_FIELDS :374-385) and :948-960 (adding or
# removing a social network). The notice: signature-rules.ts:45, shown only after a first copy (:963-974).
# No re-copy: the rate view (email-signature/SignatureEditor.tsx:1759), the banner (email-signature/banner.ts:15), an
# edited social link (signature-rules.ts:933-937). Photo, logo and colours are in neither list; the article leaves them
# out (FACTS marks the photo and logo INFERRED). Buttons: CopyPanel.tsx:518 ("Copy again" / "Copy signature").
# HA-445 (R-55): the Add to Email route needs its own press: CopyPanel.tsx:518 ("Copy again" once copied, else "Copy signature").
# Checked again at c83804f2 (prompt 328): colors, and a first photo or logo, are in the installed HTML too (the recorded host in signature/__tests__/fixtures), and the app shows no notice for them (signature-rules.ts:938-946).
# Second read (328 amended), PathfinderPro 2c7e09bb, check-your-rate f22c7230: a photo or logo uploads only on Save in its window
# (ImageUpload.tsx:295-318; rello-ui 2.69.0 ImageCropUpload.tsx:138-141).
# signature-rules.ts:428-434, :953-960 (a first link, or a cleared one, needs a new copy).
title: When to copy your signature again
type: explainer
topic: email-signature
plans: [signature, rates]
routes: [/dashboard/email-signature]
audience: everyone
lastChecked: "2026-12-22"
checkedAt: "2c7e09bb"
quickAnswer: >-
  Your rates, the way the rate line shows, and your banner update by themselves in emails. Changing your words,
  colors, buttons, contact details or design needs a new copy. For most of these, the screen tells you: "Saved. Copy your
  signature again and paste it into your mail app to use the new wording."
shots:
  - id: pfp.email-signature.page
  - id: pfp.email-signature.copy-again
related:
  - add-your-signature-to-gmail-outlook-or-apple-mail
  - get-started-with-signature
shortLink: copy-again
---

## Why some changes need a new copy

When you paste your signature into your mail app, the words go with it. Your rates, the rate line and the banner are pictures that load when the email is opened, so they stay up to date. Changed words don't reach the copy in your mail app until you {{term:Copy again|copy it again}} and paste it.

## Changes that update by themselves

You don't need to copy again after you change:

- your rates. They update on their own.
- how the rate line shows: **Fade**, **Still row** or **Headline**.
- anything in your banner: its words, color, link or dates.
- a social network's link, when you swap one link for another.

## Changes that need a new copy

Copy your signature again after you change:

- the design.
- any of the colors on the **Style** step.
- your photo or logo, if there wasn't one before. A new picture in place of an old one updates by itself.
- the legal wording. See [[change-the-legal-wording-on-your-signature]].
- a button's words or link.
- your name, business name, phone or web address.
- your address or job title.
- which social networks show. Adding or removing one needs a new copy.
- a social icon's link, when you add its first link or take away its only one.

After most of these, the editor says: "Saved. Copy your signature again and paste it into your mail app to use the new wording." You only see it once you have copied that signature before. It doesn't show after a change to your colors, photo or logo, so copy again without waiting for it.

## Copy it again

:::step{title="Open Email Signature" shot="pfp.email-signature.page" goTo="/dashboard/email-signature" guide="section:email-signature"}
Open **Email Signature** from the menu. Your signatures are listed.
:::

:::step{title="Copy the signature" shot="pfp.email-signature.copy-again" goTo="/dashboard/email-signature" guide="section:email-signature"}
On the signature's row, press **Copy again**. Or press **Edit**, open the last step, **Add to Email**, and press **Copy again** there. You see "Copied. Paste it into your mail app's signature settings."
:::

:::step{title="Paste it into your mail app"}
Open your mail app's signature settings. Replace the old signature with the new one, and save. See [[add-your-signature-to-gmail-outlook-or-apple-mail]].
:::

:::callout{kind="good-to-know"}
- A signature you have copied shows **Copied to email** on its row.
- Changes save by themselves. A new photo or logo saves when you press **Save** in its window.
:::
