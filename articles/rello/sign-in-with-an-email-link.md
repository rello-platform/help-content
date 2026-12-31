---
# FACTS-RELLO-HELP-261222 HI.6 46. Serves full Rallyroo too, so it names no plan and no role. Checked at Rello origin/main
# 9920c58fa: src/app/login/page.tsx, login/check-email/page.tsx, login/verify/page.tsx (every word on the three screens),
# and the magic-link route (24 hours, once, newest only, the same answer for an address we don't know; signed in 30 days).
title: Sign in with an email link
type: how-to
topic: account
plans: [all]
routes: [/login]
audience: everyone
lastChecked: "2026-12-22"
checkedAt: "9920c58f"
quickAnswer: >-
  There is no password. On the sign-in page, type your email and click **Send magic link**. Open the email we send you and
  click the link. It works once and lasts 24 hours.
path: [Sign-in page, Send magic link]
shots:
  - id: rallyroo.login.email
  - id: rallyroo.login.check-email
  - id: rallyroo.login.verified
video:
  src: sign-in-with-an-email-link.mp4
  captions: sign-in-with-an-email-link.vtt
  poster: sign-in-with-an-email-link.webp
  phone:
    src: sign-in-with-an-email-link-phone.mp4
    poster: sign-in-with-an-email-link-phone.webp
    madeFrom: "6138532d"
  chapters:
    - { id: type-your-email, title: "Type your email", startSeconds: 0 }
    - { id: open-the-email, title: "Open the email", startSeconds: 12 }
    - { id: youre-in, title: "You're in", startSeconds: 19 }
related:
  - add-your-nmls-and-company
shortLink: sign-in
---

## Steps

<!-- No goTo on any step: a reader who needs this guide is signed out. -->

:::step{title="Type your email" shot="rallyroo.login.email"}
Go to the sign-in page. In **Email address**, type the email you use for {{app}}. Click **Send magic link**.
:::

:::step{title="Open the email" shot="rallyroo.login.check-email"}
The page says **Check your email**. Find the email from {{app}} and click the link in it.
:::

:::step{title="You're in" shot="rallyroo.login.verified"}
The page says **You're signed in!** and takes you to your dashboard.
:::

## More about this

:::callout{kind="good-to-know"}
- Each link works once and lasts 24 hours.
- If you ask for a second link, use the newest one. The older one stops working.
- You stay signed in on that device for 30 days, unless you sign out.
:::

:::callout{kind="troubleshooting"}
### The email didn't come.
Look in your spam or junk folder. Then check the address you typed. The page says **Check your email** even when we don't know the address. Click **Try a different email** to go back.

### It says "Link invalid or expired".
The link was already used, is more than 24 hours old, or isn't the newest one. Click **Request a new link**.
:::
