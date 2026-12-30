---
# FACTS-PFP-HELP-261209 §4.4 T-10 (§2C Go Live, "Use your own domain"). Checked at PathfinderPro origin/main 1fc4004b:
# check-your-rate/domain-view.ts:22 (target), :75-100 (statuses), custom-domain.ts:60-72 (refusal lines),
# api/check-your-rate/domain/route.ts:60-120 (taken / already uses / removing lines), trigger/cyr-domain-timers.ts:1-12
# (re-checks at 2 min, 10 min, 1 h, 6 h, then daily for 7 days), CustomDomainPanel.tsx:219, :274-283. Two statuses name
# the DNS provider's company and are described, not quoted; one refusal uses a banned word and is described.
# HA-423 (R-54): DNS and CNAME are explained in plain words here and in the glossary, in wave 2b's words (PR #10 @
# 5bb79b07, glossary/pathfinder-pro.yaml:103-109 and connect-your-own-domain-to-check-your-rate.md:35), so there is one
# definition.
# Second read (328 amended), PathfinderPro 2c7e09bb: no screen removes another officer's domain
# (CustomDomainPanel.tsx:106, :184; api/check-your-rate/domain/_shared.ts:55-60).
title: My custom domain won't connect
type: troubleshooting
topic: check-your-rate
plans: [check-your-rate, check-your-rate-team]
routes: [/dashboard/check-your-rate, /dashboard/check-your-rate?tab=live]
audience: owner
lastChecked: "2026-12-22"
checkedAt: "2c7e09bb"
quickAnswer: >-
  Use a subdomain like rates.yourcompany.com, add the CNAME record exactly as Go Live shows it, and allow up to a few
  hours. **Securing your domain** means it's nearly done. **Not pointing at us any more** means the record changed.
path: [Your name, Check Your Rate, Go Live, Use your own domain]
shots:
  - id: pfp.cyr.domain-status
related:
  - put-your-check-your-rate-page-live-and-share-it
  - my-page-says-live-but-borrowers-see-its-off
  - connect-your-own-domain-to-check-your-rate
shortLink: cyr-domain-help
---

## What you see

Under **Use your own domain** on **Go Live**, your domain doesn't reach **Live**, or Go Live won't take the domain you typed.

## Likely causes, in order

1. It hasn't been long enough. It can take a few minutes to a few hours.
2. The CNAME record's **Name** or **Target** isn't exactly what Go Live shows.
3. You typed a bare domain like yourcompany.com, or added https:// or a slash.
4. The record was changed or deleted after it worked.
5. The domain is already used by another page or another account.

## Fix it

:::step{title="Read the status" shot="pfp.cyr.domain-status" goTo="/dashboard/check-your-rate" guide="section:check-your-rate"}
Open your main page, click the **Go Live** step and read the status under **Use your own domain**. For the whole setup, see [[connect-your-own-domain-to-check-your-rate]].
:::

:::step{title="Check the record"}
Sign in where your domain's {{term:DNS}} is managed. DNS is your domain's settings: they tell the internet where your domain points. They are often kept by the company you bought the domain from. A {{term:CNAME}} record is the one record that points your domain at your page. Check that it is Type **CNAME**, with the **Name** Go Live shows and Target **domains.pathfinder-pro.app**. Fix any typo and save.
:::

:::step{title="Check now" shot="pfp.cyr.domain-status" goTo="/dashboard/check-your-rate" guide="section:check-your-rate"}
Back on **Go Live**, click **Check now**. We also check for you, often at first and then daily for 7 days.
:::

## What each status means

:::callout{kind="good-to-know"}
- **Waiting for your DNS record**: we haven't seen your CNAME record yet.
- **Securing your domain**: your record works. The secure connection is being set up. It's nearly done.
- **Live**: your page answers on your domain.
- **Not pointing at us any more**: the record changed. Check it, then click **Check now**.
- If it says the domain was removed, click **Add it again**.
- If it says the domain was blocked, contact us.
:::

:::callout{kind="troubleshooting"}
### It says to use a subdomain.
A bare domain like yourcompany.com isn't supported. Use rates.yourcompany.com or similar.

### It won't take what I typed.
Type the domain alone, like rates.yourcompany.com, with no https:// and no slashes.

### It says the domain is already used.
Use a different subdomain. If another loan officer in your company or another account has it and you need that one, contact us.

### I can't type a domain.
Only your company's owner account can add one.
:::
