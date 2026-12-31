# Zoo Skidoo

A crayon physics sandbox on notebook paper. Draw a line, press Play, and Scribble rides it.

## Play it

- Quickest: open `dist-single/zoo-skidoo.html` in a browser. It is one file and works with no internet.
- From source: `npm start`, then open http://localhost:8080. The source runs as plain ES modules, so there is nothing to compile.
- With sharing and the Bulletin Board: `npm install`, then `npm run server`, then open http://localhost:8787.

You need Node 22.13 or newer. The server uses Node's built-in SQLite and has no other dependencies. Node prints a warning that its SQLite module is experimental.

## What needs the server

| Works everywhere, no server | Needs the server |
|---|---|
| Drawing, physics, animal riders, fun lines, animation | Short links and QR codes |
| Challenges, example tracks, replays | The Bulletin Board |
| Saving in this browser, recovery copies | Accounts, hearts, stickers, follows, comments |
| Course files, course codes, pictures, movies | Version history of shared pages, moderation |

Without a server, "Copy link" still works because the whole track is inside the link, and so do course files. The short links, QR codes and Bulletin Board need the server and stay hidden without it.

Opened from a website, the game installs a service worker, so it opens with no internet after the first visit. The single HTML file does the same job without one.

## Tutorial

The first Start Drawing on a device asks if the player wants a short tutorial. It opens again from How to Play. The track is in `src/content/lesson.js` and the steps are in `src/ui/Lesson.js`.

## Story

The Long Way Home is a twelve-page campaign on the cover next to Start Drawing. It lives in `src/story/`: `pages.js` has the words, `pictures.js` the 37 stills, `kit.js` the drawing kit for people and places, `levels.js` the rides, `scenes.js` what moves behind them, and `Story.js` the flow and the book. Progress is kept under `ac.story`, apart from the puzzles and personal pages. After changing a ride, run `node tools/story.mjs solve > log` and then `node tools/story.mjs freeze log`.

`LIVE` in `pictures.js` holds the parts of pictures that move, and `TALK` in `scenes.js` holds what people say during rides. `Score.js` holds the story's music: a few short tunes and a table of arrangements, one per picture and ride. Each speaker has their own font. `VOICE` in `Story.js` maps names to keys, and `story.css` maps keys to fonts. The easy-to-read font setting replaces all of them.

## Crayons

Seven crayons are in the box: Classic, Rocket, Spring, Magnet, Float, Sticky and Scenery. Hovering over one shows a tiny live ride and how to use it, and picking one for the first time shows the same card. The rides are in `src/content/demos.js` and the words are in `src/config.js`. Ice, Breakaway and Charcoal are marked `old` there: they are out of the box, but older pages that use them still open and ride the same.

## Build and test

    npm install      # only needed for the bundler
    npm run build    # writes dist/ and dist-single/
    npm test         # physics, riders, editor, every course and puzzle, the server

`VERIFICATION.md` lists what was checked by hand in a browser, and what was not.

## Put it online

### The game only

Upload the contents of `dist/` to any static host (Netlify, Vercel, GitHub Pages, itch.io). All paths are relative, so sub-folders work.

To have Vercel build it from this source folder instead, deploy the folder that holds `package.json`. `vercel.json` tells it to build with `npm run build` and serve `dist/`.

### The game with sharing

One Node process serves the game, the share links and the API.

1. Copy `server/.env.example` to `server/.env` and fill it in.
2. Set `PUBLIC_ORIGIN` to the real address, such as `https://zooskidoo.example`. Share links and QR codes use it.
3. Put `DATA_DIR` on a disk that survives restarts.
4. Set `COOKIE_SECURE=1` once the site is on https. It should be on https before real people make accounts.
5. Set `VISITOR_SECRET` to a long random string: `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`.
6. Behind a proxy that sets `X-Forwarded-For`, set `TRUST_PROXY=1`. Rate limits use the visitor's address, so do not turn this on without such a proxy.
7. Run `npm run build` and then `node server/server.mjs`, or build the image with `server/Dockerfile` and mount a volume at `/data`.

Database migrations in `server/migrations` run by themselves at startup, in order, once each.

It is one process with one SQLite file. Rate limits live in memory and reset when it restarts. To run several copies you would need a shared database and a shared limiter.

### The game on one host and the server on another

Put the server's address in `<meta name="after-class-api" content="https://api.example.com">` in `dist/index.html`, and list the game's address in `ALLOWED_ORIGINS`. Both should be under the same domain (such as `play.example.com` and `api.example.com`), because the sign-in cookie is not sent between unrelated sites. Share links open on the server's address.

### Backups

    sqlite3 server/data/after-class.db ".backup backup.db"

## Who can do what

The rules are in `server/rules.mjs` and are checked on every request, pictures included.

| | Anyone | Signed in | Owner | Moderator |
|---|---|---|---|---|
| Public page | watch | heart, sticker, comment, follow, report | change, versions, delete | take down, staff pick |
| Unlisted page | watch with the link | same as above | same | same |
| Private page | nothing | nothing | everything | nothing, unless it was already taken down |
| Taken down or put away | nothing | nothing | see it, appeal | review it |

- Unlisted pages never appear on the board or in searches, and are marked `noindex`. Anyone holding the link can pass it on.
- Each time a page is shared, the server keeps a new version and never changes the old ones.
- "New link" retires the old link at once, including links to old versions and their pictures.
- Course data is rebuilt from a list of allowed fields. Nothing uploaded is ever run.
- Passwords are stored as salted scrypt hashes. There is no email, so there is no password reset. Add one before a public launch if you want it.

## Moderation

Put user names in `MOD_USERS` before those people sign up. Moderators get a "Helper's desk" on the Bulletin Board with reports, appeals, staff picks and account closing. Public words pass a small built-in filter that also refuses links and email addresses. Add your own words with `WORD_LIST`.

The filter is basic, and a public site for children needs people watching the queue. It also needs a privacy notice and may fall under laws such as COPPA. Get advice on that before opening it to the public.

## Where things are

| Folder | What it holds |
|---|---|
| `src/physics` | The simulation: points and constraints at a fixed 120 steps a second, swept collision, snapshots |
| `src/animation` | Moving scenery and its triggers |
| `src/rendering` | Wax strokes, paper, objects, riders and their outfits, camera |
| `src/editor` | The page, tools, selection, layers, undo, riders |
| `src/content` | First page, thirteen example courses, 25 puzzles, each with at least two known answers (`tools/survey.mjs` searches for them) |
| `src/audio` | All sound and music, made with the Web Audio API |
| `src/rendering/Handmade.js`, `styles/handmade.css` | The hand-drawn look of buttons, cards, drawers and icons |
| `src/ui`, `styles` | Pencil case, crayon box, ruler, tray, animal picker, menus |
| `src/online` | Sharing, the viewer, the Bulletin Board |
| `src/storage` | IndexedDB saving with recovery copies, import and export |
| `server` | API, database, rules, filters, migrations |
| `tests` | Automated tests |

There are no image or audio files besides the app icon. The code draws the artwork and makes the sound.

## How the physics behaves

- A course always plays out the same way. Time is counted in fixed steps, so frame rate and playback speed never change the result.
- Tracks are solid on the left of the direction you draw. Drawing left to right makes the top solid.
- While the sled rides one stroke, distant parts of that same stroke are ignored. That is what lets a loop drawn in one line cross itself.
- Editing during a pause keeps every snapshot from before the rider reached the changed area, and replays only from there.
- Riders pass through each other unless pileups are switched on.

## Course files

Pages are saved as JSON with a schema version (`v`, now 2). Files from version 1, with one rider, are converted when opened. Imported files are checked field by field, and anything unknown is dropped.

## Licenses

- Gochi Hand, Patrick Hand, Atkinson Hyperlegible, Architects Daughter, Caveat Brush and Nothing You Could Do: SIL Open Font License. Schoolbell, Special Elite and Permanent Marker: Apache License 2.0. Texts are in `assets/fonts`.
- `src/vendor/qrcode.js` is qrcode-generator 1.4.4 by Kazuhiko Arase, MIT License. The text is in `src/vendor/LICENSE-qrcode.txt`.
- esbuild (MIT) is used only to build.

## Share links

"Copy link" uses whatever address the game is running at, so a Vercel deployment needs no setup. The offline file has no address of its own. To let it make links too, put your site's address in `<meta name="zoo-skidoo-site" content="">` in `index.html` and build again. Without it the share sheet offers a course code instead.
