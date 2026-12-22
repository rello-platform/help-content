---
# FACTS-PFP-HELP-261209 §4.3 FAQ row 1. Checked at PathfinderPro origin/main 1fc4004b. FACTS-vs-code: FACTS says
# "Every screen saves as you go"; the code has Save buttons on My Rates, Compliance and the Check Your Rate address and
# apply-now link, so the answer names both kinds.
# Saves by itself: email-signature/SignatureEditor.tsx:967-984 (status: Saving… / saved), the words "All changes saved"
# are rello-ui v2.62.0 BuilderTopCard.tsx:152 (PFP package.json:57 pins v2.62.0); check-your-rate/CheckYourRateEditor.tsx:5
# ("Every change autosaves after 500 ms"). Has a button: rates/my-rates-simple/AssumedBorrowerCard.tsx:527 ("Save
# borrower"), settings/compliance/ComplianceSettingsForm.tsx:442 ("Save your licensing"), check-your-rate/AddressBox.tsx:179-181
# and PageAddressField.tsx:127 ("Save", the web address), check-your-rate/ApplyLinkField.tsx:161-163 ("Save", apply-now link).
# R-47: a Check Your Rate Team member's sample borrower saves to their own login (MyRatesSimple.tsx:56-59: only the
# lender cards are the owner's).
# HA-1077 (audit 32): the three drafts in the page editor, AddressBox.tsx:176, ApplyLinkField.tsx:161, PageAddressField.tsx:113.
title: Do I need to press Save?
type: faq
topic: account-settings
plans: [all]
routes: [/dashboard/email-signature, /dashboard/check-your-rate, /dashboard/rates]
audience: everyone
lastChecked: "2026-12-22"
checkedAt: "2c7e09bb"
quickAnswer: >-
  Not on Email Signature, except for a photo or logo: press **Save** in its window. Most of the Check Your Rate page
  editor saves by itself too. But your web address, your apply-now link and an extra page's address each have their
  own **Save** button. So do other forms, like **Save borrower** on My Rates.
related:
  - create-and-design-your-email-signature
  - set-the-sample-borrower-behind-your-rates
  - put-your-check-your-rate-page-live-and-share-it
  - update-your-profile
shortLink: faq-save
---

## More

- On Email Signature, the top of the editor says **All changes saved** once your change is in. A new photo or logo is lost if you close its window without pressing **Save**. See [[create-and-design-your-email-signature]].
- In the Check Your Rate page editor, press **Save** after you type a web address, an **Apply-now link** or an extra page's address. If you leave without pressing it, the change is lost.
- On Check Your Rate Team, a loan officer saves their own sample borrower the same way.
