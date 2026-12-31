---
# FACTS-PFP-HELP-261209 §4.4 T-1 (§2B). Checked at PathfinderPro origin/main 1fc4004b (screen copy unchanged since
# 3648dc36): MRS/LenderChips.tsx:228-229, lender-activation-gate.ts:72-129, TeamLendersCard.tsx:300-480,
# officer-lender-layer.ts:61. HA-421 (R-54): a lender with no pay saved has its pay form already open below its name,
# and the name is not a button then (LenderChips.tsx:224, :245, :283-292); the save button reads "Save and turn on" for
# an off lender, "Save compensation" for one already on (CompStructureEditor.tsx:83, :417-420). R-44: on Check Your Rate Team only the owner sees Your lenders and Add a lender; a member
# sees "Your company's lenders" (section:lenders renders for both).
# Second read (328 amended), PathfinderPro 2c7e09bb: LenderChips.tsx:225-235, :249-250, :294 (lines, and a click closes an open form);
# an officer on an Unlocked team needs only pay (api/lenders/team/[catalogLenderId]/route.ts:106-119).
title: My lender won't turn on
type: troubleshooting
topic: rates
plans: [all]
routes: [/dashboard/rates]
audience: everyone
lastChecked: "2026-12-22"
checkedAt: "2c7e09bb"
quickAnswer: >-
  On your own plan, or as a team's owner, a lender turns on only when two things are saved: your pay for that lender
  and a complete sample borrower. The line under the lender's name tells you which one is missing. Fix that, then click
  **Save and turn on**.
path: [Your name, My Rates, Your lenders]
shots:
  - id: pfp.my-rates.lenders
  - id: pfp.my-rates.sample-borrower
  - id: pfp.my-rates.team-lenders
  - id: pfp.my-rates.lender-not-on
  - id: pfp.my-rates.team-lenders-member
related:
  - turn-on-your-lenders-and-set-how-youre-paid
  - set-the-sample-borrower-behind-your-rates
  - how-the-rates-your-clients-see-are-made
  - choose-locked-or-unlocked-lenders-for-your-team
  - ask-us-to-add-a-lender
shortLink: fix-lender-on
---

## What you see

Under **Your lenders**, a lender stays off. The line under its name says one of these, or only **Off** when nothing is missing:

- **Set your comp to turn it on**, or **Off · set your pay to turn it on**
- **Fill in the borrower below to turn this lender on**

## Likely causes

1. Your pay for this lender isn't saved. There is no default pay.
2. Your sample borrower isn't complete. Loan amount, down payment and credit score are needed.
3. On {{plan:check-your-rate-team}}, you aren't the owner, so you don't see **Your lenders** at all.

## Fix it

These steps are for {{plan:signature}}, {{plan:rates}} and Check Your Rate, and for the account owner on {{plan:check-your-rate-team}}. A Team loan officer doesn't see **Your lenders**: skip to the next section.

:::step{title="Read the line under the lender" shot="pfp.my-rates.lenders" goTo="/dashboard/rates" guide="section:lenders"}
Click your name, photo or initials in the top right corner and choose **My Rates**. Under **Your lenders**, read the line under the lender's name.
:::

:::step{title="Save your pay" shot="pfp.my-rates.lender-not-on" goTo="/dashboard/rates" guide="section:lenders"}
If it asks for your comp or pay, the pay form is already open below the lender's name. Choose lender-paid or borrower-paid, fill in your pay, then click **Save and turn on**. If the lender is already on, the button says **Save compensation**. See [[turn-on-your-lenders-and-set-how-youre-paid]].
:::

:::step{title="Finish your sample borrower" shot="pfp.my-rates.sample-borrower" goTo="/dashboard/rates" guide="section:sample-borrower"}
If it asks for the borrower, scroll to **Set Your Default Assumptions**. Fill in each box named after **Still needed**, then click **Save borrower**. See [[set-the-sample-borrower-behind-your-rates]].
:::

:::step{title="Turn it on" shot="pfp.my-rates.lenders" goTo="/dashboard/rates" guide="section:lenders"}
Back under **Your lenders**, click **Save and turn on** in the lender's pay form. If the form is closed, click the lender's name to open it.
:::

## On Check Your Rate Team, as a loan officer

:::step{title="Find your company's lenders" shot="pfp.my-rates.team-lenders" goTo="/dashboard/rates" guide="section:lenders"}
On **My Rates**, find **Your company's lenders**. The line at the top says whether you can change them.
:::

:::step{title="If your company has locked them" shot="pfp.my-rates.team-lenders" goTo="/dashboard/rates" guide="section:lenders"}
If it says your company owner has locked lenders and pricing, you use the company's settings. Ask your owner to turn the lender on, or to unlock lenders. See [[choose-locked-or-unlocked-lenders-for-your-team]].
:::

:::step{title="If you can change your own" shot="pfp.my-rates.team-lenders-member" goTo="/dashboard/rates" guide="section:lenders"}
Click **Use again**, or **Use this lender** for one your company doesn't use. If your company has no pay set for it, fill in your own pay, then click **Save pay and use this lender**.
:::

## More about this

:::callout{kind="good-to-know"}
- Debt-to-income (DTI) isn't needed to turn a lender on.
- Turning on more lenders gives your rates more chances to compete. It doesn't promise a lower rate.
- On a team, a loan officer's own changes affect only that officer's quotes. The owner's changes are for the whole company.
- Is your lender missing from the list? See [[ask-us-to-add-a-lender]].
:::

:::callout{kind="troubleshooting"}
### It says my Default Assumptions are incomplete.
The message names the missing boxes. Fill them in under **Set Your Default Assumptions** and click **Save borrower**.

### It says this lender's compensation is not set up.
Save your pay for that lender first, then turn it on.

### On a team, it says "Couldn't save your change. Please try again."
Click the button again. If it still fails, contact us.
:::
