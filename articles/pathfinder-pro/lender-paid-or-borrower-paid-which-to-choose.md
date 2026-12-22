---
# FACTS-PFP-HELP-261209 E-2 (§2B pay editor, "How a rate a client sees is made" points 4-6). Checked at PathfinderPro
# origin/main 1fc4004b. Editor words: rates/CompStructureEditor.tsx:216-217, 247-250, 281-284, 297-312, 331-384.
# No default pay: rate-sheets/serve-comp.ts:9-15. Winner by lowest 5-year cost: wave 1 ★10 source (cross-lender-best.ts,
# total-cost-ranking.ts, unchanged 3648dc36 → 1fc4004b). FACTS asks for one numeric example: left out, because the code
# holds no worked example and an invented rate or fee would be a number neither the code nor R-43 holds.
# Team member branch (R-44 / HA-260): rates/my-rates-simple/MyRatesSimple.tsx:56-59 (owner-only cards), TeamLendersCard.tsx
# :315 (editable only when Unlocked), :441-444 "Set my own pay", :507-583 OwnPayForm ("How you're paid", "Save my pay").
# HA-560 (R-58): one source of truth for the member pay path. This article keeps no member steps of its own; it links to wave 1
# ★5's "Steps as a loan officer on a Check Your Rate Team" (turn-on-your-lenders-and-set-how-youre-paid.md on main), which
# starts from Use this lender (needsOwnPay TeamLendersCard.tsx:362, :422-426, :470). Unlocked members change only their own
# quotes (:315 editable). Your lenders is owner-only (MyRatesSimple.tsx:56-59, 127-134), so members are never sent there.
# Second read (328 amended), PathfinderPro 2c7e09bb: a line is served with no markup and no fee (effective-rates.ts:2150-2191);
# no plan opens all three places by itself (route-map.ts:237, :245).
title: "Lender-paid or borrower-paid: which to choose"
type: explainer
topic: rates
plans: [all]
routes: [/dashboard/rates]
audience: everyone
lastChecked: "2026-12-22"
checkedAt: "2c7e09bb"
quickAnswer: >-
  Lender-paid: the lender pays you through a markup, which can raise the rate shown. Borrower-paid: the borrower
  pays your fee at closing. The points your clients see don't include that fee. You choose for each lender. There is
  no default, so a lender can't turn on until you save its pay.
shots:
  - id: pfp.my-rates.lenders
  - id: pfp.my-rates.pay-editor-changed
  - id: pfp.my-rates.team-lenders
related:
  - turn-on-your-lenders-and-set-how-youre-paid
  - how-the-rates-your-clients-see-are-made
  - what-late-lender-posted-a-reprice-market-average-and-contact-for-pricing-mean
  - whose-rates-show-on-a-team
shortLink: lpc-or-bpc
---

## Lender-paid (LPC)

The screen says: "Your YSP comes from the lender via a markup % that walks the rate curve." In plain words: YSP is the pay the lender gives you. {{app}} adds your markup to the lender's prices. Then it picks the rate whose price is closest to zero points.

- You type a **Markup %**.
- The rate shown can go up. With a small markup, it may stay the same.
- A cost or a credit can be left over. It shows as points.
- A markup of 0 is allowed. It counts as pay you chose.

## Borrower-paid (BPC)

The screen says: "Borrower pays your fee at closing; the rate stays at wholesale par."

- You type a **Fee charged**: a percent of the loan, or a dollar amount.
- **My Rates** adds your fee to the {{term:points}}. Your signature, your website widget and your Check Your Rate page don't, so tell borrowers your fee yourself.
- A borrower-paid lender with no fee typed in has no pay saved. It can't turn on.

## How your choice changes which lender wins

Every lender you turn on competes on the loan types it prices. The winner has the lowest total cost over 5 years, with your pay in it. A home equity line is different: your pay here doesn't change its rate.

- Lender-paid pay can raise the rate, change the points, or both.
- Borrower-paid pay is a fee the borrower pays at closing. It counts in the 5-year cost, but the points your clients see leave it out.

So the same pay can make a different lender win, depending on how you're paid by each one.

## Which to choose

{{app}} doesn't choose for you. Choose the way you're paid by that lender today, so the rates you show match the loans you close. You can be lender-paid for some lenders and borrower-paid for others.

::figure{image="pfp.my-rates.lenders" caption="Your lenders on My Rates. Each lender has its own pay."}

## Change how you're paid for a lender

These steps are for Signature, Rates, Check Your Rate, and the owner on Check Your Rate Team. A loan officer on a team, see the next part.

:::step{title="Open the lender's pay" shot="pfp.my-rates.lenders" goTo="/dashboard/rates" guide="section:comp"}
Open **My Rates** from the menu. Under **Your lenders**, press the lender's name. Its pay settings open.
:::

:::step{title="Choose and save" shot="pfp.my-rates.pay-editor-changed" goTo="/dashboard/rates" guide="section:comp"}
Choose **Lender-paid (LPC)** or **Borrower-paid (BPC)**, and type your amount. Press **Save compensation**. If the lender is off, the button reads **Save and turn on**.
:::

## On a team: set your own pay (loan officers)

On Check Your Rate Team, loan officers see **Your company's lenders** on **My Rates**. If your owner chose **Locked**, you use the company's pay and can't change it. If your owner chose **Unlocked**, you can pick lender-paid or borrower-paid and your own amount for each lender, and it changes only your own quotes. See [[whose-rates-show-on-a-team]].

::figure{image="pfp.my-rates.team-lenders"}

The steps are in [[turn-on-your-lenders-and-set-how-youre-paid]], under **Steps as a loan officer on a Check Your Rate Team**.

:::callout{kind="good-to-know"}
- There is no default pay. A lender can't turn on until you save its pay.
- On your own plan, or as a team's owner, changing your pay can change your rates wherever your plan shows them: your signature, your website or your Check Your Rate page.
- A loan officer's own pay on a team changes only that loan officer's quotes.
:::

:::callout{kind="troubleshooting"}
### A loan says "Set comp for" a lender.
That lender has no pay saved, so it can't price the loan. On your own plan, or as a team's owner, open it under **Your lenders** and save its pay. A loan officer on a team: if your team is unlocked, set your own pay with the loan officer steps linked above. If it's locked, ask your account owner.
:::
