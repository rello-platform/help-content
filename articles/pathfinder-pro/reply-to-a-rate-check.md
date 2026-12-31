---
# Prompt 356. Read at PathfinderPro 6d75a9ae and Rello 2445f7e8. Section D 3 of a1-328's FRESHNESS-LIST.
# The tab: components/pipeline/PipelineClient.tsx:523, :548-555; ?tab=rate_checks: pipeline/page.tsx:74-79. The list:
# components/rate-checks/RateCheckList.tsx; the actions: RateCheckActions.tsx; words: lib/gateway/rate-check/{actions,texts}-copy.ts.
# Whose rate checks: the signed-in officer's own (api/pipeline/rate-checks/route.ts). By phone: Rello lib/rate-check/mlo-reply.ts:1-45.
# Open the borrower opens Pre-Approval, a sample on these plans (route-map.ts:117, pre-approval/page.tsx:159), so it is explained, not a step.
# "Reply" joined HOW_TO_VERBS (src/schema.ts:85) in this PR. The build refuses ?tab=rate_checks (its path rule has no
# underscore), so only the first step has a "take me there", to Pipeline.
# AUDIT 40 HA-1252: "Quote link sent" reads pricingOutcome alone (gateway/rate-check/texts-copy.ts:259-265), written before the text goes (Rello rate-check/professional-sms.ts:893-901).
title: Reply to a rate check
type: how-to
topic: leads-pipeline
plans: [check-your-rate, check-your-rate-team]
routes: [/dashboard/pipeline]
audience: everyone
lastChecked: "2026-12-22"
checkedAt: "6d75a9ae"
quickAnswer: >-
  Open **Pipeline (Quotes)**, or **Pipeline** on Signature, Rates and Full PathfinderPro, and choose the **Rate Checks**
  tab. Click **Open** on one marked **New**. Type your answer under
  **Reply from here** and click **Send**. It goes to the agent as a text from the number they texted.
path: [Pipeline, Rate Checks]
shots:
  - id: pfp.pipeline.rate-checks
  - id: pfp.pipeline.rate-check-open
video:
  src: reply-to-a-rate-check.mp4
  captions: reply-to-a-rate-check.vtt
  poster: reply-to-a-rate-check.webp
  phone:
    src: reply-to-a-rate-check-phone.mp4
    poster: reply-to-a-rate-check-phone.webp
    madeFrom: "001328d7"
  chapters:
    - { id: open-rate-checks, title: "Open Rate Checks", startSeconds: 0 }
    - { id: find-one-that-needs-you, title: "Find one that needs you", startSeconds: 12 }
    - { id: open-it-and-read-the-texts, title: "Open it and read the texts", startSeconds: 28 }
    - { id: send-your-answer, title: "Send your answer", startSeconds: 49 }
    - { id: close-it-when-youre-done, title: "Close it when you're done", startSeconds: 63 }
related:
  - turn-on-rate-check-by-text
  - set-your-text-alerts-phone
  - find-the-borrowers-who-priced-a-loan-on-your-page
shortLink: rate-check-reply
---

:::callout{kind="before-you-start"}
- This is for real estate agents who text RATE CHECK to your number. Turn that on first. See [[turn-on-rate-check-by-text]].
- A rate check isn't a lead. It comes from an agent, and it has no borrower yet.
:::

## Steps

:::step{title="Open Rate Checks" shot="pfp.pipeline.rate-checks" goTo="/dashboard/pipeline" guide="section:practice-quote"}
Click your name, photo or initials in the top right corner and choose **Pipeline (Quotes)**, or **Pipeline** on {{plan:signature}}, {{plan:rates}} and {{term:Full PathfinderPro}}. Then choose the **Rate Checks** tab. You see your own rate checks, newest first.
:::

:::step{title="Find one that needs you" shot="pfp.pipeline.rate-checks"}
Look for **New** under **Status**. Under **What went back**, **Handed to you** means the agent got no rate, and it says why. **Quote link sent** means we found a rate. It doesn't confirm the agent got the text.
:::

:::step{title="Open it and read the texts" shot="pfp.pipeline.rate-check-open"}
Click **Open**. **Scenario** shows the loan the agent asked about. A detail marked **assumed** or **worked out** didn't come from the agent, so check it with them. **The texts** shows the newest messages, oldest first. Texts you send from your own phone's messages to the agent don't show there.
:::

:::step{title="Send your answer" shot="pfp.pipeline.rate-check-open"}
Under **Handle it**, type your answer in **Reply from here** and click **Send**. We send your exact words. You can also click **Call** or **Text from my phone**.
:::

:::step{title="Close it when you're done" shot="pfp.pipeline.rate-check-open"}
Click **Close this rate check**. The agent's next RATE CHECK text starts a new one.
:::

## More about this

:::callout{kind="good-to-know"}
- **From your phone:** when we text you about a rate check, reply to that text and your words go to the agent. If more than one is open, start with its code, like R7. To get these texts, see [[set-your-text-alerts-phone]].
- **The agent's name:** if you see only a phone number, click **Save this agent's name**. Type their first and last name and click **Save name**. It then shows on that agent's rate checks.
- The line above the list shows how many rate checks you've used this month, and how many are free. Once you pass the free ones, it shows how many are extra.
:::

:::callout{kind="troubleshooting"}
### It says my reply is on its way.
Don't send it again right away. It can try a few more times, and it is never sent twice. When it goes, it shows in **The texts**. If it isn't there later, call the agent.

### It says my reply wasn't delivered.
Read the reason. If the agent has opted out of texts from your number, call them instead.

### I clicked Open the borrower and saw a sample letter.
If letters aren't part of your plan, that page shows a sample. The agent's texts and the loan details stay in **Rate Checks**.
:::
