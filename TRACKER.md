# WebPen Presenter - Internal Project Tracker

Working log for this repo: what shipped, what is in flight, what is next. Update this
file in the same commit as the work it describes.

---

## Project Overview

A single-file drawing overlay (`src/presenter.js`) plus two carriers: a bookmarklet page
and a Chrome / Edge extension. Origin: the presenter overlay of the Statistics Lessons
site (https://statistics-lessons.netlify.app), where the file is also deployed at
`/shared/presenter.js`.

---

## Completed

### 2026-12-22 - Mark deployed; master, the lessons site and StaTools carry it

- The user approved the look of the 2026-12-20 mark and asked for all three steps.
- Hosted site: `python scripts/sync.py`, then `site/` and `netlify.toml` sent through
  the Netlify API. Deploy `6b29dbd63fababeb01e76f71`, production, ready; the one
  before it, for a rollback, is `6b270b93def71708770c95cd`. Checked after the deploy:
  `presenter.js` on `webpen.mdragon.studio` and on `webpen-presenter.netlify.app` has
  the SHA-1 of `src/` (`35fedf2a...`, 57,289 bytes); `brand-mark.png` is served as
  `image/png` and equals the repo's; the headers on the script are unchanged (open
  CORS, five minute cache, nosniff); `netlify.toml` answers 404. In a browser: the
  setup page loads in both colour schemes with the mark and no errors, and the
  bookmark code it hands out, run on a local page, fetched the hosted file and showed
  the bar ending in the mark (26 px, labelled, orange pixels present).
- `master` fast-forwarded to this branch.
- `src/presenter.js` copied unchanged to `statools` (`public/presenter.js`, commit
  `613800d`) and `Statistics-Lessons-Netlify` (`public/shared/presenter.js`, commit
  `37e302e`, with a line in its teacher guide, developer guide and tracker). Before
  the merge, each served locally at tablet and phone sizes with a synthetic pen: the
  mark inside the bar, four size buttons, black bold and red fine lines, laser held
  and then gone after the lift, no page errors; StaTools lint and its 55 unit tests
  pass. Both `main` branches fast-forwarded at the user's request. Netlify: lessons
  deploy `6b29dc554ec49a4bbd22c53a`, production, ready, nine functions, and its
  `/shared/presenter.js` has the SHA-1 of `src/`. Vercel: the production deployment
  for `613800d` reports success. Neither live page was opened in a browser from the
  session (their hosts are not reachable from it).
- State: this repo, the hosted file, the lessons site and StaTools carry the same
  `presenter.js`. The extension zip was rebuilt with the mark and is still not
  uploaded to the store.

### 2026-12-20 - MDragon Solutions mark on the bar, the setup page, the privacy page and the popup

Built on the branch `claude/vigilant-galileo-lurv43` and shown to the user first;
approved and deployed on 2026-12-22 (entry above).

- Requested by the user: the company's small logo on WebPenPresenter, and at one side
  of the bar while the bar shows. The company name stays "MDragon Solutions".
- Source image: `brand/mdragon-solutions-mark.png` (the transparent hexagon mark, the
  same file QTI Pack Creator uses). `python scripts/brand.py` makes everything else
  from it; `--check` fails when an output is stale.
- Bar: the mark is the last child of the bar, 26 px, on a white plate with rounded
  corners (half of the mark is black and would vanish on the dark bar). It is a canvas
  painted from pixels kept inside `presenter.js` (`MARK`: 52 x 52, one character per
  pixel into a 48-colour palette, about 3 KB), so the overlay is still one file, makes
  no request, and a page whose policy blocks images cannot block it. `role="img"`,
  `aria-label="MDragon Solutions"`, `pointer-events:none`: it is not a control, and a
  touch on it is a touch on the bar.
- Layout: along the top or bottom the mark follows Hide. Upright it shares the grip's
  grid cell (grip left, mark right), because a cell of its own pushed an 18-button bar
  into a second column on a 700 px tall screen. The upright bar is as wide as before
  (widest button plus padding). Folded, only the pill shows, without the mark.
- Pages: `bookmarklet/brand-mark.png` and `extension/icons/brand-mark.png` (56 px tall,
  5 KB) with the line "MDragon Solutions" above the title of the setup and privacy
  pages and at the foot of the popup, the image on the same white plate so it reads in
  both colour schemes. The footers now say "a product of MDragon Solutions, made by
  Jose Mondragon". `scripts/sync.py` copies `.png` into `site/` as well.
- `presenter.js` grew from 52,828 to about 57,300 bytes.
- Checked here: `LOCAL=1 node suite.js` 64 pass, 1 fail (the cross-origin frame, no
  network); four new checks (mark last on the bar and labelled, its pixels, a touch
  lands on the bar, upright it shares the grip's row and the bar stays one column).
  `node themes.js` 26 pass (mark loads on its plate, three pages, both schemes).
  `node popup.js` 15 pass, 1 fail (the shortcut, as before). axe-core, WCAG 2.2 A and
  AA, both schemes: no violations on the three pages or the bar. Looked at screenshots
  of the bar along the bottom, upright on a tablet, and wrapped on a phone.
- Not checked: the real iPad. Along the bottom the mark adds 36 px to the bar; on the
  1024 px wide test screen the bar is 962 px of the 1000 available, one row.

### 2026-12-19 - Lessons site and StaTools carry the new file, both deployed

- Both repos were added to the session. Their copies were byte-identical to the file
  on `master` before this week's work, so each was replaced with `src/presenter.js`
  unchanged: `public/presenter.js` in `statools` (commit `4ea12d9`) and
  `public/shared/presenter.js` in `Statistics-Lessons-Netlify` (commit `e27eb4b`, with
  its teacher and developer guides brought up to date; tracker note in `e6aeb07`).
- Checked before merging, each site served locally, tablet and phone sizes, synthetic
  pen: the four size buttons, a bold black and a fine red pen line, the laser up while
  the pen is down and gone 900 ms after the lift, no page errors. StaTools: built app
  on `/calculators/normal?present=1`, the corner buttons ride above the three-row bar
  on a phone, lint and its 55 unit tests pass. Lessons: lesson 1-2 from `public/`, host
  z-index 5900; its login widget could not load there (no route to the identity host).
- Merged into `main` in both at the user's request (fast-forward); both publish `main`
  by themselves. Netlify: lessons deploy `6b270f845b111ba9d37edb50`, production, ready,
  nine functions listed, and its `/shared/presenter.js` has the SHA-1 of `src/`.
  Vercel: the production deployment for `4ea12d9` reports success. Neither live page
  was opened in a browser from the session (their hosts are not reachable from it).
- State at the end of the day: this repo, the hosted file, the lessons site and
  StaTools carry the same `presenter.js`.

### 2026-12-19 - webpen.mdragon.studio live; themes, ink and laser deployed

- The user saved two access tokens on the cloud environment used for this work
  (Netlify, and Cloudflare DNS for the `mdragon.studio` zone), so the go-live was done
  from the session through both APIs. Nothing secret is in the repo.
- Netlify site `webpen-presenter`: custom domain set to `webpen.mdragon.studio`.
  Cloudflare zone `mdragon.studio`: CNAME `webpen` to `webpen-presenter.netlify.app`,
  DNS only. The Let's Encrypt certificate was issued about a minute later (expires
  2027-03-19, renews on its own); http redirects to https.
- Deployed only once the new host answered over HTTPS, from branch
  `claude/vigilant-galileo-lurv43` at `be91061` after `python scripts/sync.py`:
  the four files of `site/` plus `netlify.toml`, sent with the deploy API the way the
  CLI sends them (file list with SHA-1, then the files). Deploy `6b270b93def71708770c95cd`,
  production. The previous deploy was `6ae0e94c23b95b894c823c94`, should a rollback be
  needed.
- Checked live: `presenter.js` on `webpen.mdragon.studio` and on
  `webpen-presenter.netlify.app` both match `src/presenter.js` byte for byte, with the
  CORS, cache and nosniff headers; the pages carry the CSP and frame headers from
  `netlify.toml`, which itself answers 404. In Chromium the setup page loads light and
  dark with no errors and hands out code for the new host; that code, run on a local
  test page, fetched `https://webpen.mdragon.studio/presenter.js` and showed the bar
  with the four size buttons. Bookmarks made before the move load the new file from
  the old address.
- Merged into `master` afterwards the same day (fast-forward, asked for by the user), so
  `master` is what is live.
- Not done: the lessons site and StaTools still carry the old `presenter.js`; nothing tried on the iPad; the three public sites in
  `tests/bookmarklet.js` (no route from the session).

### 2026-12-19 - Black ink, four line sizes, and a laser that goes when the pen lifts

- Asked for by the user after teaching with it: the laser took too long to go, the pen
  needed black as well as red and blue, and one Thick switch was not enough; sizes had
  to run from very thin to thick and change in one tap. The laser keeps its look.
- Laser: `LASER_HOLD` 2000 to 400 ms and `LIFT_FADE` 300 to 250 ms. The trail stays for
  as long as the pen touches and is gone about 650 ms after the lift; the 400 ms is
  what lets two quick strokes join. This drops the scratch-note use ("12 + 7 = 19"
  written stroke by stroke in Laser); that is the Pen's job now. The header's laser
  rule says so. The hover trail (`LASER_LIFE`) and the drawing code are unchanged, and
  the line sizes do not apply to the laser.
- Ink is two tables in `src/presenter.js`. `PEN_COLORS` gained `black` (#111111); the
  color button walks the table in order (Red, Blue, Black) and its label is the key
  with a capital. `SIZES` replaces the `thick` flag: fine 1.5, normal 3.5, thick 7,
  bold 12 px for the pen and shapes, and 12, 22, 34, 48 px for the highlighter. Normal
  and thick are the old two values, so nothing drawn before changes. The bar has one
  button per size, a dot as wide as the line (`data-size`, an `aria-label`, 36x32 px),
  in place of Thick; the bar is about 110 px wider and wraps to two rows on an iPad
  held upright.
- State and `set()`: `state.size` (a `SIZES` id) replaces `state.thick`. `set()` takes
  `size` and any `PEN_COLORS` name; a saved or passed `thick: true|false` from an older
  copy is still read (thick or normal), and unknown names are ignored. The snapshot no
  longer carries `thick`.
- Popup: the color button walks the three colors, four size buttons in a row replace
  Thick. Setup page, README and store listing reworded (laser, colors, sizes).
- Tests: `inkTests` and `laserTests` in `tests/tests.js`, run by `suite.js` on the
  first local page; `lib.js` gained a pen that stays down, a lift on its own and
  `inkedRows` (the height of a line in canvas rows). Sizes measure 2, 4, 8 and 12 rows,
  the highlighter 12 and 48; the laser is still up 1.3 s into a held press and 120 ms
  after the lift, and gone 920 ms after it. Against the old file the new checks could
  not run at all (no color class, no size buttons). `shapeTests` assumed blue is
  followed by red; it now walks to red. The grip test dragged to x 400, out of the
  grip's reach when the bar is wide in this machine's font; it uses x 200. `LOCAL=1`
  skips the public sites.
- Results: `LOCAL=1 node suite.js` 60 pass, 1 fail (the cross-origin frame, no
  network; before the change 49 pass and the same network failures plus the grip).
  `node popup.js` 15 pass, 1 fail (the shortcut check, as before). `node themes.js` 20
  pass. axe-core on the bar and the popup in both schemes: no violations. Screenshots
  checked: bar flat, wrapped and upright, popup light and dark.
- `python scripts/sync.py` and `scripts/pack.py` run; `extension/presenter.js` matches
  `src/`. Nothing deployed, and the downstream copies (lessons site, StaTools) still
  carry the old file: see Next Steps.
- Not checked: a real Pencil. The 400 ms hold and the size of the dots as touch
  targets are guesses until tried on the iPad; both are one number each.

### 2026-12-19 - Light and dark themes for the setup page, the privacy page and the popup

- The setup page and the privacy page were light only and the popup was dark only,
  whatever the device asked for. All three now take their colours from CSS variables
  with a `prefers-color-scheme` block: the two pages are light by default and dark on a
  dark device, the popup stays dark like the bar by default and turns light on a light
  device. Each declares `color-scheme` so form controls and scrollbars follow.
- Popup: a pressed button was told apart from the others by its red fill alone, and red
  on the dark pill is under 3:1. A pressed button now also carries an inset ring, white
  on dark and near-black on light, 3.7:1 or more against the red and 17:1 against the
  popup.
- `src/presenter.js` not touched: the bar has no CSS animation to switch off and its
  colours already pass; it stays dark on every page so it reads over any content.
- New `tests/themes.js`: opens the three pages with the device set to light and to dark
  and reads the contrast of every piece of text against what is painted behind it
  (4.5:1), that each page paints its own background, and the pressed ring (3:1). 20
  pass, 0 fail; against the popup as it was, 3 fail. axe-core (WCAG 2.2 A and AA) in
  both schemes: no violations on the three pages or the bar. `node popup.js` 13 pass, 1
  fail (the shortcut check, as before). `node bookmarklet.js`: the two page checks
  pass; Wikipedia, BBC and GitHub not reachable from this machine.
- `python scripts/pack.py` rebuilt the zip with the new popup. Nothing deployed; the
  pages go out with the deploy in Next Steps. The store copy of the extension keeps the
  old popup until the next upload.
- Not checked: the bar worked with a keyboard alone, and the pages on the iPad in dark
  mode.

### 2026-12-19 - Address moved to webpen.mdragon.studio in the repo; not live yet

- Decided with the user: the hosted page and file move to `webpen.mdragon.studio`. The
  Netlify site stays `webpen-presenter`; only its public address changes.
- Changed: `SCRIPT_URL` in `bookmarklet/bookmarklet.js`, `homepage_url` in
  `extension/manifest.json`, the privacy policy URL in `store/listing.md`, both links in
  the README, and the outro line in `scripts/video.py`. `netlify.toml` names no host
  and is unchanged. `src/presenter.js` is untouched, so the downstream copies need
  nothing.
- The extension was never uploaded, so the version stays 0.2.0; the zip was rebuilt
  with `scripts/pack.py`.
- Checked in Chromium against local servers: the bookmarklet page offers code that
  requests `https://webpen.mdragon.studio/presenter.js`, the drag link carries the same
  code, and with `src/presenter.js` answered for that URL the bar shows on
  `tests/pages/fixed.html` with no page errors. The three public sites in
  `tests/bookmarklet.js` were not run: the session had no route to them.
- Not done, and the order matters (see Next Steps): the domain is not on the Netlify
  site, the DNS record does not exist, and nothing was deployed. The live page still
  hands out the netlify.app code, which keeps working.
- `docs/linkedin.mp4` and `.gif` still end on the old address; they change at the next
  recording.

### 2026-10-27 - Shapes and the movable bar deployed

- Committed `4e53c14` here, `6188aec` in StaTools, `f39f110` in the lessons site, and
  pushed all three. `netlify deploy --prod` for the hosted file (3 files) and the lessons
  site; the StaTools push built on Vercel. The live `presenter.js` on all three hosts
  hashes the same as `src/presenter.js`; StaTools live with `?present=1` builds the bar
  with the grip, the variable is set and its CSS has the `clamp()` rule, no page
  errors. Store zip rebuilt (`scripts/pack.py`), not uploaded.
- Session of 2026-10-27, in order: shapes (Box, Oval, Fill) and the bar variable, the
  movable bar and Fold, the promo video in the README, then commit, push and deploy of
  all three repos. Discussed, not built: a screenshot button (see Next Steps).
- State at the end of the day: this repo, the hosted file, the lessons site and
  StaTools carry the same `presenter.js` and are deployed. Nothing in this session has
  been tried on a real iPad yet; that is the first item in Next Steps.

### 2026-10-27 - Promo video in the README, with a script to rebuild it

- The LinkedIn promo (26 s, 1080x1350, no sound) is now `docs/linkedin.mp4`, and
  `docs/linkedin.gif` (432 px wide, 12 fps, about 1.2 MB) plays at the top of the
  README, linked to the mp4, since GitHub does not play a video file from the repo
  inline. `docs/demo.gif` moved down to The tools.
- `scripts/video.py` rebuilds both: the build that lived only in a session scratchpad,
  now reading `video/iphone.mp4` (the phone recording, gitignored) and `docs/demo.gif`,
  with the cut times and crops as constants. Rebuilt output checked frame by frame
  against the posted one.
- The video shows the bar before Box, Oval, Fill, the grip and Fold. Recording it again
  needs a new iPhone screen recording.

### 2026-10-27 - Movable bar: dock to any edge, upright on the sides; Fold to a tool pill

- Decided with the user: drag a grip and snap to the nearest edge, keeping the spot
  along it; Fold keeps the overlay on and the tool working; both remembered per tab
  like the other settings.
- `src/presenter.js`: a grip (dotted, first in the bar) and a Fold button. Dragging the
  grip with any pointer, pen included, docks the bar to the nearest edge: flat (flex,
  wrapping rows) along the top and bottom, upright along the left and right (a grid
  whose row count the script sets from the free height, so a phone on its side gets a
  second column; column-wrapping flexbox does not widen an absolute box everywhere). The
  spot along the edge is `state.dock.at`, a share of the free length, so it survives a
  rotation. A tap on the grip (or Enter) moves to the next edge, bottom, right, top,
  left. Fold swaps the bar for a pill with the tool's color and name ("Pen", "Box +
  Finger"); the pill drags the same way and a tap unfolds it; focus follows. The chip
  sits at the same spot. Move and up are taken on window during a drag, the click that
  trails a drop is ignored for 400 ms (iPad Safari can deliver it a task later), and the
  box is measured from the corner because an absolute box near the right edge shrinks to
  the room left of it and wraps. `state.dock` and `state.folded` persist and go through
  `Presenter.set`.
- `--webpen-presenter-bar` now means: px from the bottom edge to the top of whatever
  shows (bar, pill or chip) when it reaches into the bottom 80 px (`CORNER`), else 0px.
- Tests (`dockTests` in `tests/tests.js`, run on the fixed page): a real mouse drag to
  the right edge stands the bar upright; a synthetic pen drag lays it along the bottom,
  paints nothing, and the grip ends under the pen; grip taps go right then top; Fold
  shows the pill with "Pen" at the same spot and the pen still draws; the pill drags to
  the bottom left with the right variable; dock and fold are back after a reload; a tap
  on the pill unfolds there. `node suite.js` 91 pass, 1 fail (MDN unreachable);
  `node popup.js` 13 pass, 1 fail (the shortcut check). Screenshots checked at
  1200x800, 390x844 and 844x390 on every edge and folded.
- StaTools: corner buttons now all use the variable at every width, `clamp()` keeping
  the usual offset when the bar is away and the button on screen otherwise (the 64rem
  query is gone). 182 layouts against `vite preview` (home and Normal, 7 viewports, 6
  docks, folded and not): no overlap and no page errors except on 844x390 with an
  upright bar that fills that side, where the button sits under the bar; Fold reaches
  it. `npm run check` passes. Lessons copy updated and checked on lesson 1-2: dock right
  and fold come back after a reload, z-index 5900, no errors.
- Docs: README (Move, Fold, the variable), store listing, setup page, privacy page
  (where the bar sits is a kept setting). Not committed, not deployed.

### 2026-10-27 - Shapes: Box and Oval, outlined or filled; bar height for host pages

- `src/presenter.js`: two new modes, `rect` (Box) and `ellipse` (Oval), and a Fill
  toggle, in the bar and the popup. A shape is dragged corner to corner in any
  direction, takes the pen's color and Thick width, and becomes a square or circle when
  its sides differ by less than 12% (`SNAP`), since a pen has no Shift. Stored in
  `strokes` as `{mode, color, width, fill, pts: [corner, corner]}` in page coordinates,
  so scroll anchoring, Undo and Clear needed nothing new. Fill paints the pen color at
  22% alpha. Erase removes a shape whole when the eraser touches its outline, or its
  inside when filled (an oval is tested as a 48-sided polygon). A drag under 4 px is a
  slip and leaves no shape and no undo step. `state.fill` is persisted and accepted by
  `Presenter.set`; `frameState` knows the new modes, so a frame in Box mode does not
  take its pen for a laser tap.
- The bar has 13 buttons now and wraps to three rows below about 390 px (top 124 px
  above the bottom instead of 88), past StaTools' fixed 6.5rem. Decided: the overlay
  publishes `--webpen-presenter-bar` on `<html>` (px from the bottom edge to the top of
  the bar, or of the chip while hidden), written only when it changes; a site lifts its
  own buttons with `calc(var(--webpen-presenter-bar) + 1rem)`. Documented in the header
  comment, README and CLAUDE.md.
- Tests: `shapeTests` in `tests/tests.js` on the fixed page (outline, empty inside,
  square snap, an oval dragged backwards with its tint, erase inside filled vs outlined,
  erase on an edge takes the box whole, Undo, scroll, a slip leaves no undo step,
  Clear); suite checks that the variable matches the bar at 1200 and 360 px and the
  chip when hidden; a box drawn inside the same-origin iframe paints on top and its tap
  clicks nothing; popup Box plus Fill. `node suite.js` 81 pass, 1 fail (MDN unreachable);
  `node popup.js` 13 pass, 1 fail (the shortcut check, as before). Port 8765 was taken
  by another local app this session, so both ran from copies pointed at 8775.
- Found while testing, not changed: every pen lift in any mode restarts the laser hold
  (`released`), so a laser note stays on screen as long as the pen keeps lifting within
  two seconds in Pen or Box mode, and Clear does not remove it.
- Downstream: the lessons copy and StaTools' `public/presenter.js` replaced with the new
  file. StaTools' `index.css` now uses the variable (fallback 88px) for the voice, tutor
  and chat buttons, and the right-side query grew from 52rem to 64rem because the one-row
  bar (about 707 px) met the tutor button between 832 and about 970 px. Checked against
  `vite preview`: 90 layouts (home, Normal, Binomial; 360 to 1440 px; bar and chip) with
  no overlap and no page errors; `npm run check` passes. Lessons checked locally on
  lesson 1-2: z-index 5900, one host, a filled box and a snapped circle paint, no
  errors. Nothing committed, pushed or deployed yet in any of the three repos.

### 2026-10-26 - Embedded in StaTools

- statools.mdragonsolutions.com sends `script-src 'self'`, so the bookmark could not
  load the hosted file there. StaTools now serves its own copy; the bookmark finds
  `window.Presenter` and only calls `show()`. Details and checks are in that repo's
  local TRACKER; listed under Conventions as a downstream copy.
- Pushed (`b1f605b` there); Vercel deployed it from `main` on its own about 40 s
  later. Checked live on an iPhone 13 viewport: no overlay for a plain visitor,
  `/calculators/normal?present=1` shows the chip, the bar stays open after navigating
  to All Calculators, the voice button sits at 104 px above it, no CSP refusals or
  page errors, and the live `/presenter.js` matches `src/` byte for byte.
- State at the end of the day: this repo, the hosted file, the lessons site and
  StaTools all carry the same `presenter.js` and are deployed. Open items are in
  Next Steps (iPad checks, the store upload).

### 2026-10-26 - Hosted file and lessons site deployed

- `netlify deploy --prod` here twice (the final-check fixes, then the rename); the live
  `presenter.js` matches `src/` byte for byte and the setup page title reads
  WebPenPresenter.
- Lessons site: copy updated, checked locally with Playwright on lesson 1-2 (no overlay
  for a student, the chip within the poll once `Session.instructor` is set, z-index
  5900, a pen stroke paints, the bar survives a reload, `?present=1` opens the chip, no
  page errors), then its 6 pending commits pushed and `netlify deploy --prod` run there
  (the site is not linked to Git, so a push alone does not deploy). Live
  `/shared/presenter.js` matches `src/`.

### 2026-10-26 - Product name written as one word: WebPenPresenter

- Display name changed from "WebPen Presenter" (and the short "WebPen") to
  "WebPenPresenter" in the manifest name and toolbar title, the popup, the setup and
  privacy pages, the store listing, the README, CLAUDE.md and the header of
  `src/presenter.js`. Identifiers stay as they were (`webpen-presenter` storage key,
  message tag and `data-webpen-presenter` marker, the Netlify and GitHub URLs), and
  older entries in this log keep the old spelling. Store zip rebuilt.

### 2026-10-26 - Final check fixes: pages can no longer switch the extension on

- A whole-repo final check found that the extension's copy took its state from the
  page's own sessionStorage and from `?present=1`, both written by the page, so any page
  could build the overlay already on, hide the bar with CSS and read the mouse and pen
  points its cross-origin embeds forwarded. `src/presenter.js` now tells a page's own
  copy (script tag or bookmark, which have a `currentScript`) from the extension's
  (none): only the former reads or writes sessionStorage or honors `?present=1`. The
  extension keeps the top frame's last state in `chrome.storage.session`, keyed by tab
  and origin (the scope sessionStorage had), cleared on tab close; `content.js` asks for
  it before its first report and restores it. New permission: `storage`, justified in
  `store/listing.md`; README, privacy page and listing text updated.
- Two copies on one page (a site that embeds the file, plus the extension) each built
  an overlay, so one laser tap clicked twice. The first copy to build marks `<html>`
  with `data-webpen-presenter`; the other stays unbuilt, its `show`/`toggle`/`set` do
  nothing and its state says `yielded`, which the popup turns into a note.
- Points from a CSS-scaled iframe are mapped through the scale (bounding box against
  `offsetWidth`/`offsetHeight`) and clamped inside the visible box.
- The frame token is made only by the extension's copy; the comment now says it filters
  stray traffic and that clamping plus no remote taps is the boundary. sessionStorage
  key renamed `presenter` to `webpen-presenter`. The setup page's copy button opens the
  code box and reports when the fallback copy fails. `sync.py` rebuilds `site/` from
  scratch. The rig uses a temporary profile Playwright deletes; `suite.js` reuses
  `tests.js` instead of a copy of it; `shots.js` and `tests/README.md` say screenshot-2
  is pasted together by hand; `tests/package-lock.json` committed.
- New suite cases: settings back after a reload, a fresh tab whose page seeds the
  storage keys and opens `?present=1#present` (no host, no frame messages), a page that
  embeds its own copy (`tests/pages/embed.html`: one host at z 5900, the extension
  yields, one tap is one click), a half-scale iframe. `node suite.js` 78 pass, 0 fail;
  `node popup.js` 12 pass, 1 fail (the shortcut check, as before); `node bookmarklet.js`
  BBC passes, Wikipedia and GitHub blocked by CSP as before. The setup page's copy
  button checked with and without the clipboard API. Store zip rebuilt with
  `scripts/pack.py`.

### 2026-10-21 - README rewritten around a recorded demo

- `tests/demo.js` drives the extension on the Wikipedia normal distribution article
  and saves a PNG per step (laser hover and a "12" note that fades, a highlight, a red
  circle, a thick blue wave, an erase and its undo, a scroll that shows marks anchored,
  Clear, Hide), 90 frames with per-frame hold counts in `frames.json`. `scripts/gif.py`
  scales them to 960 px, quantizes to one 128-color palette and writes `docs/demo.gif`
  (909 KB). Both are documented in `tests/README.md` and the README itself.
- `README.md` rewritten for a reader deciding whether to use it: the demo first, who it
  is for, one line per tool, a table of where it works (iPad bookmark against the
  extension, input, sites, embeds), a "Safe by design" section stating what it does not
  do and the frame hardening in plain words, how to get it, a short developer section
  with the embed snippet and the scripts, author and license.

### 2026-10-21 - Overlay made independent of the lessons site

- Decided: WebPen is its own product and this repo is the only source of
  `presenter.js`. The lessons site (see Conventions) now embeds the file unchanged.
- `src/presenter.js`: the `window.Session` hook and its one-second poll are gone; the
  header comment, the Finger tooltip and the tap-through note no longer talk about
  lessons. `Z_INDEX` comes from a `data-z-index` attribute on the embedding script tag
  (`zIndexFromTag()`, default 2147483000; a content script has no currentScript and
  always gets the default). Activation is now only `?present=1`/`#present`,
  `Presenter.show()` or `Presenter.enable()`.
- `README.md`, `CLAUDE.md`, `store/listing.md`, `tests/README.md` and
  `tests/bookmarklet.js` (the `LESSON=1` option) no longer mention the lessons site.
- Lessons repo: `public/shared/presenter.js` is now byte-identical to `src/`; the
  Session poll moved to a new `public/shared/presenter-instructor.js`, and the 12 lesson
  pages load `presenter.js` with `data-z-index="5900"` followed by the instructor
  script (CRLF kept). Checked with Playwright on lesson 3 served locally: the host gets
  z-index 5900, and setting `Session.instructor` opens the chip within two seconds, no
  page errors. Committed there, not pushed, not deployed.
- Extension suite re-run after the change: 73 pass, 0 fail. Hosted file redeployed
  (`netlify deploy --prod`) and the store zip rebuilt with `scripts/pack.py`.
- Checked whether "WebPen" is a known brand: three web searches (trademark, Chrome
  extensions, stylus products) found no product, company or registered mark by that
  name; a USPTO search at tmsearch.uspto.gov and a search of the Chrome Web Store itself
  are the two checks worth doing by hand before publishing.

### 2026-10-21 - Store package built and checked

- `scripts/pack.py` writes `webpen-presenter-0.2.0.zip` (ignored by git) with the
  extension files at the top level and forward slashes in the entry names; a first
  attempt with PowerShell's Compress-Archive stored `icons\icon128.png`, which the Web
  Store would not resolve. Checked: the zip's presenter.js is byte-identical to `src/`,
  the manifest carries `scripting` and `<all_urls>` only, icon 128x128, screenshots
  1280x800, summary 119 characters, privacy URL answers 200, and no `innerHTML`, `eval`,
  `fetch` or `http://` anywhere in the extension files.
- Decided: no subresource integrity for the bookmark; 2FA on Netlify and GitHub is the
  protection. Decided: this repo is the source of `presenter.js`, the lessons site
  receives a copy on each change.

### 2026-10-21 - Deployed; setup page rewritten for non-technical readers; author and MIT license

- `netlify deploy --prod` from `site/` (deploy 6ad8d99cd17160cf0bc8171d). Checked live
  with curl: the CSP, HSTS (Netlify adds `preload`), `X-Frame-Options: DENY` and
  nosniff headers are served on `/`; `/presenter.js` keeps max-age 300 and open CORS
  and is byte-identical to `src/`. `tests/bookmarklet.js` re-run with `HOSTED=1`
  against the live file: BBC passes every check, Wikipedia and GitHub blocked by CSP
  as before. The CSP did not break the page: the copy button, the drag link and the
  code textarea all come from `bookmarklet.js`.
- `bookmarklet/index.html` rewritten in plain language: what it is in one line, the
  iPad setup as three numbered steps (save the bookmark, copy the code with one
  button, paste it over the address), the code itself folded away under "Show the
  code", computer setup, a "Use it in class" section with one plain sentence per tool,
  and "If it does not work". Same ids and the same `bookmarklet.js`, so the harness
  and the generated code are unchanged.
- Marked as Jose Mondragon's work under the MIT License: `LICENSE` added, a section in
  `README.md`, a footer line on the setup and privacy pages, `"author"` in
  `manifest.json`, and a first line in the header comment of `src/presenter.js`
  (ported to the lessons copy as well, so the files still differ only in `Z_INDEX`).

### 2026-10-21 - Security review: frame messages hardened, permissions and listing aligned, site headers

- Review of the overlay, the extension, the bookmarklet page and the Netlify config. One
  finding mattered: the top frame accepted any `postMessage` tagged `webpen-presenter`
  from any iframe in the page, passed its coordinates through unclamped, and in Laser
  mode replayed the tap with `elementFromPoint().click()`. An ad or embed could click any
  element of the page around it while the bar was on, across origins. Same listener in
  the bookmarklet.
- `src/presenter.js`: the top frame makes a random token (`crypto.getRandomValues`) and
  ships it in `Presenter.state()`, so it reaches frames only over the carrier's own
  channel (`webpen-state`), which pages cannot read; a frame echoes it in every message
  and the top frame drops messages without it. The bookmarklet gives out no token, so it
  ignores every message (the page could still read it from `Presenter.state()` there,
  which only buys it what the next two rules allow). Each message is rebuilt field by
  field: type whitelisted, coordinates finite and clamped to the sender's box, at most
  `MAX_REMOTE_POINTS` (64) coalesced points, pointerType whitelisted. A remote event
  carries `remote: true` and never sets a tap, so a frame can at most draw inside its
  own area. Also: the `window.Session` poll (1 s for two hours) now runs only when the
  file is loaded by a page's script tag (`document.currentScript`), never as a content
  script, and `enable()` clears it; the bookmarklet's `Presenter.show()` does that.
- `extension/background.js`: `webpen-state` accepted from frame 0 only, `webpen-popup`
  only from an extension page (`sender.url` under `chrome.runtime.getURL("")`, which
  keeps the test's popup-as-tab working). Not reachable from pages before either, no
  `externally_connectable`; defense in depth.
- `manifest.json`: `activeTab` dropped, it was redundant next to `<all_urls>` host
  permission plus content scripts on every page, and `store/listing.md` justified it as
  if the overlay were injected on demand. The listing and `privacy.html` now say what
  ships: a content script on every page and frame, inert until the button or shortcut,
  needed so frames forward the pen; `scripting` re-injects tabs open before install.
  The privacy page also says that the bookmark's download shows Netlify the IP and,
  subject to the page's referrer policy, the page address.
- `netlify.toml`: HSTS, `X-Frame-Options: DENY`, and a CSP (`default-src 'none'`,
  scripts from self, inline styles allowed). For that the bookmarklet page's inline
  script moved to `bookmarklet/bookmarklet.js`; `sync.py` copies `.js` from
  `bookmarklet/` too and `tests/bookmarklet.js` reads `SCRIPT_URL` from the window.
- Tests: `tests/pages/frames.html` has a top-level button with a click counter and
  `suite.js` forges two messages from the same-origin iframe aimed above its box: without
  the token nothing paints and nothing is clicked; with the token (read through the
  service worker) the dot lands on the frame's corner, the button pixel stays clear and
  the counter stays 0. Suite: 73 pass, 0 fail. `popup.js`: 12 pass, the shortcut check
  fails as before (no key in the test profile). `bookmarklet.js`: BBC passes, Wikipedia
  and GitHub blocked by CSP as before.
- Ported to the lessons copy (`../Statistics-Activities-Netlify/public/shared/presenter.js`,
  Z_INDEX 5900) together with `Presenter.set`, so the two files differ only in that line.
  Logged in its tracker. The lessons load the file with a script tag, so their
  `Session` poll keeps working.
- Not deployed: `site/` needs `netlify deploy --prod` for the hosted file, the headers
  and the privacy page. Not decided: subresource integrity for the bookmark
  (`s.integrity`, CORS header already allows it) would pin the hosted file but force a
  new bookmark on every release. Keep 2FA on the Netlify and GitHub accounts; the
  bookmark is a standing trust in that host.

### 2026-10-20 - Netlify site created and deployed

- `netlify sites:create --name webpen-presenter` (team mondradev's team, project id
  cbb3ede7-5042-4ca1-812a-2af9f28fb568, admin at
  https://app.netlify.com/projects/webpen-presenter) and `netlify deploy --prod` from
  `site/`. Live: https://webpen-presenter.netlify.app/ (bookmarklet page),
  `/presenter.js` (byte-identical to `src/`, served with max-age 300 and open CORS),
  `/privacy.html`. The folder is linked (`.netlify/`, ignored by git), so later deploys
  are `python scripts/sync.py` then `netlify deploy --prod`.
- The bookmarklet harness re-run with `HOSTED=1` against the live file: BBC passes
  every check; Wikipedia and GitHub blocked by CSP as before.

### 2026-10-20 - Extension polish: icons, popup, keyboard shortcut, store listing

- Icons 16/32/48/128 drawn by `scripts/icons.py` (Pillow): dark rounded tile, white
  stroke, red laser dot. Re-run the script to regenerate; the PNGs are committed.
- The toolbar button now opens `popup.html`, a copy of the bar for mouse users (show or
  hide, Laser, Mark, Pen, color, Thick, Erase, Undo, Clear, Finger). Every button sends
  one command through the service worker to the tab the popup was opened on and
  repaints from the state the page returns; a page that refuses scripts (chrome://, the
  Web Store) disables the buttons with a note. Because a popup swallows the toolbar
  click, the on-page toggle moved to a keyboard command, `toggle-bar`, suggested as
  Alt+Shift+P. `background.js` has one `command()` path for both (inject on demand,
  then send); `content.js` answers a single `webpen-cmd` message type (toggle, show,
  hide, undo, clear, set). `Presenter.set({mode, color, thick, allInput})` added to the
  overlay for this; synced to `extension/` (not yet ported to the lessons copy, it is
  additive and the lessons never call it).
- Tested with the harness: popup opened as a page aimed at the test tab, each button
  checked against the page's bar state and canvas pixels (12 checks pass), the toggle
  command message shows the bar, the browser-page note appears. The full five-site
  suite re-run after the protocol change: 61 pass, MDN still unreachable. The harness
  taught one thing worth keeping: a hidden tab gets no animation frames, so the page
  under test must stay in front or the overlay never repaints.
- `chrome.commands.getAll()` in the test profile reports `toggle-bar` without a key, so
  the Alt+Shift+P binding could not be confirmed there. Check once in a real profile at
  chrome://extensions/shortcuts after loading unpacked.
- `store/listing.md`: summary, description, category, single-purpose statement,
  permission justifications, data-usage answer, privacy policy URL (on the Netlify site),
  packaging steps. `store/screenshot-1.png` and `-2.png` (1280x800) captured by the
  harness on the Wikipedia normal distribution article with highlighter, pen, laser note,
  the bar, and the popup pasted in.

### 2026-10-20 - Hosting prepared: Netlify site folder, deploy left to run by hand

- `netlify.toml` publishes `site/`, no build command, short cache and open CORS on
  `/presenter.js`. `scripts/sync.py` now also assembles `site/` (presenter.js plus every
  page in `bookmarklet/`, so `/` is the bookmarklet page and `/privacy.html` the privacy
  note the store listing needs); `site/` and `.netlify/` are ignored by git.
- Site name chosen: `webpen-presenter` (`https://webpen-presenter.netlify.app` returned
  Netlify's 404, so it was free at the time of writing). `SCRIPT_URL` already points at
  it. Nothing has been created or deployed. To go live, from this folder:

      python scripts/sync.py
      netlify sites:create --name webpen-presenter
      netlify deploy --prod

  then open https://webpen-presenter.netlify.app/ and tap the bookmark on a BBC
  article. If the name is taken, pick another in `sites:create` and change `SCRIPT_URL`
  in `bookmarklet/index.html` to match before deploying.
- The lessons site keeps its own copy at `/shared/presenter.js`; the bookmark no longer
  depends on it.

### 2026-10-20 - Bookmarklet checked in desktop Chromium; exact iPad steps written

- Harness: plain Chromium (no extension) opens `bookmarklet/index.html` from a local
  static server, reads the code the page offers, runs it on each site and then runs the
  same pen checks as the extension suite (laser, red and blue pen, mouse ignored, erase,
  undo, scroll, clear, second tap keeps the bar without a second script tag). While the
  file is not hosted yet, the harness answers the hosted URL with the local
  `src/presenter.js` through a request route (an https page refuses an http script, so
  a plain local server cannot stand in).
- Results: BBC News and a lesson page from the lessons site served locally pass every
  check. Wikipedia and GitHub never load the script: both send a Content Security Policy
  with a `script-src` list. Headers checked with curl for the sites an instructor is
  likely to open: blocked are GitHub, Wikipedia, YouTube, Google Docs, GeoGebra; open
  are BBC, Desmos, Khan Academy, Canvas LMS, Excalidraw. Listed on the page.
- `bookmarklet/index.html` rewritten: numbered iPad Safari steps (Share, Add Bookmark,
  then Edit the bookmark and paste the code over its address; Favorites bar tip),
  computer steps (Ctrl+Shift+B, drag the button), use steps, limits (CSP sites, iframes
  under the bookmark), privacy line. `SCRIPT_URL` now points at the project's own host,
  `https://webpen-presenter.netlify.app/presenter.js`, which does not exist until the
  deploy in the next entry runs; until then the bookmark loads nothing.
- Needs the real iPad: the bookmark editing steps follow the current iPadOS Safari
  layout (book icon, Edit at the bottom of the bookmarks list) and should be walked once;
  tap the bookmark on a BBC article and confirm the bar appears and the pencil draws.

### 2026-10-20 - Extension tested on five sites; shadow root, window capture, iframes

- Test rig (`tests/`, see its README): Playwright drives the
  bundled Chromium with `--load-extension` (branded Chrome 137+ ignores that flag, so the
  harness must use Playwright's Chromium), toggles the bar the way the toolbar button
  does (a message to the top frame from the service worker), dispatches synthetic
  PointerEvents of pointerType "pen" and "mouse", and reads pixels back from the overlay
  canvas. Local pages cover a sticky header at z-index 9999, a global
  `button{display:block;width:100%}` rule, a page that listens to pointerdown on
  document, a body with a transform, and a page with a same-origin and a cross-origin
  (YouTube) iframe. Live sites: Wikipedia, BBC News, Excalidraw, GeoGebra calculator.
  MDN was unreachable from this machine (connection reset, also with curl), not a bug.
- What broke and the fix, all in `src/presenter.js`:
  - The page's own `button` CSS restyled the bar (buttons 588 px wide, bar 364 px tall).
    The canvas and the dock now live in an open shadow root on one `div.presenter-host`
    appended to `<html>`, with `:host{all:initial}` so nothing inherits in either. The
    host carries the only z-index (`Z_INDEX`); canvas and dock stack inside it. Appending
    to `<html>` instead of `<body>` also survives a transformed body, which otherwise
    pins position: fixed to the page.
  - A page that registered a capture listener on `document` before the overlay saw every
    pen event. Input listeners moved from `document` to `window` (capture), which runs
    first; `isUi()` reads `composedPath()[0]` because events from the shadow tree reach
    window retargeted to the host.
  - A pen over an iframe never reached the top document. The extension now injects in
    every frame (`all_frames`); inside a frame the script builds no UI, captures the pen
    with the same rules and forwards the points to the parent with postMessage, which
    maps them through the iframe's box and draws (top) or forwards again (nested). The
    frame learns on/off and mode only through `Presenter.frameState()`, fed by
    `content.js` from the top frame through the service worker, never from postMessage,
    so a page cannot switch the capture on or read pen positions inside an embed unless
    the instructor turned the bar on. Laser taps inside a frame are replayed by the
    frame itself (`tapThrough` at the top skips iframes).
  - A toolbar click before `document_idle` injected the scripts a second time and the
    second `onMessage` listener undid the first toggle. `content.js` now guards with
    `window.webpenBound` and calls the new `Presenter.toggle()` instead of poking at
    `.presenter-bar` (which the shadow root hides anyway). `host_permissions` added so
    the on-demand injection also works without a fresh gesture.
- `Presenter` API grew: `toggle()`, `shown()`, `state()`, `onChange(fn)`, `inFrame`,
  `frameState(s)`. Existing calls unchanged.
- Ported to the lessons site by hand (`Z_INDEX` 5900 there, nothing sits between 5900
  and 5950 so one host replaces the old canvas/dock pair) and logged in its tracker. The
  lessons copy was checked with the same pen harness on lesson 3 served locally; not
  deployed.
- Still needs the iPad: pencil over a YouTube or Desmos embed in Safari (the bookmarklet
  cannot inject into cross-origin frames, so only same-document content draws there),
  and a sanity pass that the shadow-root bar still follows pinch zoom.

### 2026-10-20 - Project created from the lessons overlay

- `src/presenter.js` copied from the lessons site as of its 2026-10-20 state (visual
  viewport geometry, pen colors, thick toggle, undo, erase, laser tap-through, fading
  laser notes). Only change: z-index raised to 2147483000 / 2147483001 so the overlay
  sits above any site's own layers (the lessons copy keeps 5900 so its login gate stays
  on top).
- `bookmarklet/index.html`: copy-the-code page with iPad steps; the bookmark loads the
  script from the lessons site for now (`SCRIPT_URL`).
- `extension/`: Manifest V3 skeleton. `presenter.js` + `content.js` as content scripts
  on all URLs, `background.js` toggles the bar from the toolbar button and injects the
  scripts on demand for tabs opened before the install. No icons yet.
- `scripts/sync.py` copies `src/presenter.js` into `extension/`.
- Nothing tested yet in this repo (the overlay itself was tested inside the lessons).

## Next Steps

- [ ] On the iPad, the 2026-12-20 mark: the bar along the bottom still fits one row
      in landscape (the mark adds 36 px), and upright the grip beside the mark is
      still easy to grab with the Pencil and with a finger.
- [ ] `HOSTED=1 node bookmarklet.js` from `tests/` on a machine that reaches Wikipedia,
      BBC and GitHub, then the iPad check below.
- [ ] Keep `webpen-presenter.netlify.app` serving `/presenter.js`: bookmarks made before
      the move carry that address inside them. Do not rename or delete the Netlify
      site, and do not redirect that file.
- [ ] Open the lessons site and StaTools once with `?present=1` and confirm the bar
      with the four size dots and the mark shows; the 2026-12-19 and 2026-12-22
      deploys were confirmed through the hosts' APIs only.
- [ ] On the iPad, the 2026-12-19 changes: the laser goes soon after the lift and two
      quick strokes still join (`LASER_HOLD`); black ink; each size dot with the Pencil
      and with a finger; the wrapped bar when the iPad is upright.
- [ ] NEXT SESSION, on the iPad, live sites: Box and Oval with the Pencil; drag the
      grip and the folded pill with the Pencil and with a finger; check that a drop
      never triggers the tap, and that the bar stays docked through pinch zoom and
      rotation. On StaTools, check that the corner buttons ride above the bar.
- [ ] The popup has no Fold or dock control yet; add one if mouse users ask.
- [ ] Minor since the hold became 400 ms (2026-12-19): every pen lift in any mode still
      restarts the laser hold, and Clear does not remove a laser trail.
- [ ] Re-record the promo with the new bar (shapes, grip, Fold): a new iPhone screen
      recording into `video/iphone.mp4`, new `PHONE_CUTS`, then `python scripts/video.py`
      and `node tests/demo.js && python scripts/gif.py` first for the desktop part.
      The outro already reads `webpen.mdragon.studio` in the script; the rendered
      files do not until this is done.
- [ ] Idea, not decided: a screenshot button. Discussed on 2026-10-27; recommendation
      is to wait. Only the extension can capture the page (`captureVisibleTab`, already
      covered by its host permission): visible viewport only, the bar hidden during the
      capture, saved as a PNG. The bookmark and embedded copies cannot capture page
      pixels without a library, and iPad Safari has no screen-capture API, but the
      iPad's own screenshot (Pencil swipe from a corner) already includes the marks. A
      capture can hold student data from an LMS page, so the privacy page and listing
      would need a line. If built: an extension popup button, after the store upload so
      the submitted listing does not change mid-review.
- [ ] On the iPad, open a lesson as instructor on statistics-lessons.netlify.app and
      write with the Pencil (the lessons site went live on 2026-10-26 without it).
- [ ] Confirm the bookmark loads from the new host on the iPad.
- [ ] Load `extension/` unpacked in a real Chrome profile once: confirm the icon, the
      popup from the toolbar, and that Alt+Shift+P is bound at chrome://extensions/shortcuts.
      Then upload `webpen-presenter-0.2.0.zip` with the text in `store/listing.md`.
- [ ] Before publishing, search "WebPen" at tmsearch.uspto.gov and in the Chrome Web
      Store once by hand.
- [ ] iPad checks listed under the 2026-10-20 entry above.
- [ ] Later: Safari Web Extension wrapper (Xcode) so the iPad gets a real toggle
      without a bookmark.

## Conventions

- No emojis. Plain hyphens. Commits carry no tool attribution.
- Log every session here in the same commit.
- Test with a local static server and synthetic "pen" pointer events plus canvas pixel
  reads; anything about touch, pinch zoom or Safari needs the real iPad.
- Downstream copies of `src/presenter.js`, to receive the file unchanged after a
  change here, each with its own deploy: the Statistics Lessons site
  (`../Statistics-Activities-Netlify/public/shared/presenter.js`, loaded with
  `data-z-index="5900"` and followed by its own `presenter-instructor.js`) and StaTools
  (`../statools/public/presenter.js`, plain script tag in `index.html`, deployed on
  Vercel; its CSS keys off `data-webpen-presenter` on `<html>` to move
  its corner buttons, so keep that attribute). This list is the only place in the repo
  that names them.
