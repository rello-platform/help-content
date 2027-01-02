---
# FACTS-RELLO-HELP-261222 HI.6 3 (HI.4 Upload, HI.5). Checked at Rello origin/main 9920c58fa
# (components/leads/home-insight/HomeInsightLeadsTab.tsx:173, lib/home-insight/dashboard-words.ts "Upload borrowers") and
# Harvest Home origin/main 376b12bd: src/components/CsvUploadZone.tsx:201-400 (Upload Your Leads, the three lists, the
# file rules and every refusal), ExecutionPlan.tsx:923 and :1282-1286 (Execute N actions, Back to Rallyroo),
# lib/execution-plan.ts (the rows; email rows start unchecked with no matching flow, lib/byol/plan-flows.ts:26-80), byol-commit-drain.ts:616-643 (every new person reaches the hub whatever
# is checked), lib/los-columns.ts:30-69 and lib/column-mapper.ts (column names).
# The value is read by county + parcel number, else by the full address (Property Engine ae2de4bb county-value.ts:681-707,
# parcel/county-address.ts:221-257, parcel/found-number.ts; Harvest Home a3278b70 src/lib/property-unit.ts, the unit sent).
# The upload screens belong to another app; its name is left out on purpose (brand check, prompt 333 A.5).
# States (R-153, prompt 474): Property Engine ae2de4bb property-facts/county-value.ts:381 (which states), :342 (Texas) and
# parcel/found-number.ts:117-199 (by address: Utah, Florida and Texas, not Idaho; :290 it needs the ZIP; :158, :288 a Texas
# county we don't hold isn't looked up). That the values are loaded, Texas in many counties and not in all, rests on Home
# Insight's notes 261223-1104Z, 261224-1036Z and 261224-1038Z (production read by that seat, not by this one).
# AUDIT 62 (HA-1880 to 1882): the address is looked up when we hold no county and number for the home, from this upload or an
# earlier one, and since #269 when they lead to a home at another address: then the home at the address is used, if one is
# found (Property Engine ae2de4bb parcel/found-number.ts:369-393, property-facts/county-value.ts:691-707). Harvest Home a3278b70 src/lib/pe-parcel-client.ts:622-673
# skips a home without street, city, state or ZIP. Nothing here about correcting a number: not proven to replace the old one.
# Prompt 468: the upload plan fits a phone as of Harvest Home e7e93d7d (src/app/(app)/dashboard/DashboardClient.tsx:810,
# src/components/ExecutionPlan.tsx:161-164, :932-944), so the lines about using a computer are out. The rest was not re-read by 468;
# checkedAt is that Harvest Home version, and the county sentences were read at Property Engine ae2de4bb (prompt 474, above).
# Prompt 496, read at Harvest Home bbc535d0: step 4's row that can cost money only (src/lib/execution-plan.ts:88-113, it
# is there only for people with no phone and no email, shows "Up to $..." and starts checked; lib/skip-trace.ts:80-102;
# components/ExecutionPlan.tsx:278-310, the box opens only for people no other checked row holds).
# The rest was not re-read by 496.
# Prompt 563, Rello d7a78c2a7: the brokerage's sentence only (src/lib/home-insight/dashboard-words.ts homeownerListWords;
# guide-steps.ts GUIDE_ROLE_AUDIENCE and guide-role.ts homeownerListAudience). The rest was not re-read.
# Prompt 647: Excel files, Harvest Home src/components/CsvUploadZone.tsx:228, :469 and src/lib/excel-rows.ts:205 @ db58f6f5
# (first sheet only). checkedAt stays a Rello version.
# Prompt 650: both forms of the two "no rows" and "no valid leads" messages, and that "no valid leads" also comes when the columns
# are there and empty, Harvest Home src/components/CsvUploadZone.tsx:156-170, :244-275, :325-326 @ db58f6f5.
title: Upload your past borrowers
type: how-to
topic: homeowner-pages
plans: [home-insight-250, home-insight-1000, home-insight-2500]
roles: [lo-owner]
routes: [/leads?tab=home-insight]
audience: everyone
# Prompt 549, read at Rello 830d80452: only the line about one new borrower under Good to know (HomeInsightLeadsTab.tsx, data-testid hi-add-one, opens /leads/new). The rest was not re-read.
# Prompt 570, 2026-12-29: the county sentences (Maryland's values loaded; by address at Property Engine e7eaa5f3
# lib/parcel/found-number.ts: Utah, Florida, Texas and Maryland, not Idaho; which counties are loaded: Homeowner Data).
# The rest was not re-read.
lastChecked: "2027-01-01"
checkedAt: "b48c40e71"
quickAnswer: >-
  Go to **Leads**, open **Home Insight** and click **Upload borrowers**. Drop in a .csv or Excel file of up to
  10,000 people. Each homeowner gets their own page.
path: [Leads, Home Insight, Upload borrowers]
shots:
  - id: rallyroo.leads.home-insight
  - id: rallyroo.upload.choose-file
  - id: rallyroo.upload.plan-rows
  - id: rallyroo.upload.plan
  - id: rallyroo.upload.complete
video:
  src: upload-your-past-borrowers.mp4
  captions: upload-your-past-borrowers.vtt
  poster: upload-your-past-borrowers.webp
  phone:
    src: upload-your-past-borrowers-phone.mp4
    poster: upload-your-past-borrowers-phone.webp
    madeFrom: "8da21919"
  chapters:
    - { id: press-upload-borrowers, title: "Click Upload borrowers", startSeconds: 0 }
    - { id: check-the-kind-of-list, title: "Check the kind of list", startSeconds: 11 }
    - { id: drop-in-your-file, title: "Drop in your file", startSeconds: 19 }
    - { id: read-the-execution-plan, title: "Read the Execution Plan", startSeconds: 25 }
    - { id: start-it, title: "Start it", startSeconds: 54 }
    - { id: go-back-to-your-homeowners, title: "Go back to your homeowners", startSeconds: 64 }
related:
  - send-your-homeowners-their-pages
  - a-homeowners-page-shows-no-value-or-a-number-is-missing
  - get-started-with-home-insight
shortLink: upload-borrowers
---

:::callout{kind="before-you-start"}
- Save your list as a .csv or Excel file. It can hold up to 10,000 people and be up to 10 MB. In Excel, use the first sheet.
- Put column names in the first row: first name, last name, email, phone, address, city, state, zip, county and parcel number.
- Add the loan if you have it: loan amount, interest rate, closing date and loan term.
- For every home, put in the street address, city, state and ZIP. Write the state as two letters, like UT. Include the direction and street type, like 123 S Maple St, and any unit number.
- Add the county and the parcel number if you have them. The parcel number is the county's own number for the home. Together they're the surest way to find a home's county value, and Idaho homes need both.
- We have county values for many homes in Utah, Florida and Maryland, in many Texas counties, and in a few Idaho counties. In Utah, Florida, Texas and Maryland, if we don't have both, we can look for the full street address. If that doesn't lead to one single home, we leave out the county value. We never guess.
- If you run a brokerage, your upload button says **Upload past clients**.
:::

## Steps

:::step{title="Click Upload borrowers" shot="rallyroo.leads.home-insight" goTo="/leads?tab=home-insight" guide="section:leads-home-insight-upload"}
Open **Leads** in the menu and choose the **Home Insight** tab. Click **Upload borrowers**. The upload screen opens, called **Upload Your Leads**.
:::

:::step{title="Check the kind of list" shot="rallyroo.upload.choose-file"}
<!-- No goTo from here to the last step: these screens are in another app. -->
**Past Client Book** is already picked. Leave it. **Default relationship for this batch** should say Past Client.
:::

:::step{title="Drop in your file" shot="rallyroo.upload.choose-file"}
Drag your file onto **Drop your CSV here**, or click there to pick it.
:::

:::step{title="Read the Execution Plan" shot="rallyroo.upload.plan-rows"}
The **Execution Plan** lists what will happen next, one row at a time. Most rows start checked. If someone in your file has no phone number and no email, one row looks them up. That can cost money, and the row shows the most it can cost. If you don't want to pay, uncheck that row first. Uncheck any other row you don't want, and leave at least one checked. If a box asks what should happen to some leads, click **Cancel** and leave that row checked.
:::

:::step{title="Start it" shot="rallyroo.upload.plan"}
Click **Execute**. The button also shows how many actions you left checked. You can close the window while it works. It keeps going.
:::

:::step{title="Go back to your homeowners" shot="rallyroo.upload.complete"}
When it says **Import complete**, click **Back to {{app}}**. Your homeowners are on the **Home Insight** tab.
:::

## More about this

:::callout{kind="good-to-know"}
- Every new homeowner in your file gets a page, even if you uncheck rows in the plan.
- Give each person an email or a phone number, so we can tell who is already in your list.
- Your homeowners aren't told about their page yet. You send it when you're ready. See [[send-your-homeowners-their-pages]].
- Leave home values out of your file. We use county records for them.
- Do you have only one new borrower? You don't need a file. See [[add-one-homeowner-by-hand]].
:::

:::callout{kind="troubleshooting"}
### It says "Please upload a .csv or .xlsx file".
Open your list in your spreadsheet app and save it as a .csv or .xlsx file.

### It says "File too large. Maximum 10MB."
Split your list into smaller files, each 10 MB or less, and upload them one after the other.

### It says "No rows found."
Your file needs column names in the first row and at least one person under them.

### It says "No rows found on the first sheet."
We read only the first sheet of an Excel file. Put your list there, with column names in the first row.

### It says "No valid leads found."
We found no name, email or phone. Check the names in your first row. If the columns are there, check that they aren't empty.

### It says "No valid leads found on the first sheet."
Check the same things on the first sheet of your Excel file: the column names, and that they aren't empty.

### It says some columns were not recognized.
Those columns are left out. To keep a column, click **Cancel** instead of **Execute**. Rename the column to one of the names above and upload the file again.
:::
