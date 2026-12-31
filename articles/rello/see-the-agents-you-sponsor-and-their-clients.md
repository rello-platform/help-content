---
# FACTS-RELLO-HELP-261222 HI.6 31 ("Manage the agents you sponsor": there is nothing in the app that ends a sponsorship, so the
# title says what the screens do). Checked at Rello 7a14fc7d: realtor-prospects/RealtorProspectsContent.tsx (Active, Converted,
# Dropped, search), lib/realtor-prospects/purpose-labels.ts:75-101, dashboard-words.ts whoseFilter and whose, homeowners.ts:236-250.
# Prompt 496, read at Rello 490f7e90: the phone line in Good to know only (app/(dashboard)/team/TeamPageClient.tsx:104-121,
# the tab; components/ui/PageHeader.tsx:69-75, a tab row that scrolls sideways). The rest was not re-read by 496.
# Prompt 505, read at Rello 901ed709: the search line in Good to know and the Converted entry under Troubleshooting only
# (realtor-prospects/RealtorProspectsContent.tsx:16-22, :72-78, :255-260; api/v1/realtor-prospects/route.ts:117-123).
# Prompt 547, read at Rello 8aa01933: only the "My borrowers" line, the "Your lead" sentences under the filters
# (lib/home-insight/dashboard-words.ts:191, :224-226; homeowners.ts:209-222, :247-253) and the "Converted" line in Good to
# know (app/api/v1/realtor-prospects/[id]/convert/route.ts:212-225, :398). The rest was not re-read.
# Prompt 553, read at Rello 830d8045: only the "Converted" line in Good to know, reworded
# (app/api/v1/realtor-prospects/[id]/convert/route.ts:204-243, :383-399; app/api/v1/realtor-prospects/route.ts:99-109).
# Prompt 563, Rello d7a78c2a7: the brokerage's sentence only (src/lib/home-insight/dashboard-words.ts homeownerListWords;
# guide-steps.ts GUIDE_ROLE_AUDIENCE and guide-role.ts homeownerListAudience). The rest was not re-read.
title: See the agents you sponsor and their clients
type: how-to
topic: agents
plans: [home-insight-250, home-insight-1000, home-insight-2500]
roles: [lo-owner]
routes: [/team?tab=realtor-prospects, /leads?tab=home-insight]
audience: everyone
# Prompt 570, Rello f1321fa5: the line saying who the guide is for only (lib/realtor-prospects/purpose-labels.ts
# isSponsorConvert). The rest was not re-read.
lastChecked: "2026-12-27"
checkedAt: "8aa01933"
quickAnswer: >-
  Go to **Team**, open **Realtor Prospects** and click **Converted**. To see your agents' clients, go to **Leads**, open **Home
  Insight** and click **Agents’ clients**.
path: [Team, Realtor Prospects, Converted]
shots:
  - id: rallyroo.team.realtor-prospects-converted
  - id: rallyroo.team.realtor-prospects-search
  - id: rallyroo.leads.agents-clients
video:
  src: see-the-agents-you-sponsor-and-their-clients.mp4
  captions: see-the-agents-you-sponsor-and-their-clients.vtt
  poster: see-the-agents-you-sponsor-and-their-clients.webp
  phone:
    src: see-the-agents-you-sponsor-and-their-clients-phone.mp4
    poster: see-the-agents-you-sponsor-and-their-clients-phone.webp
    madeFrom: "d113ce21"
  chapters:
    - { id: see-your-agents, title: "See your agents", startSeconds: 0 }
    - { id: find-one-agent, title: "Find one agent", startSeconds: 9 }
    - { id: see-their-clients, title: "See their clients", startSeconds: 17 }
related:
  - sponsor-an-agent
shortLink: your-agents
---

## Steps

:::step{title="See your agents" shot="rallyroo.team.realtor-prospects-converted" goTo="/team?tab=realtor-prospects" guide="section:realtor-prospects-list"}
Open **Team** in the menu and choose the **Realtor Prospects** tab. Click **Converted**.
:::

:::step{title="Find one agent" shot="rallyroo.team.realtor-prospects-search" goTo="/team?tab=realtor-prospects" guide="section:realtor-prospects-list"}
Type a name or an email in **Search by name or email**. Click the agent to open their record.
:::

:::step{title="See their clients" shot="rallyroo.leads.agents-clients" goTo="/leads?tab=home-insight" guide="tab:leads-home-insight"}
Open **Leads** and choose the **Home Insight** tab. Beside **Whose**, click **Agents’ clients**. The **Whose** column shows each client's agent.
:::

## What the filters mean

- **All**: every homeowner page in your account.
- **My borrowers**: your past borrowers, uploaded or added by hand.
- **Agents’ clients**: people your agents brought in.
- **Bought**: people from a list you bought.

In the **Whose** column, **Your lead** is someone you haven't closed a loan with yet. Click **All** to see them.

## More about this

:::callout{kind="good-to-know"}
- This guide is for loan officers on a Home Insight plan.
- On a phone, swipe the row of tabs if you don't see **Realtor Prospects**.
- To search in **Realtor Prospects**, type only their first name, only their last name, or their email.
- After you sponsor an agent from their record, look for them under **Converted**. If you're not sure whether you sponsor them now, message us.
- **Active** in **Realtor Prospects** means you haven't sponsored that agent yet.
- To stop sponsoring an agent, message us. There's no button for it.
- If you run a brokerage, the **My borrowers** button says **My clients**.
:::

:::callout{kind="troubleshooting"}
### An agent isn't under Converted.
Search for them first. Still not there? Click **Active** and look there. If they're on that list, open their record and click **Sponsor**. See [[sponsor-an-agent]].

### It says "No homeowners match."
None of your agents has added a client yet, or your search found no one. Clear the search box and look again.
:::
