# Our wedding website

A small Jekyll site for GitHub Pages. RSVPs go into a private Google Sheet, which downloads as a CSV.

| To change | Edit |
|---|---|
| Names, date, venue, deadline, contact details, photos | `_data/wedding.yml` |
| Order of the day, travel, parking, hotels, dress | `_data/the_day.yml` |
| Questions and answers | `_data/questions.yml` |
| RSVP questions | `rsvp.html` and `google-apps-script/Code.gs` |
| Colours and fonts | the top of `assets/css/style.css` |

Anything left as `""` shows "to be announced" or stays hidden, so you can publish before everything is decided.

## 1. Put it on GitHub

1. On github.com, create a new **public** repository called `wedding`, with no README. (Free accounts need a public repository for GitHub Pages.)
2. In Terminal, replacing `YOUR-USERNAME`:

   ```bash
   cd ~/Documents/Wedding
   git init -b main
   git add .
   git commit -m "Wedding website"
   git remote add origin https://github.com/YOUR-USERNAME/wedding.git
   git push -u origin main
   ```

3. In the repository, open **Settings > Pages**. Under **Build and deployment**, set **Source** to **GitHub Actions**.
4. Open the **Actions** tab, choose **Build and publish**, then **Run workflow** on `main`. (Later pushes to `main` do this by themselves.)
5. After a minute or two the site is at `https://YOUR-USERNAME.github.io/wedding/`.

To publish a later change, either edit the file on github.com, or run `git add .`, `git commit -m "Update"` and `git push`.

### What gets published

`.github/workflows/publish.yml` runs on every push:

- **`main`:** the site is built and published.
- **Any other branch:** the site is built to check that it works, but not published. Merge the branch into `main` to publish it.

If a build fails, the live site stays as it was. The **Actions** tab shows what went wrong.

## 2. Connect the RSVP form

Until this is done, the RSVP page tells guests that replies are not open yet, and the Send button is off.

1. Create a blank Google Sheet, for example "Wedding RSVPs". Check its time zone in **File > Settings**.
2. In the Sheet, open **Extensions > Apps Script**. Delete what is there, paste in all of `google-apps-script/Code.gs`, and save.
3. Choose **Deploy > New deployment**. Click the cog and pick **Web app**, then set:
   - **Execute as:** Me
   - **Who has access:** Anyone
4. Click **Deploy** and authorise it. Google may warn that the app is not verified. That is because it is your own script: choose **Advanced**, then **Go to (project name)**.
5. Copy the **Web app URL**, which ends in `/exec`. Opening it should show "The RSVP form is connected and ready."
6. Paste it into `rsvp_form_url` in `_data/wedding.yml` and publish the change.
7. Send a test RSVP from the live site, check that it reaches the Sheet, then delete the test rows.

"Anyone" lets guests send replies without a Google account. They cannot see the Sheet.

If you change `Code.gs` later, use **Deploy > Manage deployments > Edit > Version: New version**. That keeps the same link.

## 3. Get your CSV

In the Google Sheet, open the **RSVPs** tab and choose **File > Download > Comma-separated values (.csv)**.

- There is one row per person. People in the same reply share a `submission_id`.
- `email` and `phone` are on every row of a reply.
- `access_needs`, `song` and `message` are only on the first row of a reply.
- If someone replies twice, both replies are kept. Use the one with the latest `submitted_at`.
- You can reorder the columns, or add your own such as `table`. Do not rename the headings the script made.

## Adding photos

The home page shows a photo-booth strip of three photos.

1. Put the photos in `assets/images`. About 1000 pixels wide is plenty. They are cropped to a slightly wide shape (4 wide by 3 high), so landscape photos fit best. Keep faces near the middle.
2. In `_data/wedding.yml`, under `photos`, change each `file` name and write a short `alt` description. The first photo is the one in the window of the sleeve.

## Adding an RSVP question

- **Asked once per reply:** copy a `field` block in `rsvp.html` under "Anything else?", give it a new `id` and `name`, and add that name to `FIRST_ROW_ONLY` in `Code.gs`.
- **Asked about each person:** copy a `field` block inside the `<template>`, set `data-field` to a new name, and add it to `PER_PERSON` in `Code.gs`.

Then update the script in Google as described in step 2.

## Privacy

- The website and its repository are public. Anyone with the link can read what you put here, so leave out anything you would not want strangers to see, such as a home address.
- The site asks search engines not to list it, but that is a request, not a lock.
- Guests' answers are only in your Google Sheet. `.gitignore` stops CSV and Excel files in this folder from being added to GitHub by accident.
