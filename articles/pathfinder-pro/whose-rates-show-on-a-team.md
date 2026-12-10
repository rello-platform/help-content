---
# FACTS-PFP-HELP-261209 E-10 (§2A "Where the rate line comes from", §2B team card). Checked at PathfinderPro origin/main
# 1fc4004b. Signatures: signature/public-signature-read.ts:20-26 (every record shows the account's shared-source owner's
# rates; unset = blank rate line), gateway/shared-rate-source.ts:38-48 (the source is the one account owner),
# gateway/upgrade-sales/copy.ts:242 ("Every signature shows your account's rates"). Team: lender-catalog/
# officer-lender-layer.ts:1-23 (rules), :48-62 (words); rates/my-rates-simple/TeamLendersCard.tsx:60-62, 151-306, 406-470,
# 662-663. The rate source has no screen to change it @ 1fc4004b (setSharedRateSourceByOwner has no caller), so the
# article names none.
# HA-446 (R-55): the source is chosen at first setup as the one active loan officer who owns the account, and kept after
# (gateway/shared-rate-source.ts:38-55, 59-71 @ 1fc4004b), so the article says "normally your account owner".
title: Whose rates show on a team
type: explainer
topic: rates
plans: [check-your-rate-team, signature, rates]
routes: [/dashboard/rates, /dashboard/email-signature]
audience: everyone
lastChecked: "2026-12-10"
checkedAt: "1fc4004b"
quickAnswer: >-
  Every email signature on an account shows the same rates: the account's rate source, normally your account owner. On
  Check Your Rate Team, the owner
  chooses Locked or Unlocked. Locked: every loan officer quotes with the company's lenders and pricing. Unlocked: each
  officer starts there and can change their own, and their changes affect only their quotes.
shots:
  - id: pfp.email-signature.page
    standIn: true
  - id: pfp.my-rates.team-choice
    standIn: true
  - id: pfp.my-rates.team-lenders-member
    standIn: true
related:
  - turn-on-your-lenders-and-set-how-youre-paid
  - get-started-with-check-your-rate-team
  - how-the-rates-your-clients-see-are-made
  - what-each-plan-includes
shortLink: team-rates
---

## Email signatures on Signature and Rates

Every signature on your account shows the same rates: those of your account's {{term:Rate source|rate source}}. That is normally your account owner.

- This includes the signatures you make for loan officers who don't sign in.
- It includes loan officers with their own login, too. They edit their own signature, but the rate line shows the account's rates.
- The rates come from the rate source's lenders, pay and sample borrower on **My Rates**.

::figure{image="pfp.email-signature.page" caption="Email Signature. Every signature on the account shows the account's rates."}

## Check Your Rate Team: Locked or Unlocked

On Check Your Rate Team, the account owner decides whose lenders and pricing each loan officer quotes with. The choice is on **My Rates**, under **Lenders and pricing for your team**.

- **Locked:** "Every loan officer uses the company's lenders and pricing. Only you can change them."
- **Unlocked:** "Each loan officer starts with the company's lenders and pricing and can change their own. Their changes affect only them."

A new team starts **Locked**. In both, only the owner changes the company's lenders and pay.

::figure{image="pfp.my-rates.team-choice" caption="Lenders and pricing for your team, with Locked and Unlocked."}

## What a loan officer on the team sees

Loan officers see **Your company's lenders** on **My Rates**.

- **When Locked:** "Your company owner has locked lenders and pricing, so you use the company's settings."
- **When Unlocked:** they can press **Use this lender**, **Stop using**, **Set my own pay** and **My adjustments**. "These are your own adjustments. They change only your quotes." **Use company settings** puts a lender back to the company's.

If the owner locks again, each officer's own changes are kept but not used. Unlocking brings them back.

::figure{image="pfp.my-rates.team-lenders-member" caption="Your company's lenders, as a loan officer on the team sees them."}

## Choose Locked or Unlocked (owner)

:::step{title="Open My Rates" shot="pfp.my-rates.team-choice" goTo="/dashboard/rates" guide="section:lenders"}
Open **My Rates** from the menu. Find **Lenders and pricing for your team**.
:::

:::step{title="Pick Locked or Unlocked" shot="pfp.my-rates.team-choice" goTo="/dashboard/rates" guide="section:lenders"}
Choose **Locked** or **Unlocked**. It saves right away. You see "Lenders and pricing are now locked for your team." or "Lenders and pricing are now unlocked: each loan officer can set their own."
:::

:::callout{kind="troubleshooting"}
### The rate line is blank on every signature on our account.
If your rates show on **My Rates** and your plan is active, your account's rate source may not be set. Contact us.
:::
