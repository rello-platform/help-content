---
# FACTS-RELLO-HELP-261222 HI.6 5 (HI.5). Checked at Rello origin/main 9920c58fa: lib/home-insight/today-words.ts:22-80 (the
# card, the chips and the reason lines), components/daily-plan/WhyTheseFiveCard.tsx, PriorityActionCard.tsx:370-400 (the
# name opens the lead, the chip), :530-690 (the action button, the locked Text, Notes, Snooze, Skip),
# lib/home-insight/dashboard-words.ts LEADS_TAB_WORDS (counts, views, columns, statuses, Page activity).
title: See who's looking and what to do next
type: how-to
topic: daily-work
plans: [home-insight-250, home-insight-1000, home-insight-2500]
roles: [lo-owner]
routes: [/today, /leads?tab=home-insight]
audience: everyone
lastChecked: "2026-12-22"
checkedAt: "9920c58f"
quickAnswer: >-
  Open **Today** to see who to call first and why. Then open **Leads** and the **Home Insight** tab to see who has opened
  their page. **Page activity** lists the newest things homeowners did there in the last 30 days.
path: [Leads, Home Insight, Page activity]
shots:
  - id: rallyroo.today.why-these-five
    standIn: true
  - id: rallyroo.leads.home-insight
    standIn: true
  - id: rallyroo.leads.page-activity
    standIn: true
video: coming-soon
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

:::step{title="Open the person" shot="rallyroo.today.why-these-five"}
<!-- No goTo: Today carries no data-guide key (Rello 9920c58fa lib/setup-guide/keys.ts). -->
Press their name to open their record. Read the line under the name first. It tells you why they're on the list.
:::

:::step{title="See everyone's pages" shot="rallyroo.leads.home-insight" goTo="/leads?tab=home-insight" guide="tab:leads-home-insight"}
Open **Leads** and choose the **Home Insight** tab. **Last opened** shows when each person last looked at their page. **Status** shows where they stand.
:::

:::step{title="See what they did" shot="rallyroo.leads.page-activity" goTo="/leads?tab=home-insight" guide="tab:leads-home-insight"}
Press **Page activity**. It lists the newest 50 things homeowners did in the last 30 days, and when.
:::

## What each reason means, and what to do

| Tag on Today | What it means | What to do |
|---|---|---|
| **booked** | They have a call with you on your {{app}} calendar in the next 7 days. | Get ready for the call. |
| **checking** | They opened their page in the last 7 days. | Call and ask what they're wondering about. |
| **refi target** | Their rate is above today's market. | Check the numbers, then offer to go over them. |
| **equity** | Their {{term:equity}} passed a new mark this month. | Tell them, and ask if they have plans for the house. |
| **loan updated** | They changed their loan details on their page. | Check the new numbers before you call. |
| **refinanced elsewhere** | They told us they have a new loan with someone else. | Don't pitch. Check in. They're still your client. |
| **walk-away** | They looked at what they'd walk away with if they sold. | Ask if they're thinking of moving. |

When someone asks for a call on their page, they don't get a tag for it on **Today**. Look for **Booked a call** under **Status** on the **Home Insight** tab. Call them first.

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
- **Snooze** puts a row off until later. **Skip** fades the row and counts it as done for today.
- When you use **Preview a page**, it doesn't count as a visit.
:::

:::callout{kind="troubleshooting"}
### It says "No page activity in the last 30 days."
None of your homeowners has done anything on their page this month. Check that you've sent the pages. See [[send-your-homeowners-their-pages]].

### It says "Page activity couldn't be loaded."
Press **Try again**.
:::
