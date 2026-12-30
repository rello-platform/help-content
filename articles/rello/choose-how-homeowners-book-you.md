---
# FACTS-RELLO-HELP-261222 HI.6 24. Checked at Rello 7a14fc7d: settings/communication/booking-links/{page,BookingLinksManager}.tsx,
# components/scheduling/SchedulingSetupCard.tsx, lib/scheduling/setup-state.ts:123-184 (the checklist), lib/booking/
# default-booking-links-defs.ts:71-78 (10-Minute Call). The Home Scout 1faa1ddb HubBookingPanel.tsx (no link on → Text and Call).
title: Choose how homeowners book you
type: how-to
topic: get-set-up
# Every plan but Free, which locks this screen (surface-route-map.ts; middleware.rallyroo-plan-access.test.ts:47-58).
plans: [home-insight-250, home-insight-1000, home-insight-2500, home-insight-agent-250, home-insight-agent-1000, home-insight-agent-2500, growth, professional, team, enterprise]
routes: [/settings/communication/booking-links]
audience: everyone
lastChecked: "2026-12-22"
checkedAt: "7a14fc7d"
quickAnswer: >-
  Open **Calendar**, then its **Settings** tab, then **Booking Links**. If you see **Start
  scheduling setup**, click it. Your booking page then offers no times until you confirm your hours. Then click **Switch on** beside one meeting type, like the **10-Minute Call**. Without one, your homeowner pages have no button to book a call.
path: [Calendar, Settings, Booking Links]
shots:
  - id: rallyroo.booking-links.list
  - id: rallyroo.booking-links.checklist
video:
  src: choose-how-homeowners-book-you.mp4
  captions: choose-how-homeowners-book-you.vtt
  poster: choose-how-homeowners-book-you.webp
  phone:
    src: choose-how-homeowners-book-you-phone.mp4
    poster: choose-how-homeowners-book-you-phone.webp
    madeFrom: "671b41c2"
  chapters:
    - { id: open-booking-links, title: "Open Booking Links", startSeconds: 0 }
    - { id: switch-one-on, title: "Switch one on", startSeconds: 24 }
    - { id: make-it-your-default, title: "Make it your default", startSeconds: 35 }
    - { id: finish-the-list-at-the-top, title: "Finish the list at the top", startSeconds: 50 }
related:
  - set-your-booking-hours
  - connect-your-calendar
  - see-what-happens-when-a-homeowner-books-you
shortLink: book-you
---

A {{term:meeting type}} is a kind of call people can book with you. You need at least one switched on.

## Steps

:::step{title="Open Booking Links" shot="rallyroo.booking-links.checklist" goTo="/settings/communication/booking-links" guide="section:booking-links-list"}
Open **Calendar** in the menu, then its **Settings** tab, then **Booking Links**. If you see **Start scheduling setup**, click it. It adds some meeting types for you, all switched off. Your booking page then offers no times until you confirm your hours. See [[set-your-booking-hours]].
:::

:::step{title="Switch one on" shot="rallyroo.booking-links.list" goTo="/settings/communication/booking-links" guide="section:booking-links-list"}
If you already switched one on, go on. If not, find one that suits you, like the **10-Minute Call**. Click **Switch on**.
:::

:::step{title="Make it your default" shot="rallyroo.booking-links.list" goTo="/settings/communication/booking-links" guide="section:booking-links-list"}
If your main one is switched on and says **Default**, go on. If it's off, switch it on. If it doesn't say **Default** yet, click **Make default**. It now says **Default**. The **Copy link** button at the top shares that one.
:::

:::step{title="Finish the list at the top" shot="rallyroo.booking-links.checklist" goTo="/settings/communication/booking-links" guide="section:booking-links-list"}
The list at the top shows what your booking page still needs, like your weekly hours. Click **Go there** beside a step to do it.
:::

## More about this

:::callout{kind="good-to-know"}
- When a meeting type is switched on, your homeowner pages have a button to book a call with you. Without one, they show **Text** and **Call** if your phone number is saved.
- To share your booking page, click **Copy** beside a meeting type and paste the link where you like.
- To make your own, click **Create link**. Fill in **URL slug** (the end of the link, like intro-call), **Display label** and **Duration (minutes)**, then click **Create**.
- To switch one off, click the trash can beside it, then **Disable**.
:::

:::callout{kind="troubleshooting"}
### It says "Your booking page isn't switched on yet".
The same line says who can switch it on. If you need help, message us.

### The Copy link button at the top is gray.
Choose a default meeting type first, then finish the list under it.
:::
