---
# FACTS-PFP-HELP-261209 §4.3 FAQ row 6. Checked at PathfinderPro origin/main 1fc4004b:
# check-your-rate/readiness.ts:4-8 and :94-95 ("License numbers only decide which state disclosure shows on a quote.
# Quotes work in every state without them."), :221 ("Your page quotes in every state…"); rate-sheets/state-licensing.ts:5-24
# (no state-license record refuses a quote, ruled 2026-12-06; the state still drives limits, fees and disclosures);
# check-your-rate/CheckYourRateEditor.tsx:2524-2527 (S-20: no state picker). Get Started step: setup-guide/pfp-steps.ts
# (Confirm your licensed states), as main's ★1–★3 cite it. Licensing is each officer's own (AgentConfig.licensedStates,
# compliance/gate.ts:120-124), so a Team member saves their own; nothing owner-only.
# Checked again at c83804f2 (prompt 328): the state wording follows State advertising disclosures (Home Scout IdentityEditorClient.tsx:764-790), not the licensed states.
# Second read (328 amended), PathfinderPro 2c7e09bb: Home Scout 1faa1ddb IdentityEditorClient.tsx:598-637 (a state that still needs a detail shows no wording).
# AUDIT 40 HA-1251: Full has no Get Started page (PathfinderPro gateway/route-map.ts:191-196); its editor is Home Scout's Licensing & contact (gateway/identity-editor-link.ts:9-16, Home Scout AdminShell.tsx:51).
# Prompt 647: the link's words differ by where PathfinderPro is opened: src/lib/gateway/identity-editor-link.ts:61-67 @ f4d7072e.
title: Can I show rates in states I'm not licensed in?
type: faq
topic: rates
plans: [all]
routes: [/dashboard/settings/compliance, /dashboard/check-your-rate]
audience: everyone
lastChecked: "2027-01-01"
checkedAt: "f4d7072e"
quickAnswer: >-
  Yes. Quotes work in every state. The states you turn on under **State advertising
  disclosures** don't change which states get quotes.
related:
  - save-your-nmls-and-licensed-states
  - get-started-with-check-your-rate
  - put-your-check-your-rate-page-live-and-share-it
shortLink: faq-states
---

## More

- To add a state's wording on {{plan:signature}}, {{plan:rates}}, {{plan:check-your-rate}} or {{plan:check-your-rate-team}}, go to **Get Started** and open **Add your Licensing Info and Logo**. On {{term:Full PathfinderPro}}, open **Licensing & contact** instead. Under **State advertising disclosures**, turn on each state you advertise in. Fill in anything the state's line says it needs. When the line starts with **Ready**, click **Save changes**. Only Illinois, Texas, New York, Utah and Idaho are listed. See [[turn-on-a-states-advertising-wording]].
- A state you don't turn on still gets quotes.
- Save the states you're licensed in on the **Confirm your licensed states** step. See [[save-your-nmls-and-licensed-states]].
