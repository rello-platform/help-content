---
# FACTS-RELLO-HELP-261222 HI.6 5 (HI.5). Checked at Rello origin/main 9920c58fa: lib/home-insight/today-words.ts:22-80 (the
# card, the chips and the reason lines), components/daily-plan/WhyTheseFiveCard.tsx, PriorityActionCard.tsx:370-400 (the
# name opens the lead, the chip), :530-690 (the action button, the locked Text, Notes, Snooze, Skip),
# lib/home-insight/dashboard-words.ts LEADS_TAB_WORDS (counts, views, columns, statuses, Page activity).
# Prompt 496, read at Rello 490f7e90: the call-request paragraph (lib/home-insight/today-words.ts:76, plan-scope.ts:540-541)
# and where "Preview a page" is (components/dashboard/YourHomeownerPagesCard.tsx:438-487). The rest was not re-read.
# Prompt 547, read at Rello 8aa01933: only the do-not-call line in Good to know (components/leads/detail/LeadDetailPage.tsx:295,
# the Contact tab; tabs/phone-stack.ts:136-158; lib/phones/number-marked.ts). The rest was not re-read.
title: See who's looking and what to do next
type: how-to
topic: daily-work
plans: [home-insight-250, home-insight-1000, home-insight-2500]
roles: [lo-owner]
routes: [/today, /leads?tab=home-insight]
audience: everyone
lastChecked: "2026-12-27"
checkedAt: "8aa01933"
quickAnswer: >-
  Open **Today** to see who to call first and why. Then open **Leads** and the **Home Insight** tab to see who has opened
  their page. **Page activity** lists the newest things homeowners did there in the last 30 days.
path: [Leads, Home Insight, Page activity]
shots:
  - id: rallyroo.today.why-these-five
  - id: rallyroo.today.person
  - id: rallyroo.leads.home-insight-status
  - id: rallyroo.leads.page-activity
video:
  src: see-whos-looking-and-what-to-do-next.mp4
  captions: see-whos-looking-and-what-to-do-next.vtt
  poster: see-whos-looking-and-what-to-do-next.webp
  phone:
    src: see-whos-looking-and-what-to-do-next-phone.mp4
    poster: see-whos-looking-and-what-to-do-next-phone.webp
    madeFrom: "17a39aed"
  chapters:
    - { id: start-with-today, title: "Start with Today", startSeconds: 0 }
    - { id: open-the-person, title: "Open the person", startSeconds: 17 }
    - { id: see-everyones-pages, title: "See everyone's pages", startSeconds: 26 }
    - { id: see-what-they-did, title: "See what they did", startSeconds: 37 }
related:
  - see-what-happens-when-a-homeowner-books-you
  - send-your-homeowners-their-pages
  - what-your-homeowner-sees-and-the-monthly-email
shortLink: whos-looking
---

## Steps

:::step{title="Start with Today" shot="rallyroo.today.why-these-five"}
<!-- No goTo: Today carries no data-guide key (Rello 9920c58fa lib/setup-guide/keys.ts). -->
Open **Today** in the menu. Each row is one person to reach. Some rows have a small tag by the name that says why, like **checking** or **loan updated**. The card **Why these five** counts the reasons.
:::

:::step{title="Open the person" shot="rallyroo.today.person"}
<!-- No goTo: Today carries no data-guide key (Rello 9920c58fa lib/setup-guide/keys.ts). -->
Click their name to open their record. Read the line under the name first. It tells you why they're on the list.
:::

:::step{title="See everyone's pages" shot="rallyroo.leads.home-insight-status" goTo="/leads?tab=home-insight" guide="tab:leads-home-insight"}
Open **Leads** and choose the **Home Insight** tab. **Last opened** shows when each person last looked at their page. **Status** shows where they stand.
:::

:::step{title="See what they did" shot="rallyroo.leads.page-activity" goTo="/leads?tab=home-insight" guide="tab:leads-home-insight"}
Click **Page activity**. It lists the newest 50 things homeowners did in the last 30 days, and when.
:::

## What each reason means, and what to do

Find the tag you see on **Today**. What it means comes first, then what to do.

- **booked**: they have a call with you on your {{app}} calendar in the next 7 days. Get ready for the call.
- **checking**: they opened their page in the last 7 days. Call and ask what they're wondering about.
- **refi target**: their rate is above today's market. Check the numbers, then offer to go over them.
- **equity**: their {{term:equity}} passed a mark. Tell them, and ask if they have plans for the house.
- **loan updated**: they changed their loan details on their page. Call and ask what changed.
- **refinanced elsewhere**: they told us they have a new loan with someone else. Don't pitch. Check in. They're still your client.
- **walk-away**: they looked at what they'd walk away with if they sold. Ask if they're thinking of moving.

When someone asks for a call on their page, call them first. **Today** may not show the request, so look for **Booked a call** under **Status** on the **Home Insight** tab.

## What Status says

- **Booked a call**: they asked for a call.
- **Checking**: they opened their page two or more times in the last 7 days.
- **Opened**: they've looked at their page.
- **Not opened**: they haven't looked yet. See [[send-your-homeowners-their-pages]].
- **Refinanced elsewhere**: they said so on their page.
- A dollar amount and the word **equity**: their equity passed that mark.

## More about this

:::callout{kind="good-to-know"}
- On a Home Insight plan, **Text** has a lock on it. Reply by text is part of full {{app}}. You can still call from your own phone.
- Don't call a number that is marked do not call. Open the person in **Leads** and choose the **Contact** tab. Such a number says **DNC** or "This number is marked do not call."
- **Snooze** puts a row off until later. **Skip** fades the row and counts it as done for today.
- When you use **Preview a page** on your dashboard, it doesn't count as a visit.
:::

:::callout{kind="troubleshooting"}
### It says "No page activity in the last 30 days."
Nothing was recorded on your homeowners' pages in the last 30 days. Check that you've sent the pages. See [[send-your-homeowners-their-pages]].

### It says "Page activity couldn't be loaded."
Click **Try again**.
:::
