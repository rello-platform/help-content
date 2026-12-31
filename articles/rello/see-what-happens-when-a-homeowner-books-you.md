---
# FACTS-RELLO-HELP-261222 HI.6 6, corrected from source: the button on a homeowner's page sends a call REQUEST and sets no
# time. Checked at The Home Scout 1faa1ddb: api/homeowner-hub/book-a-call/route.ts, components/homeowner-hub/
# HubBookingPanel.tsx (one press sends one request; no switched-on meeting type = Text and Call only),
# components/tools/BookACall.tsx:58-59 ("Call requested."). Rello origin/main 9920c58fa: lib/signals/
# cta-treatment-config.ts:225-245 (email and text, any hour, "Lead requested a call"), lib/home-insight/today-words.ts:33,
# :78 (Today and the timeline), dashboard-words.ts (Status, Page activity), lib/scheduling/service.ts:222-275 (Start
# scheduling setup makes the draft meeting types), settings/communication/availability/page.tsx, BookingLinksManager.tsx:732.
# Prompt 496, read at Rello 490f7e90: where "Preview a page" is (components/dashboard/YourHomeownerPagesCard.tsx:438-487) and
# the link to the texts guide. The rest was not re-read by 496.
title: See what happens when a homeowner books you
type: how-to
topic: daily-work
plans: [home-insight-250, home-insight-1000, home-insight-2500]
roles: [lo-owner]
routes: [/today, /settings/communication/booking-links]
audience: everyone
lastChecked: "2026-12-24"
checkedAt: "490f7e90"
quickAnswer: >-
  When a homeowner clicks **Book a call** on their page, you get a request for a call. We email you, and we can text you
  too. No time is set yet, so call them and agree on one.
path: [Leads, Home Insight, Page activity]
shots:
  - id: rallyroo.booking-links.list
  - id: rallyroo.homeowner-page.book-a-call
  - id: rallyroo.leads.home-insight-status
  - id: rallyroo.leads.page-activity
video:
  src: see-what-happens-when-a-homeowner-books-you.mp4
  captions: see-what-happens-when-a-homeowner-books-you.vtt
  poster: see-what-happens-when-a-homeowner-books-you.webp
  phone:
    src: see-what-happens-when-a-homeowner-books-you-phone.mp4
    poster: see-what-happens-when-a-homeowner-books-you-phone.webp
    madeFrom: "f61202ce"
  chapters:
    - { id: switch-on-a-meeting-type, title: "Switch on a meeting type", startSeconds: 0 }
    - { id: your-homeowner-asks-for-a-call, title: "Your homeowner asks for a call", startSeconds: 18 }
    - { id: you-hear-about-it, title: "You hear about it", startSeconds: 29 }
    - { id: call-them-and-set-the-time, title: "Call them and set the time", startSeconds: 41 }
related:
  - see-whos-looking-and-what-to-do-next
  - what-your-homeowner-sees-and-the-monthly-email
  - get-started-with-home-insight
shortLink: booked-call
---

:::callout{kind="before-you-start"}
- The button shows only when you have a {{term:meeting type}} switched on. Without one, your homeowner still sees **Text** and **Call** if you've saved your phone number.
- To get a text, save your mobile number and check it. See [[get-texts-when-a-homeowner-books]].
:::

## Steps

:::step{title="Switch on a meeting type" shot="rallyroo.booking-links.list" goTo="/settings/communication/booking-links" guide="section:booking-links-list"}
Open **Calendar** in the menu, then its **Settings** tab, then **Booking Links**. Click **Switch on** beside one meeting type. If the list is empty, open the **Availability** tab and click **Start scheduling setup** first.
:::

:::step{title="Your homeowner asks for a call" shot="rallyroo.homeowner-page.book-a-call"}
<!-- No goTo: this happens on the homeowner's own page. -->
On their page, they open a question and click **Book a call with** and your name. They see "Call requested." and "We'll be in touch to confirm a time."
:::

:::step{title="You hear about it" shot="rallyroo.leads.home-insight-status"}
<!-- The picture is Home Insight on Leads, for the Status column. No goTo: the news comes by email, text or alert; the next step opens Home Insight. -->
We email you their name, and we can text you too. In {{app}}, your alerts say **Lead requested a call**. On **Leads**, under **Home Insight**, their **Status** says **Booked a call**.
:::

:::step{title="Call them and set the time" shot="rallyroo.leads.page-activity" goTo="/leads?tab=home-insight" guide="tab:leads-home-insight"}
Open **Leads**, then **Home Insight**, then **Page activity**. Find **Booked a call with you** and open the person. Call them and agree on a time.
:::

## More about this

:::callout{kind="good-to-know"}
- The request doesn't go on your calendar. Add the call yourself once you've agreed on a time.
- An alert can come at any hour, day or night.
- Your booking hours don't limit this button. They set the times people can pick on your own booking page.
- If you open **Preview a page** from your dashboard and click the button, nothing is sent.
:::

:::callout{kind="troubleshooting"}
### There is no button to book a call on my pages.
No meeting type is switched on. Do step 1 above, then open the page again.

### I got the email but no text.
Check that your mobile number is saved and says **Verified** on your **Profile** tab. A text can still fail to arrive, so check **Page activity** and your email too.
:::
