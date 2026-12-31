---
# Prompt 356. Read at PathfinderPro 6d75a9ae and Home Scout ba00ef20. Section D 1 of a1-328's FRESHNESS-LIST.
# Way in: settings/page.tsx:596-614 (Closing costs row, Open →); settings/closing-costs/page.tsx:36 (the page's own h1).
# Company fees: closing-costs/TenantFeesCard.tsx:392, :425, :450, :476, :502; by state: MarketFeesClient.tsx:143, :323, :351, :363, :413-420.
# Standard fees off after one saved row: lib/fees/assemble-closing-costs.ts:762-763. Blank removes a figure; 0 is a real figure.
# Team: borrowers' estimates read the company's rows (Home Scout lib/fee-sheet/estimate-door.ts sends no agentId).
# The screen says "No state can publish a total until these are entered" with nothing saved; standard fees still give one (APP WORDING).
# Title: "Enter" isn't in HOW_TO_VERBS (src/schema.ts:85), so it starts with "Add".
# AUDIT 40 HA-1253, HA-1255: states listed = licensed or already holding a row (lib/fees/market-fees.ts:258-278); the borrower's list of missing fees is one of four no-total states (check-your-rate src/ui/closing-costs.js:91-125).
title: Add your closing costs
type: how-to
topic: check-your-rate
plans: [check-your-rate, check-your-rate-team]
routes: [/dashboard/settings/closing-costs, /dashboard/settings?tab=closing]
audience: everyone
lastChecked: "2026-12-22"
checkedAt: "6d75a9ae"
quickAnswer: >-
  Open **Settings & Billing** (**Settings** on Full PathfinderPro), choose **Costs & Defaults**, and click **Open →**
  beside **Closing costs**. Save your company fees, then the fees for each state. Until you save a fee, borrowers see
  standard fees. Once you save one, the standard fees stop, so enter them all in one sitting.
path: [Costs & Defaults, Closing costs]
shots:
  - id: pfp.settings.costs-defaults
  - id: pfp.closing-costs.company-fees
  - id: pfp.closing-costs.by-state
video:
  src: add-your-closing-costs.mp4
  captions: add-your-closing-costs.vtt
  poster: add-your-closing-costs.webp
  phone:
    src: add-your-closing-costs-phone.mp4
    poster: add-your-closing-costs-phone.webp
    madeFrom: "33e4e836"
  chapters:
    - { id: open-costs-defaults, title: "Open Costs & Defaults", startSeconds: 0 }
    - { id: fill-in-your-company-fees, title: "Fill in your company fees", startSeconds: 15 }
    - { id: fill-in-the-other-company-fees, title: "Fill in the other company fees", startSeconds: 59 }
    - { id: save-your-company-fees, title: "Save your company fees", startSeconds: 74 }
    - { id: fill-in-each-state, title: "Fill in each state", startSeconds: 83 }
    - { id: save-each-state, title: "Save each state", startSeconds: 110 }
    - { id: check-what-borrowers-see, title: "Check what borrowers see", startSeconds: 122 }
related:
  - what-borrowers-see-on-your-check-your-rate-page
  - get-started-with-check-your-rate
  - save-your-nmls-and-licensed-states
shortLink: closing-costs
---

:::callout{kind="before-you-start"}
- This guide is for accounts with Check Your Rate: as your plan, as {{plan:check-your-rate-team}}, or added to Signature, Rates or {{term:Full PathfinderPro}}.
- Have every fee ready before you save the first one. After your first saved fee, no standard fee fills a gap. In some states you can lose the total even with every fee entered. A cost you can't enter, such as recording, may have no price there yet.
- On {{plan:check-your-rate-team}}, the account owner does this. Borrowers see the owner's fees on every loan officer's page.
- Save your licensed states first. The page lists each state where someone in your company is licensed. You also see states with fees already saved. See [[save-your-nmls-and-licensed-states]].
:::

## Steps

:::step{title="Open Costs & Defaults" shot="pfp.settings.costs-defaults" goTo="/dashboard/settings?tab=closing" guide="tab:closing"}
Click your name, photo or initials in the top right corner and choose **Settings & Billing** (**Settings** on {{term:Full PathfinderPro}}). Choose the **Costs & Defaults** tab. Beside **Closing costs**, click **Open →**.
:::

:::step{title="Fill in your company fees" shot="pfp.closing-costs.company-fees" goTo="/dashboard/settings/closing-costs" guide="section:closing-costs"}
Company fees are the same in every state. Fill in the four marked **(required for a total)**:

- **Origination fee.** Type 0 if the lender pays you and your pay is already in the rate.
- **Underwriting fee.**
- **Credit report.**
- **Verification of Employment.** Type 0 if you don't charge it.

For each fee, choose **$ flat** or **% of loan**. If you charge a fee on some files only, check **Charged on some files only**. Borrowers see that fee in its own list, **Only if they apply to your loan**. It stays out of the total. **Verification of Employment** starts with this checked, so uncheck it if you charge it on every loan.
:::

:::step{title="Fill in the other company fees" shot="pfp.closing-costs.company-fees" goTo="/dashboard/settings/closing-costs" guide="section:closing-costs"}
Fill in **Processing fee**, **Flood certification**, **Tax service fee** and **MERS registration fee** if you charge them separately. Leave one blank if your underwriting fee includes it.
:::

:::step{title="Save your company fees" shot="pfp.closing-costs.company-fees" goTo="/dashboard/settings/closing-costs" guide="section:closing-costs"}
Click **Save** and wait for **Saved**. Your standard fees stop here, so do the next steps now.
:::

:::step{title="Fill in each state" shot="pfp.closing-costs.by-state" goTo="/dashboard/settings/closing-costs" guide="section:closing-costs"}
Under **By state**, fill in each state's fees:

- **Appraisal** and **Settlement fee.** Both are required for a total. In Idaho, the settlement fee is calculated for each quote, so you don't type it.
- **Title endorsements.** Leave it blank if the settlement fee includes it. In Idaho, type 0 if you don't charge it.
- **Closing protection letter.** Leave it blank if the lender's title insurance includes it.
:::

:::step{title="Save each state" shot="pfp.closing-costs.by-state" goTo="/dashboard/settings/closing-costs" guide="section:closing-costs"}
Each state has its own **Save**. Click it before you go to the next state. If a state says **Incomplete**, it names what is missing.
:::

:::step{title="Check what borrowers see"}
Open your Check Your Rate page and price a loan in one of your states. Look at **Estimated closing costs** under the options.
:::

## More about this

:::callout{kind="good-to-know"}
- **Blank and 0 are different.** 0 means you don't charge the fee. Blank takes your figure away.
- **Before you save anything,** borrowers see standard fees. The screen can say no state can show a total until you enter your fees. In some states, standard fees do give a total. In others, a cost has no standard price, so there's no total. Entering your own fees can give one, unless the missing cost is one you can't enter.
- **After you save one fee,** a borrower gets no total until every fee their quote needs has a price. They still see the fees that have one, and the names of those that don't. This is true in every state, even one that isn't on your list.
- You don't enter recording fees, Texas title insurance or Florida documentary stamps.
- Does a fee change by loan type? Click **Differs by product? Add an FHA, VA … amount**. Pick the loan type, type the amount and click **Add**. It saves right away.
- To go back to standard fees, clear every fee you saved, for the company and for every state, and save each one. If you added an amount for a loan type, click **Remove** on it too. One saved fee left behind keeps standard fees off. If every box is blank and standard fees haven't come back, message us.
:::

:::callout{kind="troubleshooting"}
### Borrowers see no total, and a list of missing fees.
A fee is missing. Look for **Incomplete** under your company fees and under that state. If both say **Complete**, a cost you don't enter, such as recording, may have no price in that state yet. If it lasts, message us with the state.

### It says "No states yet."
Nobody in your company has a licensed state saved. See [[save-your-nmls-and-licensed-states]].

### I'm on a team, and borrowers don't see my fees.
Borrowers see the account owner's fees. A figure you save is kept as your own, but it doesn't change what they see. Ask your account owner to enter the fees.
:::
