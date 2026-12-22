---
# Prompt 356. Read at Home Scout ba00ef20. Section D 6 of a1-328's FRESHNESS-LIST.
# components/admin/identity/IdentityEditorClient.tsx:73-84 (each state's line), :596-640 (the Ready and needs lines), :764-906 (the card, the
# boxes, Save changes). What each state needs: lib/rate-surface.ts:334-405. Which reader sees it: lib/geo-state-resolver.ts:284-375 (one state on
# = everyone; more than one = the reader's own state). The email signature has its own Legal wording (PathfinderPro signature-rules.ts:598-).
# Check Your Rate quotes print none of it: Home Scout sends it (api/public/scenario/route.ts:336-347), but its card (find-your-rate/scenario-card.ts,
# recommendation-card-html.ts:148) and check-your-rate f22c7230 (0 files name stateBlock) never read it. Filed as DISCOVERED-HS; if fixed, change this guide.
# No goTo on any step: Full can read this guide, and /dashboard/setup/identity sends Full to Upgrade (route-map.ts:191). The button can't differ by plan (help/client/take-me-there.ts).
# AUDIT 40 HA-1251: Full has no Get Started page (PathfinderPro gateway/route-map.ts:191-196); its editor is Home Scout's Licensing & contact (gateway/identity-editor-link.ts:9-16, Home Scout AdminShell.tsx:51).
title: Turn on a state's advertising wording
type: how-to
topic: account-settings
plans: [all]
routes: [/dashboard/setup/identity]
audience: everyone
lastChecked: "2026-12-22"
checkedAt: "6d75a9ae"
quickAnswer: >-
  On Signature, Rates, Check Your Rate and Check Your Rate Team, open **Get Started**, then **Add your Licensing Info and
  Logo**. On Full PathfinderPro, open **Licensing & contact** in Home Scout. Under **State advertising disclosures**,
  tick the state and fill in what it asks for. When its line starts with **Ready**, press **Save changes**.
path: [State advertising disclosures, Save changes]
shots:
  - id: pfp.setup.state-disclosures
  - id: pfp.setup.state-disclosure-open
video: coming-soon
related:
  - save-your-nmls-and-licensed-states
  - can-i-show-rates-in-states-im-not-licensed-in
  - change-the-legal-wording-on-your-signature
shortLink: state-wording
---

:::callout{kind="before-you-start"}
- Your NMLS number and your company's NMLS number go in first, under **Licensing** at the top of the same page.
- **Texas:** have the web address of your page with the Texas consumer complaint notice.
- **New York:** know if you're a mortgage broker or a mortgage banker, and have an office address.
- **Utah and Idaho:** have your company's registered legal name. It goes in **Legal entity name**, under **Licensing**.
- **Illinois:** there's usually nothing more to fill in.
:::

## Steps

:::step{title="Open your licensing page" shot="pfp.setup.state-disclosures"}
On {{plan:signature}}, {{plan:rates}}, {{plan:check-your-rate}} and {{plan:check-your-rate-team}}, click your name in the top right corner and choose **Get Started**. Open **Add your Licensing Info and Logo**. On {{term:Full PathfinderPro}}, open **Licensing & contact** in Home Scout instead. Scroll to **State advertising disclosures**.
:::

:::step{title="Tick the state" shot="pfp.setup.state-disclosures"}
Tick each state where you advertise to borrowers. Only Illinois, Texas, New York, Utah and Idaho are listed. For New York, also choose **Mortgage broker** or **Mortgage banker** under **New York license type**.
:::

:::step{title="Fill in what it asks for" shot="pfp.setup.state-disclosure-open"}
Read the line under the state. If it says the state **needs** something, fill that in. Boxes marked optional can stay blank.
:::

:::step{title="Read the wording" shot="pfp.setup.state-disclosure-open"}
Press **See the wording**. It shows the words with your details in them. A part in [brackets] is still missing. You can't change the legal words, only your details.
:::

:::step{title="Save" shot="pfp.setup.state-disclosure-open"}
When the state's line starts with **Ready**, press **Save changes**.
:::

## More about this

:::callout{kind="good-to-know"}
- **On your website rates:** if one state is on, visitors anywhere can see its wording. If more than one is on, a visitor can see only the wording for the state they're in.
- **On your Check Your Rate page:** quotes don't show this wording today. If Texas is on, the bottom of the page says where to find the Texas complaint notice. If your state needs it there, ask your compliance person what to do.
- This doesn't change where you can lend or which states get quotes.
- Your email signature has its own legal wording. See [[change-the-legal-wording-on-your-signature]].
- Each loan officer with a login does this for their own rates.
- To turn a state off, untick it and press **Save changes**.
- We can't tell you which rules apply to you. Ask your compliance person if you're not sure.
:::

:::callout{kind="troubleshooting"}
### A state is ticked, but its wording doesn't show.
Read the state's line. If something is missing, the wording can't show. Fill it in and press **Save changes**.

### I can't change the company NMLS number or the legal entity name.
On a team, only the account owner can. Ask them to fill it in.
:::
