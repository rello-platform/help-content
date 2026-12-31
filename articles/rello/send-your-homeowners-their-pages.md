---
# FACTS-RELLO-HELP-261222 HI.6 3b. Checked at Rello origin/main 9920c58fa: components/leads/home-insight/
# HomeInsightLeadsTab.tsx:141-173 (Send page invites opens the Invites view), InvitesView.tsx:57-175 (one Send or Resend
# per row, the four columns), lib/home-insight/dashboard-words.ts LEADS_TAB_WORDS.invites (every word on the row),
# homeowner-activity.ts:15-19 (the 50 shown and their order). The link lasts 24 hours and works once: The Home Scout
# 1faa1ddb home/auth/page.tsx.
# Prompt 491, read at Rello 76763c6f (INV-1): the list's order, 50 a page and name search (lib/home-insight/
# homeowner-activity.ts:38-39, :204-286; components/leads/home-insight/InvitesView.tsx:191-240; dashboard-words.ts
# LEADS_TAB_WORDS.invites and loadMore). Every message under a row (lib/hub/invite-words.ts:7-19; InvitesView.tsx:153-165).
# Which stops are final (lib/hub/issue-magic-link.ts:224-228, :273-308) and, for the two foreclosure marks, the confirm window on the lead's page
# (components/lead-profile/HubLinkStatusCard.tsx:245-251, :421-473; SuppressionConfirmationModal.tsx). Every active page is
# in the owner's list (homeowner-activity.ts:89-95); no code retires a homeowner page at this version.
# Prompt 491, amended (KA 33): help tells nobody to send to a person marked do not contact; that message has its own entry.
# AUDIT 69: keep "send it only if they ask you for it" in the foreclosure entry, and "look for a message under their row".
# Prompt 491: steps 2 to 4 show rallyroo.leads.invites, taken on Rello's help demo at 76763c6f.
# Prompt 547, read at Rello 8aa01933: only the "Show more" sentence (components/leads/home-insight/InvitesView.tsx:233-235;
# lib/home-insight/homeowner-activity.ts, 50 a page; dashboard-words.ts:263), the do-not-contact entry
# (lib/hub/issue-magic-link.ts:285) and the four new entries at the end (app/api/leads/[id]/send-hub-link, resend-hub-link
# and preview-hub-link route.ts; components/lead-profile/HubLinkStatusCard.tsx). The rest was not re-read. The film was not
# looked at again; its caption for that sentence changed with it, times as they were.
title: Send your homeowners their pages
type: how-to
topic: homeowner-pages
plans: [home-insight-250, home-insight-1000, home-insight-2500]
roles: [lo-owner]
routes: [/leads?tab=home-insight]
audience: everyone
lastChecked: "2026-12-27"
checkedAt: "8aa01933"
quickAnswer: >-
  Go to **Leads**, open **Home Insight** and click **Send page invites**. Click **Send** beside a homeowner to ask us to
  email them a link to their own page. Once they've used it, **Page** says "Signed in".
path: [Leads, Home Insight, Send page invites]
shots:
  - id: rallyroo.leads.home-insight
  - id: rallyroo.leads.invites
video:
  src: send-your-homeowners-their-pages.mp4
  captions: send-your-homeowners-their-pages.vtt
  poster: send-your-homeowners-their-pages.webp
  phone:
    src: send-your-homeowners-their-pages-phone.mp4
    poster: send-your-homeowners-their-pages-phone.webp
    madeFrom: "dcbedec9"
  chapters:
    - { id: open-send-page-invites, title: "Open Send page invites", startSeconds: 0 }
    - { id: find-the-homeowner, title: "Find the homeowner", startSeconds: 11 }
    - { id: press-send, title: "Click Send", startSeconds: 26 }
    - { id: check-back-in-a-few-days, title: "Check back in a few days", startSeconds: 41 }
related:
  - what-your-homeowner-sees-and-the-monthly-email
  - see-whos-looking-and-what-to-do-next
  - upload-your-past-borrowers
shortLink: send-pages
---

:::callout{kind="before-you-start"}
- Save your NMLS number first. Without it, the page they open shows no value, equity or loan numbers. See [[add-your-nmls-and-company]].
- Look at one page yourself. Open a homeowner in **Leads** who has an email. On the **Homeowner Hub** card, click **Preview Hub**.
:::

## Steps

:::step{title="Open Send page invites" shot="rallyroo.leads.home-insight" goTo="/leads?tab=home-insight" guide="tab:leads-home-insight"}
Open **Leads** in the menu and choose the **Home Insight** tab. Click **Send page invites**. The **Invites** list opens.
:::

:::step{title="Find the homeowner" shot="rallyroo.leads.invites" goTo="/leads?tab=home-insight" guide="tab:leads-home-insight-invites"}
Each row is one person. To find someone, type their name in **Search by name…**. People you haven't invited are at the top. If you see **Show more**, click it to see more rows. **Page** shows if they've signed in.
:::

:::step{title="Click Send" shot="rallyroo.leads.invites" goTo="/leads?tab=home-insight" guide="tab:leads-home-insight-invites"}
Click **Send** on their row. It says **Sending…**, then **Sent**. That doesn't prove the email arrived. If it can't be sent, look for a message under their row. When **Page** says "Signed in", they've opened their page.
:::

:::step{title="Check back in a few days" shot="rallyroo.leads.invites" goTo="/leads?tab=home-insight" guide="tab:leads-home-insight-invites"}
When **Page** says **Signed in**, they've opened their page. If it says **Not yet** and you see **Resend**, click it to send a new link.
:::

## More about this

:::callout{kind="good-to-know"}
- You send each invite yourself, one homeowner at a time.
- The list has all your homeowner pages. People you haven't invited come first, then the newest invites. You see 50 at a time.
- The link in the email works once and lasts 24 hours. After that, the homeowner can ask for a new one on the sign-in page.
:::

:::callout{kind="troubleshooting"}
### It says "No email on file" or "Not sent. There is no email address on file."
We have no email address for that person. Add one to their lead. Then open the list again and click **Send** or **Resend**.

### It says "Not sent. They unsubscribed from email."
They asked not to get email, so we don't send it. You can't send it anyway.

### It says "Not sent. Their email address bounced or is on a do-not-contact list."
An email to them came back, or they are on a list of people not to email. We don't send it, and you can't send it anyway.

### It says they are marked as pre-foreclosure or in foreclosure.
The list won't send to them. An email about their home may not be welcome now, so send it only if they ask you for it. Then open them in **Leads**. On the **Homeowner Hub** card, click **Send Hub Link**, or **Resend** if you've sent it before. A box asks if you're sure. Click **Send anyway** or **Resend anyway**.

### It says "Not sent. Their email is marked do not contact."
Their email address is marked as one not to email, so we don't send to it. You can't send it from their lead page either. If you think the mark is wrong, message us.

### It says "They already had an invite, so we didn't send another."
Nothing new went out. To send it again, click **Resend**.

### It says "Not sent. We couldn't check whether they can get email. Try again."
Nothing was sent. Wait a few minutes, then click **Send** or **Resend** again. If it keeps saying that, message us.

### It says "Not sent. This homeowner can't get an invite right now."
Nothing was sent. Try again later. If it keeps saying that, message us.

### It says the invite couldn't be sent, "Failed to issue Hub link" or "Failed to resend Hub link".
The email may still arrive. Wait a few minutes. If it doesn't, click **Send** or **Resend** again. If it keeps failing, message us.

### It says "Unauthorized".
You may be signed out. Sign in again, then click **Send** or **Resend**. See [[sign-in-with-an-email-link]].

### It says "Lead not found".
That person may have been deleted, or merged with another record. Reload the page and look for them by name. If you can't find them, message us.

### It says something that isn't on this list.
Check your internet connection and reload the page. The email may have gone out, so ask them first. If it didn't arrive, click **Send** or **Resend** again. If the message comes back, message us and tell us what it says.

### Preview Hub doesn't open.
Reload the page and click **Preview Hub** again. If it still doesn't open, message us.
:::
