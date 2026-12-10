---
# FACTS-PFP-HELP-261209 E-2 (§2B pay editor, "How a rate a client sees is made" points 4-6). Checked at PathfinderPro
# origin/main 1fc4004b. Editor words: rates/CompStructureEditor.tsx:216-217, 247-250, 281-284, 297-312, 331-384.
# No default pay: rate-sheets/serve-comp.ts:9-15. Winner by lowest 5-year cost: wave 1 ★10 source (cross-lender-best.ts,
# total-cost-ranking.ts, unchanged 3648dc36 → 1fc4004b). FACTS asks for one numeric example: left out, because the code
# holds no worked example and an invented rate or fee would be a number neither the code nor R-43 holds.
# Team member branch (R-44 / HA-260): rates/my-rates-simple/MyRatesSimple.tsx:56-59 (owner-only cards), TeamLendersCard.tsx
# :315 (editable only when Unlocked), :441-444 "Set my own pay", :507-583 OwnPayForm ("How you're paid", "Save my pay").
# HA-440 (R-55): the member step is wave 1 ★5's wording (turn-on-your-lenders-and-set-how-youre-paid.md on main 41a3c93d):
# needsOwnPay TeamLendersCard.tsx:362; "Use this lender" opens the pay form with no Set my own pay :422-426; "Save pay and use
# this lender" :470. Your lenders is owner-only (MyRatesSimple.tsx:56-59, 127-134), so members are never sent there.
title: "Lender-paid or borrower-paid: which to choose"
type: explainer
topic: rates
plans: [all]
routes: [/dashboard/rates]
audience: everyone
lastChecked: "2026-12-10"
checkedAt: "1fc4004b"
quickAnswer: >-
  Lender-paid: the lender pays you, so the rate shown is higher and the borrower pays no fee to you. Borrower-paid: the
  rate stays at the lender's par, and your fee shows as points at closing. You choose for each lender. There is no
  default, so a lender can't turn on until you save its pay.
shots:
  - id: pfp.my-rates.lenders
    standIn: true
  - id: pfp.my-rates.pay-editor
    standIn: true
  - id: pfp.my-rates.team-lenders
    standIn: true
related:
  - turn-on-your-lenders-and-set-how-youre-paid
  - how-the-rates-your-clients-see-are-made
  - what-late-lender-posted-a-reprice-market-average-and-contact-for-pricing-mean
  - whose-rates-show-on-a-team
shortLink: lpc-or-bpc
---

## Lender-paid (LPC)

The screen says: "Your YSP comes from the lender via a markup % that walks the rate curve." In plain words: YSP is the pay the lender gives you. To pay it, {{app}} moves the borrower to a higher rate.

- You type a **Markup %**. {{app}} picks a higher rate, where the lender's credit pays your markup.
- The borrower sees a higher rate. They don't see a fee for your pay.
- A markup of 0 is allowed. It counts as pay you chose.

## Borrower-paid (BPC)

The screen says: "Borrower pays your fee at closing; the rate stays at wholesale par."

- You type a **Fee charged**: a percent of the loan, or a dollar amount.
- The rate stays at the lender's {{term:par}}. Your fee is added as {{term:points}} at closing.
- A borrower-paid lender with no fee typed in has no pay saved. It can't turn on.

## How your choice changes which lender wins

Every lender you turn on competes on every loan type. The winner has the lowest total cost over 5 years, with your pay in it.

- Lender-paid pay shows up in a higher rate.
- Borrower-paid pay shows up as points at closing.

So the same pay can make a different lender win, depending on how you're paid by each one.

## Which to choose

{{app}} doesn't choose for you. Choose the way you're paid by that lender today, so the rates you show match the loans you close. You can be lender-paid for some lenders and borrower-paid for others.

::figure{image="pfp.my-rates.lenders" caption="Your lenders on My Rates. Each lender has its own pay."}

## Change how you're paid for a lender

These steps are for Signature, Rates, Check Your Rate, and the owner on Check Your Rate Team. A loan officer on a team, see the next part.

:::step{title="Open the lender's pay" shot="pfp.my-rates.lenders" goTo="/dashboard/rates" guide="section:comp"}
Open **My Rates** from the menu. Under **Your lenders**, press the lender's name. Its pay settings open.
:::

:::step{title="Choose and save" shot="pfp.my-rates.pay-editor" goTo="/dashboard/rates" guide="section:comp"}
Choose **Lender-paid (LPC)** or **Borrower-paid (BPC)**, and type your amount. Press **Save compensation**. If the lender is off, the button reads **Save and turn on**.
:::

## On a team: set your own pay (loan officers)

On Check Your Rate Team, loan officers see **Your company's lenders** on **My Rates**. If your owner chose **Locked**, you use the company's pay and can't change it. If your owner chose **Unlocked**, you can set your own. See [[whose-rates-show-on-a-team]].

:::step{title="Open My Rates" shot="pfp.my-rates.team-lenders" goTo="/dashboard/rates" guide="section:lenders"}
Open **My Rates** from the menu. Find **Your company's lenders**.
:::

:::step{title="Set your own pay" shot="pfp.my-rates.team-lenders" goTo="/dashboard/rates" guide="section:lenders"}
Did **Use this lender** open a pay form? Then your company has no pay for that lender, and the form is ready to fill in. For any other lender, press **Set my own pay** next to it. Under **How you're paid**, pick **Lender-paid** or **Borrower-paid**, then type your markup or fee. Press **Save pay and use this lender** if the form opened from **Use this lender**. Otherwise press **Save my pay**.
:::

Your pay changes only your own quotes. For all the steps for loan officers, see [[turn-on-your-lenders-and-set-how-youre-paid]].

:::callout{kind="good-to-know"}
- There is no default pay. A lender can't turn on until you save its pay.
- On your own plan, or as a team's owner, changing your pay changes the rates in your signature, on your website and on your Check Your Rate page.
- A loan officer's own pay on a team changes only that loan officer's quotes.
:::

:::callout{kind="troubleshooting"}
### A loan says "Set comp for" a lender.
That lender has no pay saved, so it can't price the loan. On your own plan, or as a team's owner, open it under **Your lenders** and save its pay. A loan officer on a team: if your team is unlocked, set your own pay as above. If it's locked, ask your account owner.
:::
