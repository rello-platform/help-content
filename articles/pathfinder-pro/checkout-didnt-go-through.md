---
# FACTS-PFP-HELP-261209 §4.4 T-13 (§1.4). Checked at PathfinderPro origin/main 1fc4004b: checkout/pricing-rules.ts:492-502
# (PRICING_MESSAGES), buyer-error-copy.ts:52-87 (add-on refusals), :101-102 (team-size refusal,
# CHECKOUT_OFFICER_COUNT_OUT_OF_RANGE), :109-110 (already-started line, CHECKOUT_KEY_REUSED; HA-422 fix, was :34-91),
# app/pricing/PricingClient.tsx:489, :509 ("Continue to secure checkout", "Continue without add-ons"),
# app/login/page.tsx:107 (account ready line), settings/PeopleSection.tsx:4-6, :36 (owner adds people, sends sign-in link). /checkout carries no data-guide key: no goTo.
# R-70 (a3-148): /checkout left the route tags (the help bubble mounts only in the (dashboard) layout). A troubleshooting
# article must carry a route, and no dashboard screen is where checkout fails, so this is a faq now: same slug, short
# link and body; the title became a question, as every faq title is.
# Second read (328 amended), PathfinderPro 2c7e09bb: PricingClient.tsx:383-387.
title: Why didn't my checkout go through?
type: faq
topic: plan-billing
plans: [all]
audience: everyone
lastChecked: "2026-12-22"
checkedAt: "2c7e09bb"
quickAnswer: >-
  If checkout stops with a message, you weren't charged for that try. Read the message: it says what to change. If an add-on isn't
  offered, continue without it. If you already have an account with that email, sign in instead.
path: [Pricing, Continue to secure checkout]
shots:
  - id: pfp.checkout.retry
  - id: pfp.checkout.page
  - id: pfp.checkout.without-add-ons
  - id: pfp.checkout.retry-continue
    standIn: true
  - id: pfp.settings.people
related:
  - get-started-with-signature
  - get-started-with-rates
  - get-started-with-check-your-rate
  - get-started-with-check-your-rate-team
shortLink: checkout-failed
---

## What you see

You press **Continue to secure checkout**, and a message shows instead of the payment page.

## Likely causes, in order

1. The email box is empty or the email isn't valid.
2. You already have an account with this email. The message says to sign in instead.
3. An add-on you chose isn't offered with this plan or billing choice.
4. Checkout isn't available right now.
5. The same checkout was already started with different details.

## Fix it

:::step{title="Read the message" shot="pfp.checkout.retry"}
Read the message. It shows under the button, or under the box that needs a fix, like **Your email** or **How many loan officers?**. It says what to change.
:::

:::step{title="Fix your email" shot="pfp.checkout.page"}
If it asks for your email, type it in **Your email**, like name@example.com. If you already have an account, sign in instead.
:::

:::step{title="Continue without the add-on" shot="pfp.checkout.without-add-ons"}
If an add-on isn't offered, press **Continue without add-ons**.
:::

:::step{title="Try again" shot="pfp.checkout.retry-continue"}
If checkout isn't available, wait a minute and press **Continue to secure checkout** again.
:::

## On Check Your Rate Team, as a loan officer

:::step{title="Ask your owner to add you" shot="pfp.settings.people"}
You don't check out yourself. Your account owner buys the plan, then adds you under **People** on the **Billing** tab of **Settings & Billing** and sends you a sign-in link. Ask your owner if you haven't been added.
:::

## More about this

:::callout{kind="good-to-know"}
- When checkout works, you pay on a secure payment page, then come straight back signed in.
- If you can't be signed in, we email you a sign-in link. If the link has expired, type your email on the sign-in page and press **Send me a sign-in link**.
:::

:::callout{kind="troubleshooting"}
### It says the checkout was already started with different details.
If you already paid, check your email for your sign-in link. Otherwise, try again in a few minutes, or contact us.

### It says that's more loan officers than the plan can start with.
Choose a smaller number, or contact us for a larger team.

### It says the plan already includes Check Your Rate.
Continue without add-ons. Check Your Rate is already in the plan.
:::
