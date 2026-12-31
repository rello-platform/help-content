---
# FACTS-RELLO-HELP-261222 HI.6 23. Checked at Rello 7a14fc7d: settings/communication/availability/page.tsx (Add window, the weekly
# rows), components/scheduling/SchedulingSettingsCard.tsx (the settings, Confirm hours, Pause, days off), calendar/components/
# CalendarShell.tsx:484-497 (the way in that no plan locks). The hours are for the booking page: a homeowner page's button asks
# for a call and reads no hours (The Home Scout 1faa1ddb HubBookingPanel.tsx).
# Prompt 481, read at Rello 8376d23b: step 3's two buttons named Add only (settings/communication/availability/page.tsx:685, the
# one beside the specialty box; :724-735, the one that saves the hours, in the window's last row). The rest was not re-read by 481.
title: Set your booking hours
type: how-to
topic: get-set-up
# Every plan but Free, which locks this screen (surface-route-map.ts; middleware.rallyroo-plan-access.test.ts:47-58).
plans: [home-insight-250, home-insight-1000, home-insight-2500, home-insight-agent-250, home-insight-agent-1000, home-insight-agent-2500, growth, professional, team, enterprise]
routes: [/settings/communication/availability]
audience: everyone
lastChecked: "2026-12-24"
checkedAt: "8376d23b"
quickAnswer: >-
  Open **Calendar**, then its **Settings** tab, then **Availability**. If you see **Start scheduling
  setup**, click it. Click **Add window** for each day you take calls. Then click **Confirm hours**.
path: [Calendar, Settings, Availability]
shots:
  - id: rallyroo.availability.tab
  - id: rallyroo.availability.settings
  - id: rallyroo.availability.add-window
video:
  src: set-your-booking-hours.mp4
  captions: set-your-booking-hours.vtt
  poster: set-your-booking-hours.webp
  phone:
    src: set-your-booking-hours-phone.mp4
    poster: set-your-booking-hours-phone.webp
    madeFrom: "a63033c3"
  chapters:
    - { id: open-availability, title: "Open Availability", startSeconds: 0 }
    - { id: check-your-settings, title: "Check your settings", startSeconds: 17 }
    - { id: add-your-hours, title: "Add your hours", startSeconds: 32 }
    - { id: press-confirm-hours, title: "Click Confirm hours", startSeconds: 54 }
related:
  - choose-how-homeowners-book-you
  - connect-your-calendar
  - see-what-happens-when-a-homeowner-books-you
shortLink: booking-hours
---

Your booking page is where people pick a time to meet with you. These hours set the times it offers.

## Steps

:::step{title="Open Availability" shot="rallyroo.availability.tab" goTo="/settings/communication/availability" guide="section:availability-hours"}
Open **Calendar** in the menu, then its **Settings** tab, then **Availability**. If you see **Start scheduling setup**, click it. Your booking page then offers no times until you click **Confirm hours**, so finish every step here today.
:::

:::step{title="Check your settings" shot="rallyroo.availability.settings" goTo="/settings/communication/availability" guide="section:availability-hours"}
Make sure **Time zone** is right. **Minimum notice** is how much warning you want before a meeting. The buffers leave time before and after each one. If you change anything, click **Save settings**.
:::

:::step{title="Add your hours" shot="rallyroo.availability.add-window" goTo="/settings/communication/availability" guide="section:availability-hours"}
If you already have hours here, check them and go on. If not, click **Add window**. Pick the **Day of week**, set the **Start time** and **End time**, and click **Add** at the bottom. Do that for each day you take calls. You can add two windows to one day, like a morning and an afternoon.
:::

:::step{title="Click Confirm hours" shot="rallyroo.availability.settings" goTo="/settings/communication/availability" guide="section:availability-hours"}
Go back to the top. If it already says **Hours confirmed**, you're done. If not, click **Confirm hours**. **Hours are a draft** changes to **Hours confirmed**.
:::

## More about this

:::callout{kind="good-to-know"}
- These hours don't limit the button on a homeowner's page. That button asks you for a call and sets no time.
- To take a day off, pick the date and click **Add day off**.
- Going away for longer? Click **Pause**. Your settings are kept. Click **Resume** when you're back.
- To change a window, click the pencil beside it. To stop offering it, click the trash can, then **Disable**.
:::

:::callout{kind="troubleshooting"}
### I can't click Confirm hours.
Add at least one window first. If you changed a setting, click **Save settings** too.

### It says "End time must be after start time".
Check the start and the end. A window can't run past midnight.

### My booking page still offers no times.
Open **Booking Links**. The list at the top shows what's left to do. See [[choose-how-homeowners-book-you]].
:::
