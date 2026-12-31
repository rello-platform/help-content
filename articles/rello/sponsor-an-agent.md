---
# FACTS-RELLO-HELP-261222 HI.6 9. Checked at Rello origin/main 9920c58fa: realtor-prospects/new/NewRealtorProspectForm.tsx
# (the form), lib/realtor-prospects/purpose-labels.ts:24-41, :71-79 (Add Realtor Prospect, Sponsor, the messages), :96-103
# (Sponsored), realtor-prospects/[id]/page.tsx:119-127 (Sponsor needs an email, a license number and a license state),
# [id]/ConvertButton.tsx:64-90, :186-194 (the answers and dialogs). Realtor Prospects is a tab of Team.
# Prompt 468, read again at Rello 443c0155: sponsoring needs a brokerage too (src/lib/agents/queries.ts:607); the form's three
# labels (new/NewRealtorProspectForm.tsx:502-532), Edit (page.tsx:339), Email, Brokerage and Save changes ([id]/edit/
# RealtorProspectEditForm.tsx:47, :56, :373), the window's titles and buttons ([id]/ConvertButton.tsx:189-194, :272, :290),
# what it says (api/v1/realtor-prospects/[id]/convert/route.ts:121-133, :348-373), and that the Sponsor button doesn't need
# a brokerage (page.tsx:121-127). Troubleshooting words from the Help Pages KA, 12-24 13:10Z; the others from the Rallyroo
# KA, 12-24 02:30Z. The rest of the guide was not re-read.
# Prompt 496, read at Rello 490f7e90: the phone line in Good to know only (app/(dashboard)/team/TeamPageClient.tsx:104-121,
# the tab; components/ui/PageHeader.tsx:69-75, a tab row that scrolls sideways). The rest was not re-read by 496.
# Prompt 501, read at Rello #3491's head 989a707f: what happens after Sponsor (app/(dashboard)/realtor-prospects/[id]/
# ConvertButton.tsx:82-89, ConvertedNotice.tsx:64-70; api/v1/realtor-prospects/[id]/convert/route.ts:505-517;
# lib/access/page-lock.ts, surface-route-map.ts:94: the message shows where the plan doesn't open the agent's own page,
# which is every Home Insight plan). MERGE ONLY AFTER Rello #3491 IS LIVE.
# Prompt 503, read at Rello #3491's head 302f8588 (main merged into 989a707f; of the files 501 names, only the convert
# route changed): finding a sponsored agent (realtor-prospects/RealtorProspectsContent.tsx:16-22, :255-260;
# api/v1/realtor-prospects/route.ts:117-123), a Converted record (realtor-prospects/[id]/page.tsx:40-63, :121-126), the
# window's titles and lines ([id]/ConvertButton.tsx:203-207, :244-248; convert/route.ts:68-76, :364-396).
# Prompt 505, read at Rello 901ed709: how to type a search (realtor-prospects/RealtorProspectsContent.tsx:72-78, :255-260;
# api/v1/realtor-prospects/route.ts:117-123) and the Already sponsored window (convert/route.ts:180-189, :209-215). The
# rest was not re-read by 505.
# Prompt 508, read at Rello 901ed709: the Already sponsored entry only (convert/route.ts:205-235; one record for each email in
# an account, prisma/sql/realtor-prospect-tenant-email-uniq.sql).
# Prompt 515, read at Rello #3505's head 9b8e5c46: the Sponsor window's titles and lines only (realtor-prospects/[id]/
# ConvertButton.tsx:133-168, :236-243; api/v1/realtor-prospects/[id]/convert/route.ts:99-117, :207-217, :232-253,
# :423-452; what the button says after a reload, [id]/page.tsx:107-112 and ConvertButton.tsx:207-213). The rest was not
# re-read by 515. MERGE ONLY AFTER Rello #3505 IS LIVE.
# Prompt 517, read at Rello #3505's head 9b8e5c46: the answers for a dropped or missing record (api/v1/realtor-prospects/
# [id]/convert/route.ts:83-86, :165) and which button and label the record shows (realtor-prospects/[id]/page.tsx:105-126), with
# when Edit shows (:115-118).
# The rest was not re-read by 517.
# Prompt 523, read at Rello #3532's head 84f871ef: the "Email already in use" window (api/v1/realtor-prospects/[id]/
# convert/route.ts:258-282, :334-335, :475-500; [id]/ConvertButton.tsx:164-166, :242, :306-323), Edit and Save changes
# ([id]/page.tsx:115-118, :321-343; [id]/edit/RealtorProspectEditForm.tsx:48, :374), and the already sponsored by another
# lender line (convert/route.ts:245-256, :279; lib/realtor-prospects/purpose-labels.ts:78; [id]/ConvertButton.tsx:239).
# The other troubleshooting entries were read against the same head and left as they are. MERGE ONLY AFTER Rello #3532 IS
# LIVE.
title: Sponsor an agent
type: how-to
topic: agents
plans: [home-insight-250, home-insight-1000, home-insight-2500]
roles: [lo-owner]
routes: [/team?tab=realtor-prospects]
audience: everyone
# Prompt 570, Rello f1321fa5: the line saying who the guide is for only (lib/realtor-prospects/purpose-labels.ts
# isSponsorConvert). The rest was not re-read.
lastChecked: "2026-12-25"
checkedAt: "84f871ef"
quickAnswer: >-
  Go to **Team**, open **Realtor Prospects** and click **Add Realtor Prospect**. Fill in their email, brokerage, license
  number and license state, and save. Then click **Sponsor**. They get an email with a link to sign in.
path: [Team, Realtor Prospects, Add Realtor Prospect]
shots:
  - id: rallyroo.team.realtor-prospects
  - id: rallyroo.realtor-prospect.new
  - id: rallyroo.realtor-prospect.sponsor
video:
  src: sponsor-an-agent.mp4
  captions: sponsor-an-agent.vtt
  poster: sponsor-an-agent.webp
  phone:
    src: sponsor-an-agent-phone.mp4
    poster: sponsor-an-agent-phone.webp
    madeFrom: "0217dccd"
  chapters:
    - { id: open-realtor-prospects, title: "Open Realtor Prospects", startSeconds: 0 }
    - { id: fill-in-the-agents-details, title: "Fill in the agent's details", startSeconds: 10 }
    - { id: press-sponsor, title: "Click Sponsor", startSeconds: 29 }
    - { id: tell-them-to-check-their-email, title: "Tell them to check their email", startSeconds: 48 }
related:
  - see-whos-looking-and-what-to-do-next
  - get-started-with-home-insight
  - sign-in-with-an-email-link
shortLink: sponsor-agent
---

When you {{term:sponsor}} a real estate agent, they get their own sign-in, and their clients get pages too. The agent doesn't pay for the seat.

:::callout{kind="before-you-start"}
- This guide is for loan officers on a Home Insight plan.
- Ask the agent for their email, their brokerage, their license number and the state it's from. You can't sponsor them without all four.
:::

## Steps

:::step{title="Open Realtor Prospects" shot="rallyroo.team.realtor-prospects" goTo="/team?tab=realtor-prospects" guide="section:realtor-prospects-list"}
Open **Team** in the menu and choose the **Realtor Prospects** tab. Click **Add Realtor Prospect**.
:::

:::step{title="Fill in the agent's details" shot="rallyroo.realtor-prospect.new"}
<!-- No goTo: the form carries no data-guide key; the button in step 1 opens it. -->
Type their first name, last name and email. Then add their **License number**, **License state** and **Brokerage**. The rest can wait. Click **Create realtor prospect**. Their record opens.
:::

:::step{title="Click Sponsor" shot="rallyroo.realtor-prospect.sponsor"}
<!-- No goTo: each agent's record has its own address. -->
On their record, click **Sponsor**. A message at the top of the page says the agent is now sponsored, and that we sent them a link to sign in. To find them later, open **Team**, then **Realtor Prospects**, and click **Converted**. To search, type only their first name, only their last name, or their email.
:::

:::step{title="Tell them to check their email"}
We email them a link to sign in. See [[sign-in-with-an-email-link]] for what they'll see.
:::

## More about this

:::callout{kind="good-to-know"}
- On a phone, swipe the row of tabs if you don't see **Realtor Prospects**.
- An agent has one sponsor at a time.
- A sponsored agent has the tag **Sponsored**.
:::

:::callout{kind="troubleshooting"}
### There is no Sponsor button.
Do you see **Convert to Agent** instead? Don't click it. Reload the page. If it still says that, message us. Does their record say **Converted**? Then you can't sponsor them again from that record. If you're not sure who sponsors them now, message us. If it says **Dropped**, you can't sponsor them from that record: message us. If it says anything else and there is no **Edit** button, message us. If there is one, their email, license number or license state is missing. Click **Edit**, fill it in and click **Save changes**. The button shows once all three are saved.

### It says "Missing required field".
The message names what is missing, like their brokerage. Click **Open edit page**, fill it in and click **Save changes**. Then click **Sponsor** again.

### It says "Email already in use".
Someone in your account already uses that email. If it's the right email for this agent, they may already be in your account: click **Close** and message us. If it isn't, click **Close**, then **Edit**. Type this agent's own email and click **Save changes**. Then click **Sponsor** again.

### It says "Sponsorship failed".
Read the line under it.

- If it says your plan changed, reload the page. If the button still says **Sponsor**, click it again. If it says something else, don't click it: message us.
- If it says the agent was dropped or wasn't found, click **Close** and message us.
- If it says anything else, click **Close**, then click **Sponsor** again. If it still fails, message us.

### It says "Already sponsored".
Read the line under it. If it says another lender sponsors them, see "This agent is already sponsored by another lender." below. If it doesn't, you sponsor them already. There's nothing more to do.

### It says "This agent is already sponsored by another lender."
Their email already has a sign-in with us, outside your account. Another lender may sponsor them, or they may have their own account. You can't sponsor them with that email.

### It says "Already a working Agent".
This record has already been used to add them as an agent, so you can't sponsor them from it. If you want to sponsor them, or you're not sure who sponsors them now, message us.

### It says "The sign-in email may not have gone out."
The agent is sponsored. If the email doesn't arrive, ask them to go to the sign-in page, type the email address the message shows, and click **Send magic link**.

### The agent didn't get the email.
Ask them to check their spam folder. If it isn't there, they can ask for a new link with the same email address. See [[sign-in-with-an-email-link]].
:::
