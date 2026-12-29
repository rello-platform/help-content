---
# Prompt 528, read at Rello f8ecbba98 (#3519): components/leads/home-insight/HomeInsightLeadsTab.tsx:181-189 (Add one person),
# components/leads/LeadForm.tsx:668-673, :2043-2134, :2978-2984 (the form), components/leads/hand-add/HomeownerPageQuestion.tsx
# (the question, the address), lib/home-insight/hand-add-view.ts (every sentence), components/leads/detail/HomeownerPageCard.tsx.
# Prompt 549: the four pictures, taken on Rello's help demo at 830d80452 with two more made-up people.
title: Add one homeowner by hand
type: how-to
topic: homeowner-pages
plans: [home-insight-250, home-insight-1000, home-insight-2500]
roles: [lo-owner]
routes: [/leads?tab=home-insight]
audience: everyone
# Prompt 549, read at Rello 830d80452 (#3560): the section "Give a page to someone you already have".
# components/leads/detail/HomeownerPageCard.tsx, HomeAddressPart.tsx:21-40 (every sentence), :52-102, :131-157 (the form);
# app/api/leads/[id]/home-address/route.ts:42-75; lib/integrations/hh-home-only.ts:259-268 (the mailing address is filled only
# where there is none). The rest of the guide: its backing files have no change that touches a sentence since f8ecbba98.
# Prompt 570, read at Rello f1321fa5: what changed since 830d8045 in the files above (LeadForm.tsx, HomeInsightLeadsTab.tsx;
# the other six are identical), and the brokerage's line (lib/home-insight/dashboard-words.ts homeownerListWords).
# Prompt 570, 2026-12-29: the county sentences (Maryland's values loaded; by address at Property Engine e7eaa5f3
# lib/parcel/found-number.ts: Utah, Florida, Texas and Maryland, not Idaho; which counties are loaded: Homeowner Data).
lastChecked: "2026-12-29"
checkedAt: "f1321fa5"
quickAnswer: >-
  Go to **Leads**, open **Home Insight** and press **Add one person**. Type their name and say yes under **Make them a
  homeowner page?** Add the home's address and press **Create Lead**. You don't need a file.
path: [Leads, Home Insight, Add one person]
shots:
  - id: rallyroo.leads.add-one
  - id: rallyroo.lead.add-one-form
  - id: rallyroo.lead.make-page
  - id: rallyroo.lead.add-address
video: coming-soon
related:
  - upload-your-past-borrowers
  - send-your-homeowners-their-pages
  - a-homeowners-page-shows-no-value-or-a-number-is-missing
shortLink: add-one
---

## Steps

:::step{title="Press Add one person" shot="rallyroo.leads.add-one" goTo="/leads?tab=home-insight" guide="tab:leads-home-insight"}
Open **Leads** in the menu and choose the **Home Insight** tab. Press **Add one person**. A form opens, called **Create New Lead**.
:::

:::step{title="Type who they are"}
<!-- No goTo from here on: the form carries no data-guide key. -->
Fill in **First Name** and **Last Name**. Add their **Email** too. You need it to send them their page.
:::

:::step{title="Say yes to a homeowner page" shot="rallyroo.lead.add-one-form"}
Find **Make them a homeowner page?** Have you closed a loan or a sale with them? Pick **Yes, they're a past client.** If you haven't closed with them yet, pick **Yes, they're a current lead.** Without a yes, they don't get a page.
:::

:::step{title="Type the home's address" shot="rallyroo.lead.add-one-form"}
Under **Home address**, fill in **Street**, **City**, **State** and **ZIP**. We need all four to look for the home. Include the direction and street type, like 123 S Maple St, and any unit number.
:::

:::step{title="Press Create Lead"}
The rest of the form can stay empty. Press **Create Lead**. Their record opens. If you see a message instead, look for it at the end of this guide.
:::

:::step{title="Send them their page"}
They aren't told about their page until you send it. See [[send-your-homeowners-their-pages]].
:::

## Give a page to someone you already have

Open the person in **Leads**. If it says "They don't have a homeowner page yet.", press **Make their page**. Say who they are to you, then press **Make their page** again. It says "Their homeowner page is made."

::figure{image="rallyroo.lead.make-page"}

If it then says "Add their home address so their page can show a value.", press **Add address**. The boxes may be filled from their mailing address. Make sure **Street**, **City**, **State** and **ZIP** are their home's. Press **Save address**. Look for "Address saved." The message also tells you if their page won't show a value for this home.

::figure{image="rallyroo.lead.add-address"}

If it says it's still saving the address, you can leave. We keep trying. Open the person again later. If we couldn't save it, it says so there.

If they had no mailing address, this one is saved as their mailing address too. Open the person again to see it in the **Contact** tab. A mailing address that was already there stays as it is.

## More about this

:::callout{kind="good-to-know"}
- We have county values for many homes in Utah, Florida and Maryland, in many Texas counties, and in a few Idaho counties. In Utah, Florida, Texas and Maryland, the address you type is enough to look for the home. In Idaho, we need the county and the parcel number, and this form doesn't ask for them. For an Idaho home, upload a file with that one person in it. See [[upload-your-past-borrowers]].
- The form doesn't ask about their loan. They can add it on their own page.
- If one more homeowner moves your plan up, the form tells you before you save. You can add them either way.
- If you're a loan officer, **Whose** in the list on the **Home Insight** tab says **Your borrower** for a past client you add and **Your lead** for a current lead.
- If you run a brokerage, **Whose** can show an agent's name instead. For people you add, that can be your own name.
:::

:::callout{kind="troubleshooting"}
### It says you already have them.
They're already in **Leads**, so nobody was added twice. If you said yes to a page, press **Use this person and make their page**. If not, press **Open existing**.

### It says "Saved." and something about their page.
The person is saved. If you see **Make their page**, press it. It never makes two.

### It says "You had already saved" and their name.
Your first try worked. What you changed after that isn't saved. Press **Open lead** and change it there. Was the form about someone else by then? Press **This is somebody else. Save them too.**

### It says "We couldn't tell whether this person was saved."
Press **Create Lead** again. It never makes two.

### It says their page was turned off.
It stays off. If you want it back on, message us.
:::
