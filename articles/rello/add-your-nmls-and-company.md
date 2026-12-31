---
# FACTS-RELLO-HELP-261222 HI.6 19 (HI.2 a). Serves full Rallyroo too, so it names no plan and no role. Checked at Rello
# origin/main 9920c58fa: settings/my-profile/profile/page.tsx:1500-1660 (Business & Licensing, Save at the top, the check
# box that saves at once, Mortgage Company, Company NMLS #, Your NMLS #, Compliance display, MLO Licensed States).
# Prompt 468, read at Rello c4059b64: sign-up checks the MLO box for a loan officer's own account, not for a broker's or an
# agent's (src/lib/billing/tenant-create-core.ts:336-343); pressing an already checked box asks first (settings/my-profile/profile/
# page.tsx:1081, :337 the question, :349 Cancel). Words ruled by the Rallyroo KA, 12-24 02:30Z. The rest was not re-read.
title: Add your NMLS number and company
type: how-to
topic: get-set-up
plans: [all]
routes: [/settings/my-profile/profile]
audience: everyone
lastChecked: "2026-12-24"
checkedAt: "c4059b64"
quickAnswer: >-
  Go to **Settings**, **My Profile**, **Business**. Make sure **Mortgage Loan Officer (MLO)** is checked. Fill in your
  company's name, its NMLS number and your own NMLS number. Then click **Save** at the top.
path: [Settings, My Profile, Business]
shots:
  - id: rallyroo.profile.business-tab
  - id: rallyroo.profile.business
video:
  src: add-your-nmls-and-company.mp4
  captions: add-your-nmls-and-company.vtt
  poster: add-your-nmls-and-company.webp
  phone:
    src: add-your-nmls-and-company-phone.mp4
    poster: add-your-nmls-and-company-phone.webp
    madeFrom: "ad22c97e"
  chapters:
    - { id: open-the-business-tab, title: "Open the Business tab", startSeconds: 0 }
    - { id: make-sure-your-license-is-ticked, title: "Make sure your license is checked", startSeconds: 8 }
    - { id: fill-in-your-company-and-numbers, title: "Fill in your company and numbers", startSeconds: 21 }
    - { id: add-the-states-you-lend-in, title: "Add the states you lend in", startSeconds: 33 }
    - { id: press-save, title: "Click Save", startSeconds: 43 }
related:
  - sign-in-with-an-email-link
shortLink: add-nmls
---

:::callout{kind="before-you-start"}
- Have your own {{term:NMLS number}} and your company's. They are two different numbers.
:::

## Steps

:::step{title="Open the Business tab" shot="rallyroo.profile.business-tab" goTo="/settings/my-profile/profile?tab=business" guide="tab:profile-business"}
Open **Settings** in the menu, then **My Profile**, then the **Business** tab.
:::

:::step{title="Make sure your license is checked" shot="rallyroo.profile.business" goTo="/settings/my-profile/profile?tab=business" guide="tab:profile-business"}
Under **What licenses do you hold?**, make sure **Mortgage Loan Officer (MLO)** is checked. If it already is, leave it. If it isn't, check the box. Red notes may show until you fill in the boxes below it.
:::

:::step{title="Fill in your company and numbers" shot="rallyroo.profile.business" goTo="/settings/my-profile/profile?tab=business" guide="section:profile-licensing"}
Fill in **Mortgage Company**, **Company NMLS #** and **Your NMLS #**. **Compliance display** shows how they'll look together.
:::

:::step{title="Add the states you lend in" shot="rallyroo.profile.business" goTo="/settings/my-profile/profile?tab=business" guide="section:profile-licensing"}
In **MLO Licensed States**, type a state's two letters and press Enter. Do that for each state.
:::

:::step{title="Click Save" shot="rallyroo.profile.business" goTo="/settings/my-profile/profile?tab=business" guide="tab:profile-business"}
Go back to the top of the tab and click **Save**. It says **Saved**.
:::

## More about this

:::callout{kind="good-to-know"}
- Your NMLS number is the same in every state.
- If you also have a real estate license, you can check **Real Estate Agent** too.
:::

:::callout{kind="troubleshooting"}
### I can't click Save.
Something under **Brokerage & disclosures** has a mistake, like a state that isn't two letters. Look for the red note there, and fix that first.

### I clicked Save and it didn't save.
**Mortgage Company** or **Company NMLS #** is empty. Look for the red note under the box, fill it in and click **Save** again.

### It asks "Remove your Mortgage (MLO) license?"
The box was already checked, and clicking it asks to take the license off. Click **Cancel**. Nothing changes.
:::
