---
# FACTS-RELLO-HELP-261222 HI.6 3b. Checked at Rello origin/main 9920c58fa: components/leads/home-insight/
# HomeInsightLeadsTab.tsx:141-173 (Send page invites opens the Invites view), InvitesView.tsx:57-175 (one Send or Resend
# per row, the four columns), lib/home-insight/dashboard-words.ts LEADS_TAB_WORDS.invites (every word on the row),
# homeowner-activity.ts:15-19 (the 50 shown and their order). The link lasts 24 hours and works once: The Home Scout
# 1faa1ddb home/auth/page.tsx.
title: Send your homeowners their pages
type: how-to
topic: homeowner-pages
plans: [home-insight-250, home-insight-1000, home-insight-2500]
roles: [lo-owner]
routes: [/leads?tab=home-insight]
audience: everyone
lastChecked: "2026-12-22"
checkedAt: "9920c58f"
quickAnswer: >-
  Go to **Leads**, open **Home Insight** and press **Send page invites**. Press **Send** beside a homeowner. They get an
  email with a link to their own page. Once they've used it, **Page** says "Signed in".
path: [Leads, Home Insight, Send page invites]
shots:
  - id: rallyroo.leads.home-insight
    standIn: true
  - id: rallyroo.leads.invites
    standIn: true
video: coming-soon
related:
  - what-your-homeowner-sees-and-the-monthly-email
  - see-whos-looking-and-what-to-do-next
  - upload-your-past-borrowers
shortLink: send-pages
---

:::callout{kind="before-you-start"}
- Save your NMLS number first. Without it, the page they open shows no value, equity or loan numbers. See [[add-your-nmls-and-company]].
- Look at one page yourself. Open a homeowner in **Leads** who has an email. On the **Homeowner Hub** card, press **Preview Hub**.
:::

## Steps

:::step{title="Open Send page invites" shot="rallyroo.leads.home-insight" goTo="/leads?tab=home-insight" guide="tab:leads-home-insight"}
Open **Leads** in the menu and choose the **Home Insight** tab. Press **Send page invites**. The **Invites** list opens.
:::

:::step{title="Find the homeowner" shot="rallyroo.leads.invites" goTo="/leads?tab=home-insight" guide="tab:leads-home-insight-invites"}
Each row is one person. **Invite sent** shows when you last sent their page. **Page** shows if they've signed in.
:::

:::step{title="Press Send" shot="rallyroo.leads.invites" goTo="/leads?tab=home-insight" guide="tab:leads-home-insight-invites"}
Press **Send** on their row. It says **Sending…**, then **Sent**. The homeowner gets an email with a link that opens their own page.
:::

:::step{title="Check back in a few days" shot="rallyroo.leads.invites" goTo="/leads?tab=home-insight" guide="tab:leads-home-insight-invites"}
When **Page** says **Signed in**, they've opened it. If it says **Not yet**, press **Resend** to send a new link.
:::

## More about this

:::callout{kind="good-to-know"}
- You send each invite yourself, one homeowner at a time.
- The list holds up to 50 people. The newest invites come first, then people you haven't invited. If someone isn't in the list, open them in **Leads** and press **Send Hub Link**, or **Resend** if you've sent it before.
- The link in the email works once and lasts 24 hours. After that, the homeowner can ask for a new one on the sign-in page.
:::

:::callout{kind="troubleshooting"}
### It says "No email on file".
We have no email address for that person. Add one to their lead, then come back and press **Send**.

### It says the invite couldn't be sent, "Failed to issue Hub link" or "Failed to resend Hub link".
The email may still arrive. Wait a few minutes. If it doesn't, press **Send** or **Resend** again. If it keeps failing, message us.
:::
