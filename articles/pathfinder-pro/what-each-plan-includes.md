---
# FACTS-PFP-HELP-261209 E-1 (§1.2, §1.3). Checked at PathfinderPro origin/main 1fc4004b.
# No plan price is written: PathfinderPro reads every price from the live catalog and types none (checkout/pricing-rules.ts:3-5),
# and R-43 lists only the add-on amounts stated here ($29 texting setup, $39 extra officer, $5 extra signature).
# Full offers (PathfinderPro #1289, these lines checked at 7f27f118): while FULL_PFP_AVAILABLE is false
# (gateway/full-pfp-availability.ts:26), Starter, Pro and Team say the sentence at :40 with the link at :43
# (FullComesWithRallyroo.tsx:44, :53): the Full card (upgrade/UpgradeSalesPage.tsx:475), the plan switch rows
# (gateway/PlanSwitchPanel.tsx:744) and the pricing and checkout cards (pricing/PricingClient.tsx:472). No button.
# Menus per plan: gateway/route-map.ts:593-626 (buildAccountMenu). Source table: pastebacks/evidence/a2-93/source-tables.md.
# Team member (R-47): non-owners see "Only your account's owner or an admin can change your plan." (gateway/billing-owner-lines.ts:19,
# used by upgrade/UpgradeSalesPage.tsx).
# Second read (328 amended), PathfinderPro 2c7e09bb: route-map.ts:574-582 (four Full tools in the menu); UpgradeSalesPage.tsx:600, :668-675.
title: What each plan includes
type: explainer
topic: plan-billing
plans: [all]
routes: [/dashboard/upgrade]
audience: everyone
lastChecked: "2026-12-22"
checkedAt: "2c7e09bb"
quickAnswer: >-
  Four plans are available: Signature, Rates, Check Your Rate and Check Your Rate Team. Each plan opens its own screens.
  A screen in the menu that isn't on your plan has a lock. Starter, Pro and Team say
  "Full PathfinderPro comes with every Rallyroo plan". You see each
  price before you buy.
shots:
  - id: pfp.account-menu.cyr
  - id: pfp.account-menu.locked
  - id: pfp.upgrade.signature
  - id: pfp.upgrade.change-your-plan
related:
  - get-started-with-signature
  - get-started-with-rates
  - get-started-with-check-your-rate
  - get-started-with-check-your-rate-team
  - the-check-your-rate-trial-dates-reminder-and-charges
  - what-happens-when-your-plan-ends
shortLink: plans
---

## Signature

Your name, your NMLS and today's rates in every email you send.

- **Opens:** Home, Get Started, My Rates, Email Signature, Pipeline, and Settings & Billing.
- **Locked:** Rate Widget. It comes with the {{plan:rates}} plan.
- **You can add:** Check Your Rate, with a free trial the first time you add it. The trial is usually 14 days, and the screen shows the day it ends. You can also add an {{term:Extra signature|extra signature}} for a loan officer who doesn't sign in. Each one is $5 a month.

## Rates

Everything on Signature, plus your rates on your own website.

- **Opens:** Home, Get Started, My Rates, Rate Widget, Email Signature, Pipeline, and Settings & Billing.
- **Rate Widget:** your live rates, in your colors, on your website. You also get a rates page you can share, even with no website.
- **Your email signature is included,** so you don't need Signature as well.
- **You can add:** Check Your Rate and extra signatures, as on Signature.

## Check Your Rate

Your own web page where borrowers price their own loan, any hour, and become your lead. It is for one loan officer, and you don't need Signature or Rates to use it.

- **Opens:** Home, Get Started, Check Your Rate, Pipeline (Quotes), My Rates, and Settings & Billing.
- **Included:** {{term:Rate Watch}} emails for your borrowers.
- **{{term:Rate Check by Text}}:** real estate agents text you for a rate. Turning it on has a $29 texting setup fee, one time.
- **Locked:** Rate Widget and Email Signature. Both come with the {{plan:rates}} plan.

::figure{image="pfp.account-menu.cyr" caption="The menu on the Check Your Rate plan. Rate Widget and Email Signature show a lock."}

## Check Your Rate Team

Check Your Rate for a team of loan officers.

- The plan includes five loan officers. Each one more is $39 a month. For a large team, contact us.
- Each loan officer has their own login and their own Check Your Rate page.
- Rate Check by Text has a $29 texting setup fee, one time, for each loan officer's number.
- The account owner also invites the team under **People**, sets the **Company look** for every page, and chooses whether the team's lenders are locked. See [[whose-rates-show-on-a-team]].
- **Opens and locked:** the same screens as Check Your Rate.

## On every plan

- Under **In Full PathfinderPro**, the menu lists Pre-Approval Letter, Events, Loan Programs and Exports, each with a lock.
- Refi Radar shows a lock and says "Coming soon".
- {{term:Full PathfinderPro}}, which is the Starter, Pro and Team plans, isn't sold here. Those plans say **Full PathfinderPro comes with every Rallyroo plan**, with a **See Rallyroo plans** link and no button.

::figure{image="pfp.account-menu.locked" caption="Your menu. A screen in it that isn't on your plan has a lock."}

## See the prices

:::step{title="Open the plans page" shot="pfp.upgrade.signature"}
<!-- No goTo: the Compare plans link (rates/my-rates-simple/FullOnlyNote.tsx:13-17) and the plans page (/dashboard/upgrade) carry no data-guide key @ 1fc4004b. -->
Open **My Rates** from the menu. At the bottom, click **Compare plans**. Your current plan is at the top. Below it are the plans and add-ons you can add. Most show a price. For a plan under **Change your plan**, click **Switch to** to see the price before anything changes.

::figure{image="pfp.upgrade.change-your-plan"}
:::

:::callout{kind="good-to-know"}
- Click an item with a lock to open a page about it, or the plans page.
- Only your account's owner or an admin can change your plan. Anyone else sees a line that says so, in place of the buttons. On Check Your Rate Team, a loan officer asks the account owner.
- Checkout shows the price for paying monthly and for paying yearly.
:::

:::callout{kind="troubleshooting"}
### I can't find Email Signature on Check Your Rate.
Email Signature isn't part of the Check Your Rate plans. It comes with the {{plan:rates}} plan, or the {{plan:signature}} plan.
:::
