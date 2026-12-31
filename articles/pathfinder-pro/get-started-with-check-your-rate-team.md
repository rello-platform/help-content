---
# FACTS-PFP-HELP-261209 ★4 (§1.3, §1.4, §2B team card). Labels checked at PathfinderPro origin/main 3648dc36.
# goTo keys: R-41; where each one renders is in the a3-82 evidence tables ("goTo keys").
# Checked again at c83804f2 (prompt 328): owner ten steps, loan officer nine (setup-progress.ts:213-221).
# Second read (328 amended), PathfinderPro 2c7e09bb: Set up Check Your Rate waits for Page on and the test quote for a quote
# (setup-progress.ts:673-679).
# A locked officer still has the sample borrower card (MyRatesSimple.tsx:137-145).
title: Get started with Check Your Rate Team
type: getting-started
topic: check-your-rate
plans: [check-your-rate-team]
routes: [/dashboard/setup, /dashboard/settings?tab=billing, /dashboard/rates, /dashboard/check-your-rate]
audience: everyone
lastChecked: "2026-12-22"
checkedAt: "2c7e09bb"
quickAnswer: >-
  Check Your Rate Team gives each of your loan officers their own Check Your Rate page, with your company's look and
  lenders. The owner has ten steps on **Get started**. Each loan officer has nine. Every step checks off by itself
  once it's done.
path: [Your name, Settings & Billing, People, Team login]
shots:
  - id: pfp.get-started.cyr-team-owner
  - id: pfp.settings.people
  - id: pfp.my-rates.team-choice
video:
  src: get-started-with-check-your-rate-team.mp4
  captions: get-started-with-check-your-rate-team.vtt
  poster: get-started-with-check-your-rate-team.webp
  phone:
    src: get-started-with-check-your-rate-team-phone.mp4
    poster: get-started-with-check-your-rate-team-phone.webp
    madeFrom: "4db8804e"
  chapters:
    - { id: open-get-started, title: "Open Get started", startSeconds: 0 }
    - { id: open-people, title: "Open People", startSeconds: 16 }
    - { id: add-a-loan-officer, title: "Add a loan officer", startSeconds: 27 }
    - { id: choose-who-sets-lenders-and-pay, title: "Choose who sets lenders and pay", startSeconds: 44 }
related:
  - get-started-with-check-your-rate
  - put-your-check-your-rate-page-live-and-share-it
  - turn-on-your-lenders-and-set-how-youre-paid
  - find-the-borrowers-who-priced-a-loan-on-your-page
  - add-your-closing-costs
shortLink: start-cyr-team
---

:::callout{kind="before-you-start"}
- Have each loan officer's first name, last name and email.
- Decide if your loan officers may change their own lenders and pay, or must use the company's.
:::

## Steps

:::step{title="Open Get started" shot="pfp.get-started.cyr-team-owner"}
<!-- No goTo: PathfinderPro marks no data-guide on the Get started page itself; nav:setup exists only while the account menu is open (UserMenu.tsx:287 @ 3648dc36), so on arrival there is nothing to outline. -->
Click your name, photo or initials in the top right corner. In the menu, choose **Get Started**. As the owner, you see ten steps. The first nine are the same as [[get-started-with-check-your-rate]]. Do those first.
:::

:::step{title="Open People" shot="pfp.settings.people" goTo="/dashboard/settings?tab=billing" guide="section:team"}
Open **Invite your loan officers**. Or choose **Settings & Billing** from the menu. Find **People**.
:::

:::step{title="Add a loan officer" shot="pfp.settings.people" goTo="/dashboard/settings?tab=billing" guide="section:team"}
Click **Team login**. Type their **First name**, **Last name** and **Email**. Click **Add**. Do this for each loan officer.
:::

:::step{title="Choose who sets lenders and pay" shot="pfp.my-rates.team-choice" goTo="/dashboard/rates" guide="section:lenders"}
Open **My Rates**. Under **Lenders and pricing for your team**, choose **Locked** or **Unlocked**.
:::

## For your loan officers

Each loan officer signs in and sees their own **Get started** list of nine steps. On **My Rates** they don't see **Add a lender** or **Your lenders**. They see **Your company's lenders**. If you chose **Locked**, there is nothing for them to change in that list. They still set their own sample borrower on the same page. If you chose **Unlocked**, they can pick their own lenders and pay. Send them [[turn-on-your-lenders-and-set-how-youre-paid]], the steps for loan officers.

## More about this

:::callout{kind="good-to-know"}
- **Locked** means every loan officer uses the company's lenders and pricing. Only you can change them.
- **Unlocked** means each loan officer starts with the company's lenders and pricing. They can change their own, and their changes affect only them.
- A new team starts out **Locked**.
- A loan officer's lenders and pay may already be filled in for them from the company's.
- The plan includes five loan officers. Each one more is $39 a month. For a large team, contact us.
:::

:::callout{kind="tip"}
- Set a company look for every officer's page under **Company look** in **Settings & Billing**. Each officer's page starts from it.
:::

:::callout{kind="troubleshooting"}
### I don't see People or the Add button.
Only the account owner can add people. Ask your account owner to add them.

### Adding a person asks me to agree to terms.
That loan officer adds a charge to your plan. Read the terms, check the box and click **Confirm**. Nothing is added until you do.
:::
