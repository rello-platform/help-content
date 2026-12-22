---
# FACTS-PFP-HELP-261209 §4.3 FAQ row 14. Checked at PathfinderPro origin/main 1fc4004b:
# components/gateway/PlanSwitchPanel.tsx:6-9 (each line as the billing preview sends it; PFP computes no price), :225-237
# ("Total", "Due now"), :727 ("Switch to {plan}" opens the preview), :756-790 (only the second
# "Switch to" or the Review-and-confirm dialog sends the change); gateway/billing-owner-lines.ts:19 ("Only your account's owner
# or an admin can change your plan."). FACTS-vs-code: "unused time becomes account credit" is FACTS §1.5's reading of the
# PFP-GATEWAY spec §4.10 (Stripe behaviour); no PathfinderPro code states it, so it is left out here (code wins).
# Second read (328 amended), PathfinderPro 2c7e09bb: Rello 9920c58f billing/switch/plan.ts:57-58, :418.
title: What does switching plans cost?
type: faq
topic: plan-billing
plans: [all]
routes: [/dashboard/upgrade]
audience: everyone
lastChecked: "2026-12-22"
checkedAt: "2c7e09bb"
quickAnswer: >-
  You see the exact cost before anything changes. On the plans page, press **Switch to** and the plan's name. You see
  each line of your new bill, the **Total** and what is **Due now**. Nothing changes until you confirm.
related:
  - what-each-plan-includes
  - change-your-plan
  - checkout-didnt-go-through
shortLink: faq-switch-cost
---

## More

- Only your account's owner or an admin can change the plan. On Check Your Rate Team, as a loan officer, ask your owner.
- While a Check Your Rate plan's free trial is running, you can't change plans. You can change once it ends, or cancel the trial.
- See [[change-your-plan]] for each step, and [[what-each-plan-includes]] to compare plans.
