---
# FACTS-PFP-HELP-261209 §4.1 H-13 (§2C Go Live, "Use your own domain"). Labels checked at PathfinderPro origin/main
# 3648dc36 (CustomDomainPanel.tsx, domain-view.ts, custom-domain.ts). The domain step is outside the app: no goTo.
# Second read (328 amended), PathfinderPro 2c7e09bb: the owner's screen adds a domain to the owner's own page only
# (CustomDomainPanel.tsx:106, :184; api/check-your-rate/domain/_shared.ts:55-58).
title: Connect your own domain to Check Your Rate
type: how-to
topic: check-your-rate
plans: [check-your-rate, check-your-rate-team]
routes: [/dashboard/check-your-rate, /dashboard/check-your-rate?tab=live]
audience: owner
lastChecked: "2026-12-22"
checkedAt: "2c7e09bb"
quickAnswer: >-
  On **Go Live**, under **Use your own domain**, type a subdomain like rates.yourcompany.com and click **Add domain**.
  Then add one CNAME record where your domain's DNS is managed. Only your company's owner account can add a domain.
path: [Your name, Check Your Rate, Go Live, Use your own domain]
shots:
  - id: pfp.cyr.pages-list
  - id: pfp.cyr.domain-add
  - id: pfp.cyr.domain-status
video:
  src: connect-your-own-domain-to-check-your-rate.mp4
  captions: connect-your-own-domain-to-check-your-rate.vtt
  poster: connect-your-own-domain-to-check-your-rate.webp
  phone:
    src: connect-your-own-domain-to-check-your-rate-phone.mp4
    poster: connect-your-own-domain-to-check-your-rate-phone.webp
    madeFrom: "68f57676"
  chapters:
    - id: open-your-main-page
      title: "Open your main page"
      startSeconds: 0
    - id: go-to-go-live
      title: "Go to Go Live"
      startSeconds: 11
    - id: add-your-domain
      title: "Add your domain"
      startSeconds: 19
    - id: add-the-cname-record
      title: "Add the CNAME record"
      startSeconds: 29
    - id: wait-for-live
      title: "Wait for Live"
      startSeconds: 43
related:
  - put-your-check-your-rate-page-live-and-share-it
  - add-another-check-your-rate-page
  - get-started-with-check-your-rate
shortLink: cyr-domain
---

:::callout{kind="before-you-start"}
- Use a subdomain of your own website, like rates.yourcompany.com. A bare domain like yourcompany.com isn't supported.
- Know where your domain's {{term:DNS}} is managed, and have that sign-in. DNS is your domain's settings: they tell the internet where your domain points. They are often kept by the company you bought the domain from.
- Save your main page first. Any change saves it.
:::

## Steps

:::step{title="Open your main page" shot="pfp.cyr.pages-list" goTo="/dashboard/check-your-rate" guide="section:check-your-rate"}
Click your name, photo or initials in the top right corner and choose **Check Your Rate**. If you see your list of pages, click **Edit** on your main page.
:::

:::step{title="Go to Go Live" shot="pfp.cyr.domain-add" goTo="/dashboard/check-your-rate" guide="section:check-your-rate"}
Click the **Go Live** step. Under **Share it**, find **Use your own domain**.
:::

:::step{title="Add your domain" goTo="/dashboard/check-your-rate" guide="section:check-your-rate"}
In **Your domain**, type your subdomain, like rates.yourcompany.com. Click **Add domain**.
:::

:::step{title="Add the CNAME record"}
Sign in where your domain's DNS is managed. Add a record with Type **CNAME**, the **Name** shown on Go Live, and Target **domains.pathfinder-pro.app**. Save it.
:::

:::step{title="Wait for Live" shot="pfp.cyr.domain-status" goTo="/dashboard/check-your-rate" guide="section:check-your-rate"}
Back on **Go Live**, watch the status. It goes from **Waiting for your DNS record** to **Securing your domain**, then **Live**. We check for you. To check sooner, click **Check now**.
:::

## More about this

:::callout{kind="good-to-know"}
- The **Name** is the first part of your subdomain. For rates.yourcompany.com, it is rates.
- It can take a few minutes to a few hours.
- Your own domain is included with Check Your Rate.
- Your page keeps working at your pathfinder-pro.app address too.
- Your other pages answer on your domain too, at /check-your-rate/ and the page name.
- To stop using your domain, click **Remove**, then **Remove domain**. Your page stops answering on it right away.
:::

:::callout{kind="troubleshooting"}
### I can't type a domain.
Only your company's owner account can add one, and it goes on the owner's own page. On Check Your Rate Team, a loan officer's page can't have its own domain yet.

### It says a bare domain isn't supported.
Use a subdomain, like rates.yourcompany.com.

### It says "Not pointing at us any more".
Your CNAME record changed or was deleted. Check the Name and Target, then click **Check now**.

### It says the domain was removed.
Click **Add it again**.

### It says the domain is blocked.
Contact us.
:::
