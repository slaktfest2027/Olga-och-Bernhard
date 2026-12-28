# Släktfest 2027

A one-page invitation with a reply form, for the släktfest for "Olga och Bernhards ättlingar" on 28 August 2027. Guests get a link by email, read the page and answer on it. The answers land in a Google Sheet that the organisers can open.

Plain HTML, CSS and JavaScript. No build step, no libraries, no fonts or scripts loaded from other sites.

## What a guest does

1. Opens the link.
2. Picks "Ja, vi vill gärna komma" or "Nej, vi kan tyvärr inte komma".
3. If yes: writes one name per box, and for each person picks "Vuxen, 12 år eller äldre" or "Barn under 12 år" (the organisers' rule: from your 12th birthday you count as an adult) and, if needed, writes that person's specialkost. "+ Lägg till en person" adds another box, so a couple or a family sends one answer together.
4. Presses "Skicka svar" and sees a receipt listing what was registered.

If sending fails, the guest is offered a button that opens a ready-written email with the same answer.

## Before the link goes out

Fill in `js/config.js`. While anything there still starts with `[NEEDS INPUT`, the page shows a red "UTKAST" banner, and a red "SAKNAS" mark in the text where the value belongs. An open question that is not a config value can be marked by hand in `index.html` with `<strong class="missing missing-block" data-missing="short name">SAKNAS: the question</strong>`; it is listed in the banner too, and is deleted by hand once it is settled.

- `endpoint`: the address answers are sent to. See "Collecting the answers" below.
- `contactEmail`: who guests can write to. Also used for the email fallback.
- `replyBy`: the sentence with the last reply date, shown above the form, for example "Svara senast den 31 januari 2027.". Set it to `""` to show no date at all.
- `privacy`: the small print at the bottom. Check that it says what the organisers actually intend.

The invitation text itself is in `index.html`.

The link preview tags at the top of `index.html` (`og:url` and `og:image`) hold the page's complete address. Change both if the page moves to another address.

Also check before sending:

- The photograph is credited to Ulf Dahlin. Make sure he, or whoever holds the rights, is fine with it being on a public web page.
- The organisers are fine with their names being on a public web page. The page asks search engines not to list it, but anyone with the link can read it.

## Collecting the answers

GitHub Pages can only serve files, it can't store anything. So the form sends each answer to a small script attached to a Google Sheet. It is free and needs one Google account, about ten minutes, once.

1. Sign in to the Google account that should own the answers, and create a new, empty Google Sheet. Name it for example "Släktfest 2027 svar".
2. In the sheet: Extensions (Tillägg), then Apps Script.
3. Delete what is in the editor and paste in everything from `apps-script/Code.gs`. Save.
4. In the function list at the top choose `setup` and press Run (Kör). Google asks for permission the first time; allow it. The sheet now has two tabs, "Svar" and "Summering".
5. Deploy (Implementera), then New deployment (Ny implementering). Type: Web app. Execute as: Me. Who has access: Anyone. Press Deploy.
6. Copy the web app URL, the one ending in `/exec`, into `endpoint` in `js/config.js`.
7. Open that URL in a browser. It should show `{"ok":true,...}`.
8. Publish the page and send one test answer from it. Check that it turns up in the sheet, then delete the test rows.

Share the sheet with the other organisers from the Share button, as you would any Google Sheet.

If you change `Code.gs` later, paste it in again and make a new version under Deploy, then Manage deployments, then edit. The URL stays the same that way.

### What the sheet looks like

- "Svar" has one row per person: time, Kommer or Kommer inte, name, age group, that person's specialkost, who sent the answer, and an answer id.
- "Summering" has the totals: how many adults (12 or older), how many children under 12, how many answers, and a list of everyone with specialkost and what they need. It is rewritten after every answer. If you edit or delete rows by hand, use the menu Släktfest, then "Uppdatera summeringen".
- If a guest presses "Ändra mitt svar" and sends again, the new answer replaces the old one. A guest who comes back on the same device sees "Du har redan svarat från den här enheten" with the earlier answer, and can change it there or press "Svara för någon annan" for a separate answer. If the same family answers again from another device, both answers are kept, so look for doubles before counting.

## Preview on your own computer

```bash
python tools/dev_server.py
```

Then open http://localhost:5173.

On localhost the form never talks to the real sheet. Answers go to `tools/.dev-answers.jsonl`, which git ignores. To see the error message, run `python tools/dev_server.py --fail`.

## Publishing on GitHub Pages (free)

1. Create a repository on github.com and push this folder to it. On the free plan the repository has to be public for Pages to work.
2. In the repository: Settings, then Pages. Source: Deploy from a branch. Branch: `main`, folder `/ (root)`.
3. After a minute the page is at `https://<your-user>.github.io/<repository-name>/`.

Nothing here costs money. The one thing that can be worth paying for is an own address, such as a `.se` domain, instead of the github.io one. It is optional and is set under the same Pages settings.

## Files

- `index.html`: the invitation text and the form.
- `css/style.css`: the look.
- `js/config.js`: settings, see above.
- `js/main.js`: the form.
- `assets/huset.jpg`: the photograph, cropped from the draft invitation.
- `assets/preview.jpg`: the same photograph cut to 1200 × 630 for link previews in Messenger, SMS and mail apps.
- `assets/favicon.png`, `assets/apple-touch-icon.png`: the small house shown in the browser tab and on a phone's home screen.
- `assets/fonts/`: the fonts Bitter (text) and Kalam (the handwritten note), both under the SIL Open Font License. The licence texts are in the same folder.
- `apps-script/Code.gs`: the script that goes into the Google Sheet. Not used by the page directly.
- `tools/dev_server.py`: local preview server.

## Privacy

Names, age groups and dietary needs are personal data. They are stored only in the Google Sheet, never in this repository. The guest's own browser also keeps a copy of the answer they sent, on their device only, so the page can show it when they come back. Keep the sheet shared with the organisers only, and delete it when the party is over.
