---
# Prompt 356. Read at PathfinderPro 6d75a9ae and Rello 2445f7e8. Section D 3 of a1-328's FRESHNESS-LIST.
# The tab: components/pipeline/PipelineClient.tsx:523, :548-555; ?tab=rate_checks: pipeline/page.tsx:74-79. The list:
# components/rate-checks/RateCheckList.tsx; the actions: RateCheckActions.tsx; words: lib/gateway/rate-check/{actions,texts}-copy.ts.
# Whose rate checks: the signed-in officer's own (api/pipeline/rate-checks/route.ts). By phone: Rello lib/rate-check/mlo-reply.ts:1-45.
# Open the borrower opens Pre-Approval, a sample on these plans (route-map.ts:117, pre-approval/page.tsx:159), so it is explained, not a step.
# "Reply" isn't in HOW_TO_VERBS (src/schema.ts:85); added in this PR.
title: Reply to a rate check
type: how-to
topic: leads-pipeline
plans: [check-your-rate, check-your-rate-team]
routes: [/dashboard/pipeline, /dashboard/pipeline?tab=rate_checks]
audience: everyone
lastChecked: "2026-12-22"
checkedAt: "6d75a9ae"
quickAnswer: >-
  Open **Pipeline** and choose the **Rate Checks** tab. Press **Open** on one marked **New**. Type your answer under
  **Reply from here** and press **Send**. It goes to the agent as a text from the number they texted.
path: [Your name, Pipeline, Rate Checks]
shots:
  - id: pfp.pipeline.rate-checks
    standIn: true
  - id: pfp.pipeline.rate-check-open
    standIn: true
video: coming-soon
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

:::step{title="Open Rate Checks" shot="pfp.pipeline.rate-checks" goTo="/dashboard/pipeline?tab=rate_checks"}
Click your name in the top right corner and choose **Pipeline**. Choose the **Rate Checks** tab. You see your own rate checks, newest first.
:::

:::step{title="Find one that needs you" shot="pfp.pipeline.rate-checks" goTo="/dashboard/pipeline?tab=rate_checks"}
Look for **New** under **Status**. Under **What went back**, **Handed to you** means the agent got no rate, and it says why. **Quote link sent** means they got one.
:::

:::step{title="Open it and read the texts" shot="pfp.pipeline.rate-check-open" goTo="/dashboard/pipeline?tab=rate_checks"}
Press **Open**. **Scenario** shows the loan the agent asked about. A detail marked **assumed** or **worked out** didn't come from the agent, so check it with them. **The texts** shows every message, oldest first.
:::

:::step{title="Send your answer" shot="pfp.pipeline.rate-check-open" goTo="/dashboard/pipeline?tab=rate_checks"}
Under **Handle it**, type your answer in **Reply from here** and press **Send**. The agent gets your exact words. You can also press **Call** or **Text from my phone**.
:::

:::step{title="Close it when you're done" shot="pfp.pipeline.rate-check-open" goTo="/dashboard/pipeline?tab=rate_checks"}
Press **Close this rate check**. The agent's next RATE CHECK text starts a new one.
:::

## More about this

:::callout{kind="good-to-know"}
- **From your phone:** when we text you about a rate check, reply to that text and your words go to the agent. If more than one is open, start with its code, like R7. To get these texts, see [[set-your-text-alerts-phone]].
- **The agent's name:** if you see only a phone number, press **Save this agent's name** and type it. It then shows on that agent's rate checks.
- The line above the list shows how many rate checks you've used this month, and how many are free.
:::

:::callout{kind="troubleshooting"}
### It says my reply is on its way.
You don't need to send it again. It keeps trying, and it is never sent twice.

### It says my reply wasn't delivered.
Read the reason. If the agent has opted out of texts from your number, call them instead.

### I pressed Open the borrower and saw a sample letter.
Letters aren't part of your plan, so that page shows a sample. The agent's texts and the loan details stay in **Rate Checks**.
:::
