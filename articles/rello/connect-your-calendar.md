---
# FACTS-RELLO-HELP-261222 HI.6 25. Checked at Rello 7a14fc7d: settings/my-profile/connected-accounts/page.tsx,
# components/scheduling/{CalendarConnectButton,CalendarConnectionPanel}.tsx. The homeowner page's button books no time, so the
# calendar matters for the booking page.
title: Connect your calendar
type: how-to
topic: get-set-up
# Every plan but Free, which locks this screen (surface-route-map.ts; middleware.rallyroo-plan-access.test.ts:47-58).
plans: [home-insight-250, home-insight-1000, home-insight-2500, home-insight-agent-250, home-insight-agent-1000, home-insight-agent-2500, growth, professional, team, enterprise]
routes: [/settings/my-profile/connected-accounts]
audience: everyone
lastChecked: "2026-12-22"
checkedAt: "7a14fc7d"
quickAnswer: >-
  Go to **Settings**, then **My Profile**, then **Connected Accounts**. Click **Connect Google Calendar** or **Connect Outlook
  Calendar** and sign in. Then choose which calendars block your time.
path: [Settings, My Profile, Connected Accounts]
shots:
  - id: rallyroo.connected-accounts.calendars
  - id: rallyroo.connected-accounts.calendar-choices
video:
  src: connect-your-calendar.mp4
  captions: connect-your-calendar.vtt
  poster: connect-your-calendar.webp
  phone:
    src: connect-your-calendar-phone.mp4
    poster: connect-your-calendar-phone.webp
    madeFrom: "ef06a52f"
  chapters:
    - { id: open-connected-accounts, title: "Open Connected Accounts", startSeconds: 0 }
    - { id: connect-your-calendar, title: "Connect your calendar", startSeconds: 11 }
    - { id: press-check-connection, title: "Click Check connection", startSeconds: 28 }
    - { id: choose-your-calendars, title: "Choose your calendars", startSeconds: 37 }
related:
  - set-your-booking-hours
  - choose-how-homeowners-book-you
shortLink: connect-calendar
---

When your calendar is connected, your booking page doesn't offer times when you're busy.

## Steps

:::step{title="Open Connected Accounts" shot="rallyroo.connected-accounts.calendars" goTo="/settings/my-profile/connected-accounts" guide="section:calendar-connections"}
Open **Settings** in the menu, then **My Profile**, then **Connected Accounts**. Find **Calendar Sync**.
:::

:::step{title="Connect your calendar" shot="rallyroo.connected-accounts.calendars" goTo="/settings/my-profile/connected-accounts" guide="section:calendar-connections"}
If your calendar is already listed, go to the next step. If no calendar is listed, click **Connect Google Calendar** or **Connect Outlook Calendar**. If only the other kind is listed, click **+ Google** or **+ Outlook**. Sign in and allow what it asks for.
:::

:::step{title="Click Check connection" shot="rallyroo.connected-accounts.calendar-choices" goTo="/settings/my-profile/connected-accounts" guide="section:calendar-connections"}
On your calendar's row, click **Check connection** or **Check again**. It should say **Working**, and a list of your calendars opens.
:::

:::step{title="Choose your calendars" shot="rallyroo.connected-accounts.calendar-choices" goTo="/settings/my-profile/connected-accounts" guide="section:calendar-connections"}
Under **Blocks my time**, check the box for each calendar we should look at. Under **New bookings go here**, pick one calendar. Then click **Save calendar choices**.
:::

## More about this

:::callout{kind="good-to-know"}
- The button on a homeowner's page asks for a call and sets no time, so it doesn't check your calendar.
- You can connect one Google account and one Outlook account. To add the other kind, click **+ Google** or **+ Outlook**. A second Google account takes the place of the first.
- If you've clicked **Start scheduling setup** and you disconnect your calendar, your booking page offers no times. Connect it again. Or open **Calendar**, then its **Settings** tab, then **Booking Links**. Click **No calendar check**, then **Yes, take bookings with no calendar check**.
:::

:::callout{kind="troubleshooting"}
### It says "Reconnect needed" or "Missing permission".
Click **Reconnect**, sign in again and allow everything it asks for.

### My booking page offers no times.
If we can't read a calendar whose box you checked, we offer no times until we can. A checked calendar that you've deleted doesn't stop them. Click **Check connection** or **Check again** on your calendar's row.
:::
