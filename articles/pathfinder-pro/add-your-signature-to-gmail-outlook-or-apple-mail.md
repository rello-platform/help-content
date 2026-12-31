---
# FACTS-PFP-HELP-261209 ★7 (§2A Add to Email, CopyPanel install steps and Known limits). Labels and mail-app steps
# checked at PathfinderPro origin/main 3648dc36 (CopyPanel.tsx:62-99). The mail-app steps have no picture (R-69 C):
# PathfinderPro can't shoot another company's app, so the step text carries them.
# goTo keys: R-41; where each one renders is in the a3-82 evidence tables ("goTo keys").
# HA-1084 (audit 32): the button reads Copy again once this signature has been copied (CopyPanel.tsx:518).
# Second read (328 amended), PathfinderPro 2c7e09bb, check-your-rate f22c7230: loans that don't fit are left off
# (src/signature/render/rate-views.js:318-385). CopyPanel.tsx:539-546.
title: Add your signature to Gmail, Outlook or Apple Mail
type: how-to
topic: email-signature
plans: [signature, rates]
routes: [/dashboard/email-signature]
audience: everyone
lastChecked: "2026-12-22"
checkedAt: "2c7e09bb"
quickAnswer: >-
  Open your signature, go to the **Add to Email** step and click **Copy signature**. Then paste it into your mail
  app's signature settings. Do this on a computer, not a phone. Your rates update by themselves after that.
path: [Your name, Email Signature, Edit, Add to Email, Copy signature]
shots:
  - id: pfp.email-signature.page
  - id: pfp.email-signature.add-to-email
video:
  src: add-your-signature-to-gmail-outlook-or-apple-mail.mp4
  captions: add-your-signature-to-gmail-outlook-or-apple-mail.vtt
  poster: add-your-signature-to-gmail-outlook-or-apple-mail.webp
  phone:
    src: add-your-signature-to-gmail-outlook-or-apple-mail-phone.mp4
    poster: add-your-signature-to-gmail-outlook-or-apple-mail-phone.webp
    madeFrom: "7378641a"
  chapters:
    - id: open-your-signature
      title: "Open your signature"
      startSeconds: 0
    - id: copy-it
      title: "Copy it"
      startSeconds: 10
    - id: paste-it-into-gmail
      title: "Paste it into Gmail"
      startSeconds: 22
    - id: or-paste-it-into-outlook
      title: "Or paste it into Outlook"
      startSeconds: 43
    - id: or-paste-it-into-apple-mail
      title: "Or paste it into Apple Mail"
      startSeconds: 61
related:
  - get-started-with-signature
  - get-started-with-rates
  - how-the-rates-your-clients-see-are-made
  - create-and-design-your-email-signature
shortLink: add-signature
---

:::callout{kind="before-you-start"}
- Make your signature first. On **Email Signature**, click **New signature** and work through the tabs.
- Save your personal and company NMLS numbers. The signature won't copy without them.
- Use a computer. The Gmail phone app sends signatures as plain text.
:::

## Steps

:::step{title="Open your signature" shot="pfp.email-signature.page" goTo="/dashboard/email-signature" guide="section:email-signature"}
Click your name, photo or initials in the top right corner and choose **Email Signature**. Click **Edit** on the signature you want.
:::

:::step{title="Copy it" shot="pfp.email-signature.add-to-email" goTo="/dashboard/email-signature" guide="section:email-signature"}
Click the **Add to Email** step. Click **Copy signature**. You see "Copied. Paste it into your mail app's signature settings." The button now reads **Copy again**.
:::

:::step{title="Paste it into Gmail"}
Open Gmail on a computer. Click the gear, then **See all settings**. Under **General**, find **Signature** and click **Create new**. Name it, click in the box and paste. Under **Signature defaults**, pick it for new emails and replies. Click **Save Changes** at the bottom.
:::

:::step{title="Or paste it into Outlook"}
In Outlook on the web, open **Settings**, then **Mail**, then **Compose and reply**. In Outlook for Windows or Mac, open **Settings**, then **Signatures**. Add a new signature, name it and paste. Choose it for new messages and replies, then click **Save**.
:::

:::step{title="Or paste it into Apple Mail"}
Open Mail, then **Settings**, then **Signatures**. Choose your account and click **+**. Uncheck **Always match my default message font**. Click in the signature area and paste. Close Settings.
:::

## More about this

:::callout{kind="good-to-know"}
- The **Add to Email** step has the same steps for each mail app. Click **Gmail**, **Outlook** or **Apple Mail** to see them.
- Your rates, the way the rate line shows, and your banner update by themselves. You don't copy again for those.
- Copy again after you change the wording, the design, the colors, a button, your name, business name, phone, web address, address or job title. Do the same when you add or remove a social network, give an icon its first link or take away its only one, or add a photo or logo for the first time. For most of these, the screen tells you: "Saved. Copy your signature again and paste it into your mail app to use the new wording."
- If your rates go more than 4 days without an update, the rate line hides until they are current again.
:::

:::callout{kind="tip"}
- To paste, press Ctrl+V. On a Mac, press Cmd+V.
- Set up your signature in Gmail on a computer. The Gmail phone app sends signatures as plain text.
:::

:::callout{kind="troubleshooting"}
### Outlook shows only one rate.
Desktop Outlook for Windows shows only the first rate, not the fading list. On the **Style** step, under **How the rate line shows**, choose **Still row** to show your loans side by side. If they don't all fit, the last ones are left off, so check the **Preview**.

### My rates show as of when the email arrived.
Apple Mail Privacy Protection loads the pictures when the email is delivered, so the rates show as of delivery.

### A change takes a while to show in Gmail.
Gmail keeps a copy of pictures for a few minutes, so a change can take a little while to show.

### My browser didn't let me copy.
The signature is selected for you instead. Press Ctrl+C, or Cmd+C on a Mac, to copy it. Then paste it into your mail app.

### It says my NMLS number is missing.
Nothing was copied. Click **Add it in your identity settings** and save the number there. Then click the copy button again.
:::
