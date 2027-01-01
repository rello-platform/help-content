---
# Prompt 356. Read at Home Scout ba00ef20. Section D 6 of a1-328's FRESHNESS-LIST.
# components/admin/identity/IdentityEditorClient.tsx:73-84 (each state's line), :596-640 (the Ready and needs lines), :764-906 (the card, the
# boxes, Save changes). What each state needs: lib/rate-surface.ts:334-405. Which reader sees it: lib/geo-state-resolver.ts:284-375 (one state on
# = everyone; more than one = the reader's own state). The email signature has its own Legal wording (PathfinderPro signature-rules.ts:598-).
# Prompt 394, PathfinderPro 8e550d47: Check Your Rate quotes print it since 2026-12-22 (check-your-rate 359a09f6 src/ui/state-wording.js:48-54,
# pair-results.js:427, results.js:193, rate-watch.js:137, :175; Home Scout c22accb3 find-your-rate/scenario-card.ts:380-384). Which state on a quote:
# the home's, on every page, also when one state is on (check-your-rate 96269134, #169, live 2026-12-23 12:32Z: src/quote-handler.js
# cardQueryFor sends siteState null and pin=property; src/rate-watch-handler.js re-prices with no state). The dates below: the
# PathfinderPro files cited here are unchanged 8e550d47..03dafda1; the Home Scout lines were not read again.
# Texas: the page footer's own notice (profile.js:243-247) is hidden while the Texas wording shows (state-wording.js:17, :53).
# Ready = the required details are filled in (IdentityEditorClient.tsx:598-606, as typed); quotes use the saved details, Home Scout 5fc6c4f8 rate-surface.ts:443-446; a state can be on and saved without it (IdentityEditorClient.tsx:468-483).
# No goTo on any step: Full can read this guide, and /dashboard/setup/identity sends Full to Upgrade (route-map.ts:191). The button can't differ by plan (help/client/take-me-there.ts).
# AUDIT 40 HA-1251: Full has no Get Started page (PathfinderPro gateway/route-map.ts:191-196); its editor is Home Scout's Licensing & contact (gateway/identity-editor-link.ts:9-16, Home Scout AdminShell.tsx:51).
# Prompt 647: the link's words differ by where PathfinderPro is opened: src/lib/gateway/identity-editor-link.ts:61-67 @ f4d7072e.
title: Turn on a state's advertising wording
type: how-to
topic: account-settings
plans: [all]
routes: [/dashboard/setup/identity]
audience: everyone
lastChecked: "2027-01-01"
checkedAt: "f4d7072e"
quickAnswer: >-
  On Signature, Rates, Check Your Rate and Check Your Rate Team, open **Get Started**, then **Add your Licensing Info and
  Logo**. On Full PathfinderPro, open **Licensing & contact**. Under **State advertising disclosures**,
  check the box for the state and fill in what it asks for. When its line starts with **Ready**, click **Save changes**.
path: [State advertising disclosures, Save changes]
shots:
  - id: pfp.setup.state-disclosures
  - id: pfp.setup.state-disclosures-boxes
  - id: pfp.setup.state-disclosure-open
video:
  src: turn-on-a-states-advertising-wording.mp4
  captions: turn-on-a-states-advertising-wording.vtt
  poster: turn-on-a-states-advertising-wording.webp
  phone:
    src: turn-on-a-states-advertising-wording-phone.mp4
    poster: turn-on-a-states-advertising-wording-phone.webp
    madeFrom: "f3c6c5b3"
  chapters:
    - { id: open-your-licensing-page, title: "Open your licensing page", startSeconds: 0 }
    - { id: tick-the-state, title: "Check the box for your state", startSeconds: 19 }
    - { id: fill-in-what-it-asks-for, title: "Fill in what it asks for", startSeconds: 36 }
    - { id: read-the-wording, title: "Read the wording", startSeconds: 47 }
    - { id: save, title: "Save", startSeconds: 60 }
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
On {{plan:signature}}, {{plan:rates}}, {{plan:check-your-rate}} and {{plan:check-your-rate-team}}, click your name, photo or initials in the top right corner and choose **Get Started**. Open **Add your Licensing Info and Logo**. On {{term:Full PathfinderPro}}, open **Licensing & contact** instead. Scroll to **State advertising disclosures**.
:::

:::step{title="Check the box for your state" shot="pfp.setup.state-disclosures-boxes"}
Check the box for each state where you advertise to borrowers. Only Illinois, Texas, New York, Utah and Idaho are listed. For New York, also choose **Mortgage broker** or **Mortgage banker** under **New York license type**.

::figure{image="pfp.setup.state-disclosures"}
:::

:::step{title="Fill in what it asks for" shot="pfp.setup.state-disclosure-open"}
Read the line under the state. If it says the state **needs** something, fill that in. Boxes marked optional can stay blank.
:::

:::step{title="Read the wording" shot="pfp.setup.state-disclosure-open"}
Click **See the wording**. It shows the words with your details in them. A part in [brackets] is still missing. You can't change the legal words, only your details.
:::

:::step{title="Save" shot="pfp.setup.state-disclosure-open"}
When the state's line starts with **Ready**, click **Save changes**.
:::

## More about this

:::callout{kind="good-to-know"}
- **On your website rates:** if one state is on, visitors anywhere can see its wording. If more than one is on, a visitor can see only the wording for the state they're in.
- **On your Check Your Rate page:** a quote can show a state's wording only when that state's line says **Ready** and you've saved your changes. Only the state the home is in counts. If that state is off or still needs details, the quote shows its prices with no state wording. The wording shows once, in the small print below the prices.
- **On Rate Watch:** the page your borrowers open from a Rate Watch email can show the wording too.
- **If Texas is on:** the Texas wording says where to find the Texas complaint notice. When a quote doesn't show that wording, or there's no quote yet, the bottom of your Check Your Rate page says it instead.
- This doesn't change where you can lend or which states get quotes.
- Your email signature has its own legal wording. See [[change-the-legal-wording-on-your-signature]].
- Each loan officer with a login does this for their own rates.
- To turn a state off, uncheck it and click **Save changes**.
- We can't tell you which rules apply to you. Ask your compliance person if you're not sure.
:::

:::callout{kind="troubleshooting"}
### A state is checked, but its wording doesn't show.
Read the state's line. If something is missing, the wording can't show. Fill it in and click **Save changes**.

### I can't change the company NMLS number or the legal entity name.
On a team, only the account owner can. Ask them to fill it in.
:::
