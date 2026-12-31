---
# FACTS-PFP-HELP-261209 §4.1 H-12 (§2C Screen 2). Labels checked at PathfinderPro origin/main 3648dc36.
# plans: the two Check Your Rate plans; Signature and Rates get it only with the add-on, said in the text (R-20 item 2).
# HA-361 (R-51): empty Logo = follow settings: check-your-rate/editor-rules.ts:72-88 (logoInUse, logoToSave) @ 1fc4004b;
# settings logo = the officer's brand logo, else the company's (settings-logo.ts:1-18); team: company look first
# (CheckYourRateEditor.tsx:1064-1065, company-look.ts:66-77); company name only when there is no settings logo (:2402-2404);
# "From your settings" :2406.
# HA-1077 (audit 32): said of the Titles & Paragraph and Style steps only; three other boxes in the editor have a Save button.
# Second read (328 amended), PathfinderPro 2c7e09bb: the trial is given once (gateway/cyr-addon/service.ts:15-20, :127).
title: Change how your Check Your Rate page looks
type: how-to
topic: check-your-rate
plans: [check-your-rate, check-your-rate-team]
routes: [/dashboard/check-your-rate, /dashboard/check-your-rate?tab=words, /dashboard/check-your-rate?tab=style]
audience: everyone
lastChecked: "2026-12-22"
checkedAt: "2c7e09bb"
quickAnswer: >-
  Open your page in the editor. Change the words on **Titles & Paragraph**. Change the logo, colors, fonts and header
  links on **Style**. These changes save as you go and reach your live page in about a minute.
path: [Your name, Check Your Rate, Edit, Style]
shots:
  - id: pfp.cyr.pages-list
  - id: pfp.cyr.editor-words
  - id: pfp.cyr.style-logo
  - id: pfp.cyr.style-colors
  - id: pfp.cyr.style-fonts
  - id: pfp.cyr.style-header-links
  - id: pfp.cyr.editor-preview
video:
  src: change-how-your-check-your-rate-page-looks.mp4
  captions: change-how-your-check-your-rate-page-looks.vtt
  poster: change-how-your-check-your-rate-page-looks.webp
  phone:
    src: change-how-your-check-your-rate-page-looks-phone.mp4
    poster: change-how-your-check-your-rate-page-looks-phone.webp
    madeFrom: "9673732f"
  chapters:
    - id: open-your-page
      title: "Open your page"
      startSeconds: 0
    - id: change-the-words
      title: "Change the words"
      startSeconds: 11
    - id: add-your-logo
      title: "Add your logo"
      startSeconds: 26
    - id: pick-your-colors
      title: "Pick your colors"
      startSeconds: 54
    - id: pick-your-fonts
      title: "Pick your fonts"
      startSeconds: 64
    - id: add-header-links
      title: "Add header links"
      startSeconds: 71
    - id: check-how-it-looks
      title: "Check how it looks"
      startSeconds: 84
related:
  - put-your-check-your-rate-page-live-and-share-it
  - add-another-check-your-rate-page
  - set-your-company-look-for-every-officers-page
  - get-started-with-check-your-rate
shortLink: cyr-look
---

:::callout{kind="before-you-start"}
- Put your logo online first. The **Logo** box takes a web address that starts with https://, not a file.
- On the {{plan:signature}} or {{plan:rates}} plan, add Check Your Rate first. You get a free trial the first time you add it. See [[start-a-check-your-rate-free-trial-on-signature-or-rates]].
:::

## Steps

:::step{title="Open your page" shot="pfp.cyr.pages-list" goTo="/dashboard/check-your-rate" guide="section:check-your-rate"}
Click your name, photo or initials in the top right corner and choose **Check Your Rate**. If you see your list of pages, click **Edit** on the page you want to change.
:::

:::step{title="Change the words" shot="pfp.cyr.editor-words" goTo="/dashboard/check-your-rate" guide="section:check-your-rate"}
Click the **Titles & Paragraph** step. Type in **Title**, **Top paragraph**, **Card title** or **Card wording**. Under **Progress bar**, pick how borrowers see how far along they are.
:::

:::step{title="Add your logo" shot="pfp.cyr.style-logo" goTo="/dashboard/check-your-rate" guide="section:check-your-rate"}
Click the **Style** step. In **Logo**, type the web address of your logo.

If you leave it empty, the page uses the logo from your settings, if you have one. The box then shows that address and says "From your settings". On {{plan:check-your-rate-team}}, the company look's logo comes first. With no logo anywhere, the page shows your company name.
:::

:::step{title="Pick your colors" shot="pfp.cyr.style-colors" goTo="/dashboard/check-your-rate" guide="section:check-your-rate"}
Under **Main color**, click a color or type a color code, like #1E3A8A. Set **Accent color** and **Button color** the same way.
:::

:::step{title="Pick your fonts" shot="pfp.cyr.style-fonts" goTo="/dashboard/check-your-rate" guide="section:check-your-rate"}
Choose a **Heading font** and a **Body font**.
:::

:::step{title="Add header links" shot="pfp.cyr.style-header-links" goTo="/dashboard/check-your-rate" guide="section:check-your-rate"}
Under **Header links**, click **+ Add link**. Type a label, like About, and the web address it opens. You can add up to 6.
:::

:::step{title="Check how it looks" shot="pfp.cyr.editor-preview" goTo="/dashboard/check-your-rate" guide="section:check-your-rate"}
Look at **Live preview** as you work. Your changes reach your live page in about a minute.
:::

## More about this

:::callout{kind="good-to-know"}
- What you change on these two steps saves as you go. They have no Save button.
- **Put back the original** under a box brings back its starting words.
- **Style** also has **Card graphics** and **Corner radius**.
- If white text is hard to read on your main color, the editor says so under the colors. Pick a darker color.
- On {{plan:check-your-rate-team}}, your page starts from the company look. Click **Use company look** to drop this page's own logo, colors and fonts. See [[set-your-company-look-for-every-officers-page]].
:::

:::callout{kind="tip"}
- Each page has its own look. To try a new look without touching your main page, make a copy first. See [[add-another-check-your-rate-page]].
:::

:::callout{kind="troubleshooting"}
### My logo doesn't show.
Check that the address starts with https:// and opens your picture. Use a PNG or SVG at least 200 px wide.

### My change doesn't show on my live page.
Wait about a minute, then reload your page.
:::
