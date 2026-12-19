# Chrome Web Store listing

Paste these into the developer dashboard. Fields in the order the dashboard asks for
them. Edge Add-ons takes the same text.

## Product details

Name: WebPenPresenter

Summary (132 characters max):

Laser pointer, highlighter, pen and shapes over any web page, so a screen share shows what you point at and write.

Description:

WebPenPresenter puts a small tool bar on any web page and lets you draw over it while
you share your screen on Zoom, Teams or a projector. It is made for instructors who
teach from a browser: a textbook site, a calculator, a slide deck, a news article.

Tools:

- Laser: a red dot with a trail that stays while the pen touches the screen and is gone
  about half a second after you lift. A quick tap presses the button under the dot, so
  you can point and click with the same pen.
- Mark: a translucent yellow highlighter that stays until you clear it.
- Pen: a red, blue or black line that stays until you clear it, in four sizes from a
  hairline to a bold stroke, one tap each.
- Box and Oval: drag corner to corner for a rectangle or an ellipse; nearly even sides
  snap to a square or a circle, and Fill tints the inside.
- Erase: rub out part of a line, or a whole shape.
- Undo and Clear.
- Finger: lets a finger or mouse draw too, for tablets without a pen.
- Drag the bar to any edge, upright on the sides, or fold it into one small button that
  keeps the current tool.

Marks are anchored to the page, so they stay put when you scroll. With a pen (Apple
Pencil, Surface Pen, Wacom), the pen draws and fingers keep scrolling and tapping the
page. With a mouse, the laser follows the pointer and clicks go through; use Finger
mode to draw with the mouse.

The toolbar button opens a popup with the same tools for mouse users; Alt+Shift+P shows
or hides the bar on the page. Embedded videos, calculators and other iframes can be
drawn over too.

The extension sends nothing anywhere and keeps no history. It only draws.

Category: Education

Language: English

## Privacy

Single purpose: draw a laser pointer, highlighter and pen over the current web page
for screen sharing.

Permission justifications:

- Host permission (all sites): the overlay is a content script on every page and in
  every frame. The instructor picks the site to draw over at presentation time, and
  embedded videos and calculators (iframes) have to forward the pen to the page around
  them, which only works when the script is already in each frame when it loads. The
  script builds nothing and reads nothing until the toolbar button or the shortcut is
  pressed; it never touches page content.
- scripting: inject the overlay into a tab that was open before the extension was
  installed, or whose scripts have not finished loading, when the button is pressed there.
- storage: keep the bar's settings (shown or hidden, tool, color, thickness) for the
  tab and site, so the bar stays on from page to page. Session storage only, emptied
  when the browser closes, and out of reach of web pages.
- No remote code: the overlay script ships inside the package.

Data usage: the extension does not collect or transmit any user data. Tool settings
(shown or hidden, laser or pen, color, thickness) are kept in the extension's session
storage per tab and site, cleared when the tab closes and when the browser closes.

Privacy policy URL: https://webpen.mdragon.studio/privacy.html

## Assets

- Icon 128x128: extension/icons/icon128.png
- Screenshots 1280x800 (at least one): store/screenshot-1.png (laser note over a
  page), store/screenshot-2.png (pen and highlighter with the popup open).
- Small promo tile 440x280: optional, skip for the first submission.

## Packaging

Run `python scripts/sync.py`, then `python scripts/pack.py`, which writes
`webpen-presenter-<version>.zip` in the repo root with the files at the top level
(manifest.json, background.js, content.js, presenter.js, popup.html, popup.js, icons/).
Upload that zip. Do not zip with PowerShell's Compress-Archive: its entry names carry
backslashes and the store then cannot find the icons.

## Updating a published version

1. Raise `"version"` in `extension/manifest.json` (the store refuses a zip with a
   version it already has).
2. `python scripts/sync.py`, then `python scripts/pack.py`.
3. In the developer dashboard open the item, go to Package, upload the new zip. The
   listing text and screenshots stay as they are.
4. Submit for review. Installed copies update on their own once it is approved.

The bookmark needs no store: `netlify deploy --prod` after `sync.py` and every bookmark
loads the new file on its next tap.
