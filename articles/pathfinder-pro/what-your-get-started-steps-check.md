---
# FACTS-PFP-HELP-261209 E-3 (§1.4 step table). Checked at PathfinderPro origin/main 1fc4004b.
# Steps per plan: gateway/setup-progress.ts:188 (BASE) and :194-226 (stepIdsFor); order setup-guide/step-ids.ts:43-56.
# "Checks off when" lines: dashboard/setup/setup-steps.ts:41, 63-78, and upgrade-content v0.18.0 src/pfp.ts:277 (rate widget).
# The unknown state's screen words contain a word the build refuses (DISCOVERED by wave 1), so they are described, not quoted.
# Team member (R-47): gateway/setup-progress.ts stepIdsFor (team step owner-only), readBatch lenders read by tenantId
# (the company's lenders); no Add a lender for a member (MyRatesSimple.tsx:56-59).
# HA-445 (R-55, as R-51 HA-366): visible legend "Licensed states" (compliance/ComplianceSettingsForm.tsx:395; :408 is the aria-label).
# Checked again at c83804f2 (prompt 328): steps per plan: setup-progress.ts:197-234; closing costs :686-692; the website step reads a saved widget :519-533; the assumptions step can open again :552-563.
# Second read (328 amended), PathfinderPro 2c7e09bb: Set up Check Your Rate waits for Page on and the test quote for a quote
# (setup-progress.ts:673-679).
# Second read (328 amended), PathfinderPro 2c7e09bb: setup-progress.ts:192-218.
# Same mistake as AUDIT 40 HA-1251: Full has no Get Started page, but the Setup Guide runs there (gateway/route-map.ts:191-207, setup-progress.ts:222-231).
# Prompt 647: order, PathfinderPro src/lib/setup-guide/step-ids.ts:45-59 @ f4d7072e; the states rule, dashboard/setup/setup-steps.ts:72.
# Prompt 650: no lender on, PathfinderPro src/lib/gateway/setup-progress.ts rateAssumptionsStep (reason no-lender-on);
# the practice-quote step on every Full plan, setup-progress.ts:226-231, :691-692, setup-guide/pfp-steps.ts:197-204 @ f4d7072e.
title: What your Get started steps check
type: explainer
topic: account-settings
plans: [all]
routes: [/dashboard/setup]
audience: everyone
lastChecked: "2027-01-01"
checkedAt: "f4d7072e"
quickAnswer: >-
  Each step on Get started checks off by itself when it's done. You never check it off yourself. Save your
  sample borrower before you turn on a lender. A step that couldn't be checked this time hasn't failed: open the page again in a minute.
shots:
  - id: pfp.get-started.rates
  - id: pfp.get-started.cyr
related:
  - get-started-with-signature
  - get-started-with-rates
  - get-started-with-check-your-rate
  - get-started-with-check-your-rate-team
shortLink: setup-steps
---

## How a step checks off

{{app}} looks at what you have saved. When a step is done, its circle checks off. Nothing can be checked off by hand. Click a step's name to go to the spot where you save it.

::figure{image="pfp.get-started.rates" caption="Get started on the Rates plan, with eight steps."}

## What each step checks

- **Add your Licensing Info and Logo:** your personal NMLS number, your company NMLS number and your logo are saved.
- **Help clients see your best rates:** your sample borrower is saved. That is a loan amount, down payment, credit score, occupancy, purpose, property type and rate lock.
- **Turn on your lenders:** at least one lender is turned on.
- **Set how you're paid:** your pay is saved for a lender you turned on.
- **Set assumptions for any rate:** every loan type your lenders have rates for has assumptions. They can be its own, or your default where it fits. Until a lender is turned on, this step stays open, unless you've already saved assumptions for a loan type.
- **Confirm your licensed states:** at least one state is saved under **Licensed states**.
- **Enter your closing costs:** your closing costs are saved, by you or for your whole company. You can skip this one, and your page can still go live. See [[add-your-closing-costs]].
- **Put your rates on your website:** you have a saved Rate Widget with at least one loan in it. The step's line says "your widget is first seen on your website".
- **Add rates to your email signature:** your signature is saved.
- **Set up Check Your Rate:** your page is turned on and saved.
- **Send yourself a test quote:** one quote from your page has come in.
- **Invite your loan officers:** one of your loan officers has a sign-in on your account.

## Which steps your plan has

- **Signature:** 6 steps. Not "Set assumptions for any rate", "Enter your closing costs", the website step or the Check Your Rate steps.
- **Rates:** 8 steps. Not "Enter your closing costs" or the Check Your Rate steps.
- **Check Your Rate:** 9 steps. Not the website step or the signature step.
- **Check Your Rate Team:** the same 9. The account owner also gets **Invite your loan officers**, so 10.
- **A loan officer on Check Your Rate Team:** the 9. Their lender and pay steps check the company's lenders, so they check off once the owner's lenders are on with pay saved. A loan officer can't add a lender. If those steps stay open, ask your account owner.
- On Signature or Rates with Check Your Rate added, **Enter your closing costs**, **Set up Check Your Rate** and **Send yourself a test quote** join the list. That makes 9 steps on Signature and 11 on Rates.
- **Full PathfinderPro:** there's no Get started page. The Setup Guide lists your steps until they're done or you
  close it. It has a step the list above doesn't: **Run a practice quote**. To open it again, click your name, photo or initials and choose **Setup guide**.

::figure{image="pfp.get-started.cyr" caption="Get started on the Check Your Rate plan."}

## When a step can't be checked

- **A step says it couldn't check.** We couldn't read that step this time. It doesn't count as done, and it doesn't mean the step failed. Open the page again in a minute.
- **"Still being set up":** your account is still being made. Try again in a minute.
- **"Didn't finish setting up. Open it to try again or contact us":** open that step and click **Try again**. If you still see it, contact us.
- **"Add your personal NMLS in Identity first — your page can't go live without it":** your Check Your Rate page can't go live yet. Save your personal NMLS under **Add your Licensing Info and Logo** first.

:::callout{kind="good-to-know"}
- The Setup Guide on the right walks the same steps. On Get started, click **Show the list here** to make it small.
- A step stays checked as long as its details stay saved. One can open again by itself: **Set assumptions for any rate**, when a lender starts sending a new loan type that your default doesn't fit.
:::
