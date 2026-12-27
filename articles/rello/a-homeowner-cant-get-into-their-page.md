---
# FACTS-RELLO-HELP-261222 HI.6 28. Checked at The Home Scout 1faa1ddb: app/(owner)/[agentSlug]/home/auth/page.tsx:27-61 (every
# message), :150-233 (the form), app/api/homeowner/auth/magic-link/route.ts:137-164 (the page answers the same for an address we
# don't have), lib/auth/homeowner-session.ts:25-26 (24 hours, 30 days). Rello 7a14fc7d InvitesView.tsx, dashboard-words.ts.
# KA 340: don't say Sent proves it went. No email parts (KA 0621Z).
# Prompt 491, read at Rello 76763c6f (INV-1): an unsubscribe or a bounced or do-not-contact address stops Send and Resend
# (lib/hub/issue-magic-link.ts:224-228; invite-words.ts:8-9), and the list has name search and every active page
# (lib/home-insight/homeowner-activity.ts:89-95, :204-286). KA 340's "don't say an unsubscribed person gets nothing" no
# longer holds for page invites; it still holds for anything else.
# Prompt 356: the expired message read again at The Home Scout ba00ef20, home/auth/page.tsx:41-46. The link in the monthly home update lasts 35 days; no guide covers it yet.
# Prompt 491: "Send a new link" shows rallyroo.leads.invites, taken on Rello's help demo at 76763c6f.
# Prompt 547, read at Rello 8aa01933: only the new Troubleshooting entry that points at the send guide
# (components/leads/home-insight/InvitesView.tsx:153-165, lib/hub/invite-words.ts). The rest was not re-read.
title: A homeowner can't get into their page
type: troubleshooting
topic: homeowner-pages
plans: [home-insight-250, home-insight-1000, home-insight-2500]
roles: [lo-owner]
routes: [/leads?tab=home-insight]
audience: everyone
lastChecked: "2026-12-27"
checkedAt: "8aa01933"
quickAnswer: >-
  Send them a new sign-in link. It works once and lasts 24 hours. Go to **Leads**, open **Home Insight** and press **Send page
  invites**. Press **Send** or **Resend** on their row. They can also ask for a new link on the sign-in page.
path: [Leads, Home Insight, Send page invites]
shots:
  - id: rallyroo.homeowner-page.sign-in
  - id: rallyroo.lead.contact-address
  - id: rallyroo.leads.invites
related:
  - send-your-homeowners-their-pages
  - what-your-homeowner-sees-and-the-monthly-email
shortLink: cant-get-in
---

## What you see

A homeowner tells you their link doesn't work, or they can't sign in. The page may say **That link has expired or was already used**.

## Likely causes, in order

1. Their sign-in link is more than 24 hours old, or they've used it already.
2. They're using a different email address from the one you have.
3. The email went to their spam folder.
4. They used only part of the link.
5. They unsubscribed from email, or their address bounced or is on a do-not-contact list. Then **Send** and **Resend** don't send it, and their row says "Not sent." and why.

## Fix it

:::step{title="Check their email address" shot="rallyroo.lead.contact-address"}
<!-- No goTo: each lead's record has its own address. -->
Open the homeowner in **Leads** and read the email address. Ask if it's the one they use. If it's wrong, open the **Contact** tab. Under **Email Addresses**, press **Add**, type the right one and press **Add** again. Then press the star beside it. We send the link to the address whose star is filled in.
:::

:::step{title="Send a new link" shot="rallyroo.leads.invites" goTo="/leads?tab=home-insight" guide="tab:leads-home-insight-invites"}
On the **Home Insight** tab, press **Send page invites**. Type their name in **Search by name…** and press **Send** or **Resend** on their row. If you see a message under their row, see [[send-your-homeowners-their-pages]] for what to do.
:::

:::step{title="Ask them to look for it"}
Ask them to check their inbox and their spam folder. The email's subject starts with "Your home dashboard link". They should open the newest one and press the button in it, within 24 hours.
:::

:::step{title="Or have them ask for one" shot="rallyroo.homeowner-page.sign-in"}
<!-- No goTo: this is the homeowner's own page. -->
On the sign-in page, they type their email in **Email address** and press **Send sign-in link**. It has to be the address you have for them. They can ask for up to three links an hour.
:::

## More about this

:::callout{kind="good-to-know"}
- There is no password.
- Once they're in, they stay signed in on that device for 30 days. After that, or on a new device, they need a new link.
- The sign-in page doesn't tell them when we don't know their email address. If no link comes, check the address with them.
:::

:::callout{kind="troubleshooting"}
### You see a message when you press Send or Resend.
See [[send-your-homeowners-their-pages]]. It lists the messages and what to do about each one.

### It says "This link is for a different agent".
Send them a new link and ask them to use that.

### It says "That link doesn't look right".
Part of the link is missing. Ask them to press it in the email instead of copying it.
:::
