---
# FACTS-RELLO-HELP-261222 HI.6 33, R-123 point 1. The sentences were read by the Home Insight KA (12-22 06:44Z).
# Checked at Rello d4ee5a62: lib/home-insight/people-reach.ts:74-107 and pages-summary.ts:178-190 (an owner sees every page;
# anyone else, the ones they uploaded or that are sponsored to them), api/home-insight/homeowners/route.ts:57 (the tab's
# list), realtor-prospects/[id]/convert/route.ts:210 (a sponsored agent is an AGENT, never an owner). The other two apps ask
# Rello that list: Harvest Home #348 (a3278b70, lib/people-reach.ts) and The Oven #109 (5b90f1db, lib/people-reach.ts);
# Rello #3414 (019bc912) is the list itself. The homeowner's side: The Home Scout e16e269c api/homeowner/[leadId]/hub
# /route.ts:75-80 (own page only) and lib/auth/homeowner-session.ts:26,104-127 (the link: 24 hours, one use).
# HOLD (R-155): don't merge yet.
# Left out: refi opportunities, an agent with no loan officer (R-123), who sees a balance a homeowner typed (KA 0633Z), a
# client both the loan officer and the agent have (R-128, not built).
# The two pictures are the loan officer's own screen, so both sit under "What you see".
title: Who can see a homeowner's information
type: explainer
topic: homeowner-pages
plans: [home-insight-250, home-insight-1000, home-insight-2500]
roles: [lo-owner]
routes: [/leads?tab=home-insight]
audience: everyone
lastChecked: "2026-12-23"
checkedAt: "d4ee5a62"
quickAnswer: >-
  You see every homeowner in your account. An agent you sponsor sees only their own clients: each home's value, equity and
  rate, and what the client did on their page. A homeowner sees only their own page.
shots:
  - id: rallyroo.leads.home-insight
  - id: rallyroo.leads.agents-clients
related:
  - see-the-agents-you-sponsor-and-their-clients
  - sponsor-an-agent
  - a-homeowner-cant-get-into-their-page
shortLink: who-sees-what
---

## What you see

You own the account, so you see every homeowner in it. That means your own borrowers and the clients of the agents you {{term:sponsor}}. For each one, you see the home's value, {{term:equity}} and rate, when they last opened their page and what they did there.

::figure{image="rallyroo.leads.home-insight"}

::figure{image="rallyroo.leads.agents-clients"}

## What an agent you sponsor sees

An agent sees their own clients, and no one else's. They don't see your borrowers, or another agent's clients.

For their own clients, they see each home's value, equity and rate, when the client last opened their page and what they did there. This is on purpose. You and the agent look after that client together.

## What a homeowner sees

A homeowner sees their own page. They don't see anyone else's, and they don't see your list.

There is no password. They open their page with a link we email them. The link works once and lasts 24 hours.

## If you're asked about it

- **A homeowner asks who sees their page.** You do. If a real estate agent brought them in, that agent does too.
- **An agent asks if they can see your borrowers.** They can't. They see only their own clients.
