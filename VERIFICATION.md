# Verification report

Checked on December 27, 2026, with version 2.0.0. The browser was headless Chromium on Linux with no graphics card and two processor cores. The server ran on the same machine.









## 3.5.1: moving parts in crayon

Checked December 31, 2026 in headless Chromium. The story dog's tail is a tail again. Moving pieces get the same crayon strokes, grain size and outline weight as the still ones, in all 18 moving pictures, the rides, the toys and the effects. Compared before and after side by side. Moving scenery is laid down as softly as the background. Physics is unchanged.

## 3.5.0: June's crayon faces

Checked December 31, 2026 in headless Chromium. Twenty small drawings (faces, a heart, a duck, a moon, a crocodile) sit beside June's words in every caption, the opening note and the finished roll. They are hidden from screen readers, since the words already say it. When a page is too long the picture shrinks and the words keep their width. The story was played from an empty save to the stamp at 1280x800, 844x390 and 390x844.

## 3.4.0: June tells it herself

Checked December 30, 2026 in headless Chromium. All 37 captions and the opening note rewritten in June's own voice. The story was played from an empty save to the stamp at 1280x800, 844x390 and 390x844. Captions are longer, so the smallest phones scroll on some pages.

## 3.3.0: the birthday

Checked December 30, 2026 in headless Chromium at 1280x800, 844x390 and 390x844, from an empty save to the stamp. Dad's night job, June's ninth birthday and what she blames herself for now run through pages 1 to 8. No page shows or plays the accident.

## 3.2.1: opening note

Checked December 30, 2026 in headless Chromium at 1280x800, 844x390 and 390x844. The note before the story no longer says what happens. Details are behind a line you can open. Goals and hints were reworded, and every ride was won again in a browser.

## 3.2.0: people talk like people, and the story has music

Checked December 30, 2026 in headless Chromium. The story was played from an empty save to the stamp at 1280x800, 844x390 and 390x844.

- Every spoken line was rewritten. Some people now cut each other off, and the next line comes in early when they do.
- Every picture and ride has a cue, all made in the browser. Each cue was rendered to audio: no clipping, and every instrument measured within one cent of pitch.
- Page 8's first picture scrolls a little on the smallest phone size (667x375 and 375x667). The other pages fit.
- Nobody has listened to it. Whether each cue suits its scene needs a person with speakers. Also not tested: real phones, Safari, Firefox.

## 3.1.0: a story that holds together

Checked December 30, 2026 in headless Chromium at 1280x800, 844x390 and 390x844: the whole story from an empty save to the stamp, including the new roll at the end. All 37 pages fit at the seven sizes listed below. Tests cover the lines people say during rides, the reason on each card and the moving parts of the pictures.

- With reduced motion the pictures hold still and dialogue is all there from the start.
- Not tested: whether playtesters like it better, how the mumbled voices sound, real phones, Safari and Firefox.

## 3.0.2: everybody gets their own lettering

Checked December 30, 2026 in headless Chromium. Six bundled fonts, one per speaker in the story. All 37 pages still fit at the seven sizes listed below, and the easy-to-read font setting replaces all six.

## 3.0.1: June gets older, and everybody talks like themselves

Checked December 30, 2026 in headless Chromium. Captions and dialogue only, plus pages that shrink the picture when the words need more room. All 37 story pages fit without overflow at 1280x800, 1440x900, 1024x768, 844x390 and 667x375, and without sideways overflow at 390x844 and 375x667. The story was played through again from an empty save.

## 3.0.0: The Long Way Home, a story in twelve pages

Checked December 30, 2026 in headless Chromium on Linux at 1280x800, 844x390 and 390x844.

- The whole story was played from an empty save to the paw stamp at all three sizes, with a known answer drawn on each of the 12 rides. Every page has at least two known answers, and page 12 has all four bakery/barber and pigeon/bus combinations. `tests/story.test.mjs` rides them all and also checks that no page solves itself.
- Also checked: leaving and coming back keeps drawings, erased scribbles and the start delay; hints in three steps; scrubbing back shuts the curtain and un-presses the button; reduced motion skips the moving line; hard pages roll back after a miss with no comic words; story saves stay out of My Notebook; a copied page keeps its scenery.
- Known answers were placed by script, so nobody has tested how hard the rides feel by hand. Not tested: a real phone, Safari, Firefox, and how anything sounds.
- Share links and exported course codes of a copied story page do not carry the painted scenery.

## 2.18.0: fix it right here, gentle hints, music notes

After a ride goes wrong, a button takes the player to the spot with the rider waiting just before it, and Play carries on from there. It covers crashes, falling off the end, getting stuck and going nowhere new for 3.5 seconds.

Puzzle hints start with only the beginning of an answer. After four failed tries the game offers one. Failed tries are counted until the page is closed and are not saved.

Music notes (eight pitches) only listen for riders and balls, so they never change a ride. The thirteenth example track plays Twinkle Twinkle, and a test checks all 42 notes for order and timing.

Checked in headless Chromium at 1280x800, 844x390 and 390x844, along with the earlier editor, tutorial, puzzle, photo and link checks.

Not checked: how the notes sound on real speakers or phones (the tests only see that they are triggered), a real phone, Safari, Firefox, or a live Vercel deployment.

## 2.17.0: draw on a photo, and share by link

A photo (from the toolbar or New page) is shrunk to at most 1600 px and redrawn as a JPEG in the browser, which also drops its location data. It is stored with the page, in pictures, movies and course files. It is left out of links, course codes and anything sent to the optional server.

Copy link (Share your page) packs the track into the part of the address after #, so nothing is uploaded. All twelve examples and an answer to all 25 puzzles were packed, opened again and rode exactly the same. Broken, tampered and oversized links are refused with a message. Example links are 4,000 to 22,000 characters, a simple track is about 600.

Checked in headless Chromium at 1280x800, 844x390 and 390x844: picking, dragging, pinching, resizing, removing, undo, saving, a sideways photo, a file that isn't a photo, drawing on dark areas, opening a link as a new visitor, opening it twice.

Not checked: a real phone's camera or photo library, HEIC photos, Safari, Firefox, how individual chat apps treat long links, or a live Vercel deployment.

## 2.16.0: new puzzles

Ten of the 25 puzzles were replaced and the other 15 kept their layouts (one got a longer floor). Every puzzle has a drawn scene (`src/content/scenes.js`). Three puzzle-only toys are new: button, gate and hungry monster.

All 25 were solved by simulation in at least two different ways, each bonus star was won, no puzzle solves itself, and joining two ends with one straight line never works. The first known answer to each puzzle was also ridden in headless Chromium and won.

Not checked: how hard or fun real children find them, a real phone, Safari, Firefox, or a live Vercel deployment.

## 2.15.0: phones, and a steadier box

Phones get their own two layouts (sideways and upright), a note asking to turn the phone sideways, and a puzzle card that folds away. The box levels itself in the air and settles flat after landing on a corner.

Checked in headless Chromium with real touch events at 844x390, 915x412, 667x331, 568x320, 390x844 and 375x553: nothing off screen or overlapping, every editor button at least 30 px, one finger draws, two fingers pan and zoom without leaving a line, turning the phone, puzzles, tutorial, riding. A notch and home bar were simulated by overriding the safe-area variables.

Steadiness, 600 random tracks before and after: rides that tipped onto a side 27.5% to about 1%, crashes 0.8% to 0. All 25 puzzles were solved again by simulation with the new physics.

Not checked: a real phone, Safari, Firefox, "Turn it for me" on a real Android phone, or a live Vercel deployment.

## 2.14.1: lines that fit

Every line an animal says was checked against the moment that sets it off. Ones that only made sense sometimes were replaced.

## 2.14.0: upbeat

The animals sound thrilled about everything now, crashes included, and the tips, tutorial and puzzle notes cheer the player on. Text only; rides are the same as 2.13.0.

## 2.13.0: sturdier riders, looser punctuation

Riders survive much harder knocks, and a rider that tips over hops back onto its box. On 600 random scruffy tracks, rides ending in a crash went from 30% to under 1%. Falls of about twenty rider heights still end the ride. The biggest fall puzzle is deeper and one star in Island hop moved, so both still need a real idea. Every puzzle answer, bonus star and example track was ridden again by the tests. Pages shared earlier are ridden with the new rules.

Full stops are gone from the game's own text and most of the animals' muttering has no punctuation.

## 2.12.0: a kid again

The game talks like a real kid explaining it: excited, plain spelling, no shouting in capitals. Only the sound effects and what the animals mutter are aloof and goofy; there are more of them now. Nothing about the rides or puzzles changed.

## 2.11.0: calmer words

All text rewritten: menus, tips, tutorial, puzzles, examples, words written on pages, messages and the optional online parts. Fewer capitals and exclamation marks, a drier sense of humor. Rules, track shapes and scoring did not change, and stickers earned earlier carry over. Read in place in headless Chromium at 1280x800 and 390x844.

## 2.10.0: fewer things, better explained

Taken out: the quiet page, three crayons (Ice, Breakaway, Charcoal), the pencil, marker, curve and measuring tools, the timeline, single steps, flight guessing, showcase, the speed readout, classroom noises, key changing, chapters, favorites and sorting in the notebook, picture cropping, wide ruled paper and the checkpoint toy. Added: a live ride and instructions for each crayon, and a tip for each toy that does something.

Automated: each crayon's tiny ride works with that crayon, and for the ones that change the ride, fails or falls short with blue. Clicked through in headless Chromium at 1280x800 and 390x844. Settings saved by older versions and pages with retired crayons open safely. Not tested: real phones, Safari, Firefox.

## 2.9.2: right button erases

Holding the right mouse button erases with any tool, then the old tool comes back. Checked in headless Chromium with eight tools: it cuts the line, one undo restores it, the tool stays selected and the browser menu stays closed, also when letting go over a button.

The words animals say when they crash, land or bump into things are now short and dry, and do not repeat back to back.

## 2.9.1: moving parts in crayon

Arms, legs, tails, faces, the fish and its bowl, dizzy stars, ropes, name flags, dust, chips and impact marks now use the same crayon fill and pencil outline as the bodies and the box. Physics is unchanged. Looked at: all six animals sitting, jumping, landing and crashed, close-ups across successive frames, and rides on light and dark paper. Not tested: real phones, Safari, Firefox.

## Version 2.4.0, new puzzles

All 25 puzzles are new. Automated tests ride every known answer (59 in total, in `src/content/answers.js`), check that each puzzle has at least two answers that use different ideas, check that each bonus star can be won, and check that joining two ends with one straight line never wins in any crayon the puzzle allows. Winning, repeat wins, new ways, bonus stars, hints and wet paint were checked in headless Chromium. Difficulty was ordered by how often random tries of a known idea succeed. No children or other people have play-tested them.

## Version 2.3.1, asking first

The popup was checked in headless Chromium at both sizes: yes opens the tutorial, no opens the first page and does not ask again, and closing it stays on the menu and asks again next time.

## Version 2.3.0, the new tutorial

A script played the whole tutorial in headless Chromium at 1280 by 800 and at 390 by 844, using a simulated mouse, not real fingers. It covered a half-finished line, a crash and retry, a line drawn backwards, the red ramp, finishing, skipping, and opening it again from How to Play. Automated tests also ride 40 wobbly versions of the traced lines. All 90 automated tests pass.

## Version 2.2.0, the kid's voice

The writing changed, page handwriting became wobbly, and nothing in the physics did. All 87 automated tests pass. The first page, all six examples, the puzzle list and the help pages were looked at in headless Chromium at 1280 by 800.

## Version 2.1.0, the simpler one

Checked again in headless Chromium after the settings note was replaced by the small tray: drawing, picking colors, placing toys, typing handwriting, making a drawing move, rider buttons, and a phone-sized touch layout. The editor checks below were also run again. The sharing checks were not, since that code did not change. Four puzzle answers (2-4, 4-5, 4-6, 5-3) were redrawn so none needs a strength setting, and all 26 still pass.

## Automated tests

`npm test`: 87 pass, 0 fail. They cover physics, several riders, prediction, the editor, all 26 puzzle solutions, all six examples, and the server.

## Checks from the brief

| Check | Result |
|---|---|
| 1. Draw, undo, reopen at several zooms | Pass. At 25%, 100% and 400% the line lands within 1.5 screen pixels of the pointer. Undo and redo restore the page exactly. The geometry is identical after a reload. Erasing, reversing and transforms are covered by automated tests. |
| 2. Ground, seams, loops, landings, ragdolls, materials, repeats | Pass in automated tests. Runs repeat exactly, and jumping to a time gives the same state as playing to it. |
| 3. Predicted and actual contact | Pass. On a jump and on a moving platform, the predicted landing step and place equal the real ones. Looking ahead leaves the live ride unchanged, both in tests and on the page. |
| 4. Relay with outfits and triggers | Pass. Seven jumps back and forth gave the same riders, scarves, sleds and toys as playing straight through. The movie file was 17.8 seconds for a 17.3 second ride. See the movie note below. |
| 5. Offline, publish, versions, links | Pass, 32 of 32 browser checks together with check 6. These include saving and reopening with no connection, a failed upload that says nothing was shared, a retry, the QR code decoded back to the exact link, an anonymous visitor whose own draft stayed untouched, frozen old versions, restoring a version, private pages, and link changes. |
| 6. Board and moderation with separate accounts | Pass. A maker, a visitor and a moderator used separate browsers. Hearts, stickers, comments, follows, search, reports, takedown and appeal all worked. Pictures of private and removed pages were refused when fetched directly. |
| 7. Keyboard, touch, resize, long use, examples | Pass where tested. The menu works by keyboard. A 390 by 844 touch layout does not overflow. Memory held at 13.4 MB across 18 opened and ridden pages. Every example plays on the page. |

## Problems found and fixed during these checks

- Movies and Showcase showed the dashed trail from the last ride. They no longer do.
- Sharing with no connection asked for a sign-in. It now says there is no connection.
- Comments could hold links. Links and email addresses are now refused in public words.
- On phones, the Help button was cut off in the top bar.

## Known limits

- The examples ran at 21 to 28 frames a second here, drawing on the processor alone. The brief's 60 frames a second has not been confirmed on a real computer or phone.
- Movies are filmed live. On an overloaded machine they run long: one filmed during other work came out at 19.6 seconds for the same 17.3 second ride.
- Password reset does not exist, because the server has no email.
- The word filter is a short list and will miss things.

## Not checked

- Firefox, Safari, Edge, and any real phone, tablet or stylus.
- The sound, by ear.
- The share menu that phones provide, and scanning the QR code with a real camera.
- Screen readers.
- A real deployment: https, a proxy, the Docker image, backups, or heavy traffic.
- A game and server on different addresses.

## 2.5.0: animals in cardboard boxes, fun lines

- The rider is now one of six animals (fox, dog, cat, mouse, bird, fish) in a cardboard box. This is drawing only: the physics files are unchanged and every stored puzzle answer still passes.
- The pick is remembered and used for new pages, puzzles, the tutorial, the Continue page and older pages. Human hair, clothes, Draw Your Own and saved characters are gone from the screens; old pages open with an animal instead.
- The shape tool is now nine fun lines: curve, hill, wavy, zigzag, stairs, loop, curly, circle and spiral. A test draws each in six directions and rides seven of them.
- Fixed: two example tracks named a motion that did not exist, which stopped the page from drawing. A test now checks every motion name.
- Checked in headless Chromium at 1280x800 and 390x844: all six animals sitting, jumping, landing and crashed; the picker from the cover, the first-time popup and the rider's tray; the tutorial from start to finish.
- Not checked: real phones, Safari, Firefox.

## 2.5.1: now called Zoo Skidoo

- New name on the cover, logo, browser tab, installed app, messages and file names. Older sections here use the old name, After Class.
- The saved-pages database, page file tag and server header keep their old internal ids on purpose, so existing pages and exported files still open.

## 2.6.0: tracks that draw pictures, and Vercel settings

- Six new example tracks where the ridden line is the drawing: a cat and a fish, an elephant and a heart, a big-nosed man and a laughing face, a snail, a flower and a butterfly (three riders), a star and an alien. "Yay, It's Lunch!" and "The Biggest Hill EVER!" are gone. The other four stay, after the new ones.
- Every example is ridden to its flag by the tests, for every rider. A test also checks that the camera is on each picture while it is being ridden.
- While an unchanged example plays, the camera stands back to show the whole picture. Changing the page or moving the paper gives the normal camera back.
- `tools/ride.mjs` rides a picture track and saves a drawing of the ride.
- `vercel.json` points Vercel at `dist`. A clean build from the source zip was tested; a real Vercel deployment was not.

## 2.7.0: twelve example tracks, no plain hills

- The four older tracks (My Science Thing!, Oh No, a MONSTER!, No More School!, My First Track!) are gone. Six new ones come first: The Zoo Parade!, Upside Down Town!, Mister Crabby!, GULP! In a Whale!, The Circus! and The Magic Doors!
- Every rider in all twelve reaches the flag in the tests, and the camera is on each picture while it is being ridden.
- Watched each new track play in headless Chromium at 1280x800. Rides ran at real speed, 33 to 61 frames a second on a machine with no graphics card. Not checked on a real phone.

## 2.8.0: everything drawn by hand

- Gone from the interface: gradients used as shine, blurred shadows, metal pins and zipper, glossy color dots, thin even borders, rounded pills and dead-straight ruled lines.
- Buttons, cards, sheets, the pencil case, crayon box, ruler and board are now shaky pen outlines with crayon scribbles (`src/rendering/Handmade.js`). Icons are redrawn with an unsteady line. The desk, notebook cover, title, app icon and paper lines are drawn with the game's own crayons.
- White shine marks were taken off the fish bowl, sunglasses and weights. Each eye keeps one plain dot.
- Two hard-edged gradients remain only as a way to color the used part of a slider; they do not look like gradients.
- Checked in headless Chromium: cover, puzzles, settings, notebook, board, tutorial, puzzle card, timeline, sharing, new page, shortcuts and animal picker at 1280x800, and six of these at 390x844.

## 2.9.0: clean objects, hand-drawn contents

- Real objects are flat with clean edges: desk, notebook, note paper, ruler, pencil case, crayons, bulletin board. Paper lines are straight again. No blur, shine or thin outlines came back; shadows are flat shapes.
- What is drawn stays shaky: buttons, boxes, highlights, icons, pictures and tracks.
- Menu words, headings, puzzle names, the cover title and notes on pages are written with pen strokes (`src/rendering/Lettering.js`) instead of a font, so repeated letters differ. Names with characters it does not know fall back to the handwriting font. The easy-to-read font setting still shows plain text.
