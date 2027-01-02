---
# FACTS-PFP-HELP-261209 §4.1 H-23. Labels checked at PathfinderPro origin/main 3648dc36
# (settings/compliance/page.tsx, ComplianceSettingsForm.tsx, compliance-words.ts; setup-guide/pfp-steps.ts:60-75 and
# :129-145, where Settings has no Compliance link and the way there is Get Started; readiness.ts:4-8). The Identity form
# is another app's form framed inside PathfinderPro: its labels are not in PathfinderPro code, so this article names
# only the Get Started step and its coach line.
# HA-366 (R-51): the visible legend is "Licensed states" (settings/compliance/ComplianceSettingsForm.tsx:395 @ 1fc4004b);
# "Licensed US states" is only the group's aria-label (:408).
# Checked again at c83804f2 (prompt 328): the state wording follows State advertising disclosures (Home Scout IdentityEditorClient.tsx:764-790), not the licensed states.
# Second read (328 amended), PathfinderPro 2c7e09bb: Home Scout 1faa1ddb IdentityEditorClient.tsx:598-637.
# Second read (328 amended), PathfinderPro 2c7e09bb: on a team, only the owner can change the company NMLS
# (Home Scout 1faa1ddb IdentityEditorClient.tsx:437, :717-725).
# HA-1320 (audit 40): the company NMLS is the account owner's on every plan (Home Scout IdentityEditorClient.tsx:437, :718-723;
# identity-service.ts:399-404), and so is the company's logo (identity-caller.ts:65-69, identity-service.ts:534).
# Prompt 647: the link's words differ by where PathfinderPro is opened: src/lib/gateway/identity-editor-link.ts:61-67 @ f4d7072e.
title: Save your NMLS and licensed states
type: how-to
topic: account-settings
plans: [signature, rates, check-your-rate, check-your-rate-team]
routes: [/dashboard/settings/compliance, /dashboard/setup/identity]
audience: everyone
lastChecked: "2027-01-01"
checkedAt: "f4d7072e"
quickAnswer: >-
  On **Get Started** (**Setup guide** on Full PathfinderPro), open **Add your Licensing Info and Logo** to save your
  NMLS number. The account owner adds the company NMLS number and logo there too. Then open **Confirm your licensed states**, type your **Individual NMLS ID**, check the boxes for your states and click **Save your licensing**.
path: [Confirm your licensed states, Compliance, Save your licensing]
shots:
  - id: pfp.setup.identity
  - id: pfp.setup.identity-nmls
  - id: pfp.setup.identity-logo
  - id: pfp.settings.compliance
  - id: pfp.settings.compliance-save
video:
  src: save-your-nmls-and-licensed-states.mp4
  captions: save-your-nmls-and-licensed-states.vtt
  poster: save-your-nmls-and-licensed-states.webp
  phone:
    src: save-your-nmls-and-licensed-states-phone.mp4
    poster: save-your-nmls-and-licensed-states-phone.webp
    madeFrom: "7797ff50"
  chapters:
    - id: add-your-licensing-info
      title: "Add your licensing info"
      startSeconds: 0
    - id: open-your-licensed-states
      title: "Open your licensed states"
      startSeconds: 30
    - id: type-your-nmls-id
      title: "Type your NMLS ID"
      startSeconds: 38
    - id: tick-your-states
      title: "Check the boxes for your states"
      startSeconds: 45
    - id: save
      title: "Save"
      startSeconds: 52
related:
  - get-started-with-rates
  - get-started-with-check-your-rate
  - get-started-with-signature
  - update-your-profile
shortLink: nmls
---

:::callout{kind="before-you-start"}
- Have your personal NMLS number, your company's NMLS number and the list of states you're licensed in.
:::

## Steps

:::step{title="Add your licensing info" shot="pfp.setup.identity-nmls" goTo="/dashboard/setup/identity" guide="section:identity"}
Click your name, photo or initials in the top right corner and choose **Get Started** (**Setup guide** on {{term:Full PathfinderPro}}). Open **Add your Licensing Info and Logo**. On {{term:Full PathfinderPro}}, it opens **Licensing & contact**. Add your personal NMLS number. If you own the account, add your company NMLS number and your logo too. If you don't, ask the owner to add or correct them. Then click **Save changes**.

::figure{image="pfp.setup.identity-logo"}

::figure{image="pfp.setup.identity"}
:::

:::step{title="Open your licensed states" shot="pfp.settings.compliance" goTo="/dashboard/settings/compliance" guide="section:compliance"}
Back on **Get Started** (**Setup guide** on {{term:Full PathfinderPro}}), open **Confirm your licensed states**. The **Compliance** page opens.
:::

:::step{title="Type your NMLS ID" shot="pfp.settings.compliance" goTo="/dashboard/settings/compliance" guide="section:compliance"}
Under **Your licensing**, type your number in **Individual NMLS ID**.
:::

:::step{title="Check the boxes for your states" shot="pfp.settings.compliance" goTo="/dashboard/settings/compliance" guide="section:compliance"}
Under **Licensed states**, check the box for every state you're licensed in.
:::

:::step{title="Save" shot="pfp.settings.compliance-save" goTo="/dashboard/settings/compliance" guide="section:compliance"}
Click **Save your licensing**. It says **Saved. Your licensing is up to date.**
:::

## More about this

:::callout{kind="good-to-know"}
- Quotes work in every state, whichever states' boxes you check.
- Illinois, Texas, New York, Utah and Idaho ask for extra wording in ads. Turn on each one you advertise in under **State advertising disclosures**, in **Add your Licensing Info and Logo**. Fill in anything its line says it needs, then click **Save changes**. See [[turn-on-a-states-advertising-wording]].
- Your personal NMLS number is needed before your Check Your Rate page can go live.
- The **Compliance** page also has **Company compliance settings**. Only the company's owner account can change them.
:::

:::callout{kind="troubleshooting"}
### I can't find Compliance in Settings.
It isn't there. Open it from **Get Started** (**Setup guide** on {{term:Full PathfinderPro}}), on the **Confirm your licensed states** row.

### It says my licensing wasn't saved.
Click **Save your licensing** again.
:::
