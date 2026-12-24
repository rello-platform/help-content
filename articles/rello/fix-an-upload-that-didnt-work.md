---
# FACTS-RELLO-HELP-261222 HI.5 and HI.6 35. Checked at Harvest Home 376b12bd: components/CsvUploadZone.tsx:199-250 (every message, in the
# order it checks), components/ExecutionPlan.tsx:1015-1033 (the four headings), :1430-1436 (what was saved), :1210-1240 (Retry).
# County value by number or address: Property Engine 39fbeb4 lib/parcel/found-number.ts, county-address.ts:217-258.
# .xlsx files are read as text (DISCOVERED), so this guide says .csv only. The upload screens belong to another app: no name.
# States (R-153): Property Engine 39fbeb4 property-facts/county-value.ts:243 and parcel/found-number.ts:52 (by address: Utah
# and Florida only). That Florida and some Idaho counties hold values, and Texas none, rests on Home Insight's note
# 261223-1104Z (production read by that seat, not by this one).
# AUDIT 62 (HA-1880 to 1882): the address is looked up only when we hold no county and number for the home, from this upload
# or an earlier one (Property Engine 39fbeb4 parcel/found-number.ts:205-240); Harvest Home a3278b70 src/lib/pe-parcel-client.ts:622-673
# skips a home without street, city, state or ZIP. Nothing here about correcting a number: not proven to replace the old one.
# Prompt 468: the upload plan fits a phone as of Harvest Home e7e93d7d (src/app/(app)/dashboard/DashboardClient.tsx:810,
# src/components/ExecutionPlan.tsx:161-164, :932-944), so the lines about using a computer are out. The rest was not re-read;
# checkedAt is that Harvest Home version.
title: Fix an upload that didn't work
type: troubleshooting
topic: homeowner-pages
plans: [home-insight-250, home-insight-1000, home-insight-2500]
roles: [lo-owner]
routes: [/leads?tab=home-insight]
audience: everyone
lastChecked: "2026-12-24"
checkedAt: "e7e93d7d"
quickAnswer: >-
  If you see **Retry**, press that first. If not, save your list as a .csv file with column names
  in the first row. Give each person a name, and an email or a phone number. Then go to **Leads**, open **Home
  Insight**, press **Upload borrowers** and drop the file in.
path: [Leads, Home Insight, Upload borrowers]
shots:
  - id: rallyroo.upload.needs-attention
  - id: rallyroo.upload.choose-file
related:
  - upload-your-past-borrowers
  - a-homeowners-page-shows-no-value-or-a-number-is-missing
shortLink: fix-upload
---

## What you see

A red message shows when you drop in your file, or the upload stops after you press **Execute**.

## Likely causes, in order

1. The file isn't a .csv file.
2. The first row has no column names.
3. There's no column for a name, an email or a phone number.
4. The file is over 10 MB, or has more than 10,000 people.
5. The upload stopped partway.

## Fix it

:::step{title="If it stopped partway, press Retry" shot="rallyroo.upload.needs-attention"}
<!-- No goTo in these steps: the upload screens are in another app. -->
If you see **Retry**, press that first. Nothing is saved twice. The line under **Import needs attention** or **Import didn't start** tells you how many people are saved, or that we couldn't check. Upload a new file only if you need to fix the file.
:::

:::step{title="Save your list as a .csv file" shot="rallyroo.upload.choose-file"}
Open your list in your spreadsheet app and save it as a .csv file. Do this even if the screen says it takes .xlsx files.
:::

:::step{title="Check the first row"}
The first row needs column names, like first name, last name, email, phone, address, city, state, zip, county and parcel number. Each person goes on their own row below. Give every home its street address, city, state and ZIP. County and parcel number are the surest way to find a home's county value. In Utah and Florida, if we don't have both, we can use the full street address. In Idaho, we need both the county and the parcel number for a county value.
:::

:::step{title="Upload it again" shot="rallyroo.upload.choose-file"}
Give each person an email or a phone number, so we can tell who is already in your list. Then go to **Leads**, open **Home Insight** and press **Upload borrowers**. Drop the file in.
:::

## What each message means

| Message | What to do |
|---|---|
| "Please select an upload type first." | Press **Past Client Book**, then drop the file in again. |
| "Please upload a .csv or .xlsx file" | Save your list as a .csv file. |
| "File too large. Maximum 10MB." | Split the list into smaller files, each 10 MB or less. |
| "Error: Maximum 10,000 leads per upload" | Split the list into files of 10,000 people or fewer. |
| "Could not read this CSV." | Save it as a .csv file again from your spreadsheet app. |
| "No rows found." | Add column names in the first row, with people under them. |
| "No valid leads found." | Name at least one column first name, email or phone. If the file is .xlsx, save it as .csv. |
| "Failed to read file" | Drop the file in again. |

## More about this

:::callout{kind="good-to-know"}
- You can close the window after you press **Execute**. The upload keeps going.
- If a box asks what should happen to some leads when you untick a row, press **Cancel** and leave the row ticked.
- If some columns were not recognized, those columns are left out.
- If it still doesn't work, message us and tell us what the message says.
:::
