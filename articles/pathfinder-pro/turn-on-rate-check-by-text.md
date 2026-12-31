---
# FACTS-PFP-HELP-261209 §4.1 H-16 (§2C step 5). Labels checked at PathfinderPro origin/main 3648dc36
# (step-status.ts, RateCheckTextSection.tsx, status-copy.ts, texts-copy.ts). Title: FACTS's "Let agents text you for a
# rate (Rate Check by Text)" starts with "Let", which HOW_TO_VERBS (src/schema.ts:76) refuses; this title keeps the
# meaning (KA asked in the a4-91 paste-back). Price: R-43 ("Rate Check by Text setup $29 one time").
# HA-360 (R-51): the form's variants, settings/RateCheckTextSection.tsx @ 1fc4004b (unchanged since 3648dc36): registered
# team business :547-553 ("Your team's business is already registered … You don't need to enter business details again");
# no EIN question for Sole proprietorship / Branch of a brokerage :505-509, :579-581 (contract.ts:138); company pays
# :454-464 (status-copy.ts:95 COMPANY_PAYS_SETUP_COPY) in place of the fee checkbox :465-485; Submit off until checked :662.
# Second read (328 amended), PathfinderPro 2c7e09bb: rate-check/step-status.ts:26-27, contract.ts:209, status-copy.ts:39-51, :200-214.
title: Turn on Rate Check by Text so agents can text you for a rate
type: how-to
topic: check-your-rate
plans: [check-your-rate, check-your-rate-team]
routes: [/dashboard/check-your-rate, /dashboard/check-your-rate?tab=text]
audience: everyone
lastChecked: "2026-12-22"
checkedAt: "2c7e09bb"
quickAnswer: >-
  Real estate agents text RATE CHECK and the home's details to your number. They get your rate back in seconds, or the text comes to you to answer. Turn it
  on in the **Rate Check by Text** step of your page editor. Texting setup is $29, one time.
path: [Your name, Check Your Rate, Rate Check by Text]
shots:
  - id: pfp.cyr.rate-check
  - id: pfp.cyr.rate-check-form
  - id: pfp.cyr.rate-check-fee
  - id: pfp.cyr.rate-check-ready
  - id: pfp.cyr.rate-check-status
video:
  src: turn-on-rate-check-by-text.mp4
  captions: turn-on-rate-check-by-text.vtt
  poster: turn-on-rate-check-by-text.webp
  phone:
    src: turn-on-rate-check-by-text-phone.mp4
    poster: turn-on-rate-check-by-text-phone.webp
    madeFrom: "45cf2dc8"
  chapters:
    - id: open-rate-check-by-text
      title: "Open Rate Check by Text"
      startSeconds: 0
    - id: start-the-setup
      title: "Start the setup"
      startSeconds: 11
    - id: fill-in-your-business-details
      title: "Fill in your business details"
      startSeconds: 16
    - id: agree-to-the-setup-fee
      title: "Agree to the setup fee"
      startSeconds: 53
    - id: send-it
      title: "Send it"
      startSeconds: 76
    - id: watch-the-status
      title: "Watch the status"
      startSeconds: 83
related:
  - get-started-with-check-your-rate
  - put-your-check-your-rate-page-live-and-share-it
  - find-the-borrowers-who-priced-a-loan-on-your-page
  - reply-to-a-rate-check
shortLink: rate-check-text
---

:::callout{kind="before-you-start"}
- On a team whose business is already registered, you need none of this. The form says so.
- Otherwise, have your business type and your EIN, if you have one. An EIN is your business's tax number from the IRS.
- With an EIN: have your exact legal name, as printed on your IRS letter, and your website. The website must start with https:// and open without a login. Have the name and job title of the person who can sign for your business.
- No EIN, or your business type is Sole proprietorship or Branch of a brokerage? Have a real US mobile number, not an internet phone number. An LLC must have an EIN.
:::

## Steps

:::step{title="Open Rate Check by Text" shot="pfp.cyr.rate-check" goTo="/dashboard/check-your-rate?tab=text" guide="section:check-your-rate"}
Click your name, photo or initials in the top right corner and choose **Check Your Rate**. Open your main page and click the last step, **Rate Check by Text**.
:::

:::step{title="Start the setup" shot="pfp.cyr.rate-check" goTo="/dashboard/check-your-rate?tab=text" guide="section:check-your-rate"}
Click **Turn on Rate Check by text**.
:::

:::step{title="Fill in your business details" shot="pfp.cyr.rate-check-form" goTo="/dashboard/check-your-rate?tab=text" guide="section:check-your-rate"}
If the form says "Your team's business is already registered", there is nothing to fill in here. Go to the next step.

Otherwise, choose your **Business type**. Most types then ask **Do you have an EIN?**: answer it. **Sole proprietorship** and **Branch of a brokerage** don't ask. Then fill in each box the form shows.
:::

:::step{title="Agree to the setup fee" shot="pfp.cyr.rate-check-fee" goTo="/dashboard/check-your-rate?tab=text" guide="section:check-your-rate"}
If you see "Texting setup fee: paid by your company. Nothing is charged to you.", there is no box to check. Go to the next step.

Otherwise, read the **Texting setup fee** box and check it. If a second box asks you to agree to the terms, read it and check it too. **Submit** stays off until every box is checked.
:::

:::step{title="Send it" shot="pfp.cyr.rate-check-ready" goTo="/dashboard/check-your-rate?tab=text" guide="section:check-your-rate"}
Click **Submit**. Your details go to the mobile carriers for review.
:::

:::step{title="Watch the status" shot="pfp.cyr.rate-check-status" goTo="/dashboard/check-your-rate?tab=text" guide="section:check-your-rate"}
Come back to this step to see where it stands. The words change as it moves along, from **We have your details** to **Sent to the carriers**. It ends at **Live**, with your new number.
:::

## More about this

:::callout{kind="good-to-know"}
- It is optional. Check Your Rate works the same either way.
- Agents can text RATE CHECK, RATE or REVIEW, then the price, down payment or loan amount, credit score and ZIP, in any order. Missing details are asked for by text.
- Their texts show in your Pipeline, under **Rate Checks**. To answer one, see [[reply-to-a-rate-check]].
- Your first rate checks each month are free. When you pay the setup yourself, the setup box shows how many.
- When you pay the setup yourself, it is charged once, when you turn on texting. If the carriers refuse your registration, we refund it in full.
- On {{plan:check-your-rate-team}}, the company pays each loan officer's setup: at checkout for each one it chooses, and later for each one it adds. The setup box says so, and nothing is charged to you there.
- A review can take minutes, or 7 or more business days.
:::

:::callout{kind="troubleshooting"}
### It says to reply YES to a text.
Reply YES to that text within 24 hours. If the code runs out, click **Send a new code**.

### It says "Your registration needs a fix".
Click **Edit and resubmit**. Fill in your details again, and correct the boxes it names. Then click **Resubmit**.

### I don't see Rate Check by Text.
Check Your Rate isn't on for your account. Turn it on first, then look again.
:::
