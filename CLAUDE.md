# Släktfest 2027

A personal project: a one-page invitation with a reply (OSA) form for a family reunion on 28 August 2027. Guests get the link by email. The page is hosted on GitHub Pages and answers are written to a Google Sheet through a Google Apps Script web app.

README.md has the setup and publishing steps. Read it before changing how answers are collected.

## Who uses the page

Mostly older relatives who are not used to computers, on whatever device they have, including old tablets and phones. Every change is judged against that:

- One page, one column, one obvious next step. No menus, pop-ups, sign-ins or animation.
- Large text and large tap targets. Labels are always visible; never use placeholder text as the label.
- Plain Swedish in everything a guest reads, including error messages. Say what to do, not what went wrong technically.
- If sending fails the guest must still have a way to answer (the email fallback).

## Look

It should read like a family letter with a snapshot from the album glued in, not a web product. Plain, with a little fun:

- Text is set in Bitter, a friendly slab serif. The only handwriting (Kalam) is the note under the photograph.
- The photograph is mounted like an album print: white edge, photo corners, slightly crooked, with the handwritten note "Det var här alla samlades en gång" and an arrow under it.
- Colours are the dark green and ochre of an old Swedish country house on warm paper. No blue: the organiser asked for it to be removed.
- Thin rules and square-ish corners. No gradients, shadows, icons, emoji, illustrations, tracked uppercase labels or animation.
- Use the real photograph and the organisers' own wording. The title is their sentence, only set on three lines.

## Technical rules

- Plain HTML, CSS and JavaScript. No build step, frameworks or packages.
- Nothing is loaded from other sites: no CDNs, analytics or embeds. The two fonts are files in `assets/fonts/`, with their licence texts beside them.
- Old-browser safe. In CSS avoid flex `gap`, `clamp()`/`min()`, `:has()` and nesting. In JavaScript keep to `var`, plain functions and `fetch`; no modules, arrow functions, optional chaining or `async`.
- User text goes into the page with `textContent`, never `innerHTML`.
- The form posts JSON as `text/plain`. That is what lets the Apps Script web app answer a page on another site; do not change the content type.
- On localhost the form always posts to `/rsvp` on `tools/dev_server.py`, never to the real sheet. Keep it that way.
- `apps-script/Code.gs` is pasted by hand into the Google Sheet's script editor and redeployed there. Changing the file in the repository does not change the live script; say so whenever it is edited.
- `buildRows` and `summarise` in `Code.gs` use no Google services, so they can be run in Node to check changes.

## Layout

- `index.html`: invitation text and form markup. All guest-facing text is here or in `js/main.js`.
- `css/style.css`: styling.
- `js/config.js`: endpoint, contact email, reply date, privacy line. Values starting with `[NEEDS INPUT` show a red draft banner and a red "SAKNAS" mark in the text.
- `js/main.js`: form behaviour and sending.
- `apps-script/Code.gs`: receives answers and writes the sheet.
- `tools/dev_server.py`: local preview server with a stand-in for the sheet.

## Preview

```bash
python tools/dev_server.py
```

Then open http://localhost:5173. `--fail` makes every answer fail, to see the error message. In the Claude desktop app the same servers are in `.claude/launch.json`, and PyCharm has a "Preview site" run configuration.

After changing the form, test in the browser at phone width as well: the yes flow, the no flow, "Ändra mitt svar", an empty name, the failure message, and coming back after answering ("Du har redan svarat", "Svara för någon annan").

## Privacy

- Guests' names, age groups and dietary needs are personal data. They live only in the Google Sheet, plus a copy of the guest's own answer in their own browser's storage. Never put real answers, guest lists or email addresses in the repository, in test data or in commit messages. Use made-up names such as "Anna Testsson" when testing.
- GitHub Pages serves every tracked file in this repository publicly, including this file and README.md. Do not write anything here that should not be public.
- No secrets belong in the repository. The Apps Script address in `js/config.js` is public by nature.

## Working agreements

- Commit and push only when asked.
- Text on the page is the organisers' wording. Fix obvious slips, but point out any change to their text.
- Site text is Swedish. Code, comments and documentation are English.
