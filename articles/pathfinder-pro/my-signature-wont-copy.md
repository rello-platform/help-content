---
# FACTS-PFP-HELP-261209 §4.4 T-5 (§2A Add to Email, "When a save is refused"). Checked at PathfinderPro origin/main
# 1fc4004b: ES/CopyPanel.tsx:122-124, :154, :467, :520-548 ("Save your changes first, then copy.", gaps line, manual
# copy line, "Try again"), signature/install-html.ts:69, :92-93 (gap labels), ES/refusal.ts:5 and
# SignatureEditor.tsx:735, :980 (the refusal sentence and its Go to button), identity-editor-link.ts:36-41.
# HA-1084 (audit 32): the button reads Copy again once this signature has been copied (CopyPanel.tsx:518).
# Second read (328 amended), PathfinderPro 2c7e09bb, check-your-rate f22c7230: a photo or logo uploads only on Save in its window
# (ImageUpload.tsx:295-318; rello-ui 2.69.0 ImageCropUpload.tsx:138-141). CopyPanel.tsx:539-546.
title: My signature won't copy
type: troubleshooting
topic: email-signature
plans: [signature, rates]
routes: [/dashboard/email-signature]
audience: everyone
lastChecked: "2026-12-22"
checkedAt: "2c7e09bb"
quickAnswer: >-
  Read the line beside or under the Copy button. It names what stopped the copy: a change that didn't save, a missing
  NMLS number, or your browser. Fix that, then click the button again. If your browser blocked it, press Ctrl+C, or
  Cmd+C on a Mac.
path: [Your name, Email Signature, Add to Email]
shots:
  - id: pfp.email-signature.copy-line
  - id: pfp.email-signature.copy-panel
  - id: pfp.setup.identity
  - id: pfp.setup.identity-nmls
related:
  - add-your-signature-to-gmail-outlook-or-apple-mail
  - get-started-with-signature
  - create-and-design-your-email-signature
shortLink: sig-wont-copy
---

## What you see

You click **Copy signature** or **Copy again** on **Add to Email**, and your signature isn't copied.

## Likely causes, in order

1. A change hasn't saved yet. The line says **Save your changes first, then copy.**
2. A change was refused. The line starts **This signature was not saved because** and names what is wrong.
3. An NMLS number is missing from your settings. The line starts **Nothing was copied.** and names it.
4. Your browser didn't allow copying. The signature is selected for you instead.
5. Something on our side failed. The line says **We couldn't build your signature right now. Nothing was copied.**

## Fix it

:::step{title="Open Add to Email" shot="pfp.email-signature.copy-line" goTo="/dashboard/email-signature" guide="section:email-signature"}
Click your name, photo or initials in the top right corner and choose **Email Signature**. Click **Edit** on your signature, then the **Add to Email** step. Read the line beside or under the button.
:::

:::step{title="Fix a change that didn't save" goTo="/dashboard/email-signature" guide="section:email-signature"}
If it says **Save your changes first, then copy.**, wait until the top says **All changes saved**. If you see **Retry** there, click it.

If a change was refused, click the **Go to** button in that message. It opens the box to fix. Fix it and wait until it says **All changes saved**. For what each box does, see [[create-and-design-your-email-signature]].
:::

:::step{title="Add a missing NMLS" shot="pfp.setup.identity-nmls" goTo="/dashboard/setup/identity" guide="section:identity"}
Is it a signature for a loan officer without a login? Stop here. Your own identity settings don't change theirs. See [[make-a-signature-for-a-loan-officer-who-doesnt-sign-in]].

Is it your own? If your NMLS number or your company's NMLS number is missing, click **Add it in your identity settings**, or **Add them** if both are missing. Save there, then come back.

::figure{image="pfp.setup.identity"}
:::

:::step{title="Copy by hand" goTo="/dashboard/email-signature" guide="section:email-signature"}
If your browser blocked the copy, the signature below the button is already selected. Press Ctrl+C, or Cmd+C on a Mac. That copies it, so skip the next step. You won't see **Copied**. Paste it into your mail app and check it there before you send it to anyone.
:::

:::step{title="Copy again" shot="pfp.email-signature.copy-panel" goTo="/dashboard/email-signature" guide="section:email-signature"}
If you fixed something above, click **Copy signature**, or **Copy again** if you've copied it before. When it works, it says **Copied. Paste it into your mail app's signature settings.** See [[add-your-signature-to-gmail-outlook-or-apple-mail]].
:::

## More about this

:::callout{kind="good-to-know"}
- Changes save by themselves a moment after you stop typing. A new photo or logo saves when you click **Save** in its window.
- Your NMLS numbers come from your settings. You can't type them on the signature.
:::

:::callout{kind="troubleshooting"}
### It says the signature was changed in another window.
Nothing was copied. The screen now shows the newer version. Check it, then copy again.

### It says "We couldn't build your signature right now."
Click **Try again**. If it keeps failing, contact us.
:::
