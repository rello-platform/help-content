---
# FACTS-RELLO-HELP-261222 HI.6 20. Checked at Rello 7a14fc7d: settings/my-profile/profile/page.tsx:1379-1392 (Profile Photo,
# its own save), components/ui/ImageUploadField.tsx (file types, 5 MB, Crop image, Zoom, Save, Change image, Remove, the errors).
# FACTS says "then save the card too": the photo saves by itself. Same screen on every plan.
title: Add your photo
type: how-to
topic: get-set-up
plans: [all]
routes: [/settings/my-profile/profile]
audience: everyone
lastChecked: "2026-12-22"
checkedAt: "7a14fc7d"
quickAnswer: >-
  Go to **Settings**, then **My Profile**, then the **Profile** tab. Under **Profile Photo**, choose a photo of you. Crop
  it and click **Save**. That saves your photo.
path: [Settings, My Profile, Profile]
shots:
  - id: rallyroo.profile.photo
  - id: rallyroo.profile.photo-crop
video:
  src: add-your-photo.mp4
  captions: add-your-photo.vtt
  poster: add-your-photo.webp
  phone:
    src: add-your-photo-phone.mp4
    poster: add-your-photo-phone.webp
    madeFrom: "4b6f1268"
  chapters:
    - { id: open-your-profile, title: "Open your profile", startSeconds: 0 }
    - { id: choose-your-photo, title: "Choose your photo", startSeconds: 9 }
    - { id: crop-it-and-save, title: "Crop it and save", startSeconds: 15 }
related:
  - add-your-logo
  - add-your-nmls-and-company
shortLink: add-photo
---

:::callout{kind="before-you-start"}
- Pick a photo that is a JPG, PNG or WebP file, up to 5 MB. A photo at least 400 pixels wide and 400 tall looks best.
:::

## Steps

:::step{title="Open your profile" shot="rallyroo.profile.photo" goTo="/settings/my-profile/profile" guide="section:profile-photo"}
Open **Settings** in the menu, then **My Profile**, then the **Profile** tab. Find **Profile Photo**.
:::

:::step{title="Choose your photo" shot="rallyroo.profile.photo" goTo="/settings/my-profile/profile" guide="section:profile-photo"}
Click the box to pick a photo, or drag one onto it.
:::

:::step{title="Crop it and save" shot="rallyroo.profile.photo-crop"}
<!-- No goTo: the crop window opens only after a photo is chosen. -->
The **Crop image** window opens. Drag the photo to place it. Move **Zoom** to make it bigger or smaller. Then click **Save**.
:::

## More about this

:::callout{kind="good-to-know"}
- Clicking **Save** in the crop window saves your photo. You don't need to click the other **Save** on the page.
- To use a different photo, click **Change image**.
- **Remove** takes your photo off right away.
:::

:::callout{kind="troubleshooting"}
### It says "Please select an image file (JPG, PNG, or WebP)".
Your file is another kind. Save the photo as a JPG or PNG and choose it again.

### It says "Image must be under 5 MB".
Make the photo smaller, or pick another one.

### It says "Upload failed — please try again".
Check your internet connection and click **Save** again.
:::
