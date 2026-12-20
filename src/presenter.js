/* WebPenPresenter, by Jose Mondragon. MIT License.
   Drawing overlay for teaching from a tablet over a screen share. Zoom shares pixels
   only, so a pencil hovering over a shared page is invisible to the room unless the page
   itself draws it. This script draws it: a small "Pointer" chip opens a tool bar with
   Laser, Mark, Pen, Box, Oval, a pen color, four line sizes, Erase, Clear, Finger and Hide.

   Carriers: the browser extension and the bookmarklet call Presenter.show(). A site can
   also embed the file itself with <script src="presenter.js"></script>; it then shows
   the chip when the page is opened with ?present=1 (or #present), or when the site calls
   Presenter.show() or Presenter.enable() from its own instructor check. The extension's
   copy shares the page's URL and sessionStorage, both written by the page, so it ignores
   them and gets its tab settings back from the extension instead; otherwise any page
   could switch it on. One copy per document: when the page's own copy and the
   extension's both run, whichever builds first keeps the page. The file is
   self-contained (it injects its own styles, needs no library and no other file) and
   knows nothing about any host page. The canvas and the bar live in a shadow root on one
   host element appended to <html>, so the page's own CSS (global button rules, body
   transforms) cannot reach them. The host element's z-index is the only knob a site may
   need: a data-z-index attribute on the script tag lowers it below the site's own
   overlays. In return the overlay tells the page how tall it is: --webpen-presenter-bar
   on <html> holds the px from the bottom edge to the top of whatever it shows (the bar,
   the folded pill or the chip) when that reaches into the bottom CORNER px, and 0px
   otherwise, so a site can lift its own bottom buttons with
   calc(var(--webpen-presenter-bar) + 1rem) however many rows the bar wraps to.

   Dock rule: the bar starts at the bottom left. Its grip drags it to any edge, where it
   lies flat along the top or bottom and stands upright along the left or right; a tap on
   the grip (or Enter) moves it to the next edge instead, for keyboards and for a pen that
   would rather not drag. The spot along the edge is kept as a share of the free length,
   so it survives a rotation or a window resize. Fold shrinks the bar to one pill showing
   the current tool, which keeps drawing; the pill drags like the grip and a tap unfolds.
   Both settings persist with the others.

   Frames rule: when this file runs inside an iframe (a carrier such as the extension can
   load it in every frame) it builds no UI. It captures the pen the same way and forwards
   the points to the parent window with postMessage, which maps them through the iframe's
   box and either draws them (top frame) or forwards again. The frame learns whether the
   presenter is on through Presenter.frameState(), which the carrier feeds from the top
   frame over its own channel, never from postMessage, so a page cannot switch the capture
   on by itself. That state also carries a token the frame echoes in every message, which
   drops stray traffic but is no secret from the page, since a page sees every message its
   frames post. The boundary is that the top frame clamps every point to the sender's box
   and never replays a remote tap, so a hostile iframe can neither draw outside itself nor
   click the page. Laser taps inside a frame are replayed by the frame itself.

   Input rule: a pen (Apple Pencil, pointerType "pen") is captured in every mode, so it
   never scrolls or selects; fingers keep working the page underneath. In Mark and Pen
   modes the pen draws, and in Box and Oval it drags a shape corner to corner. In Laser
   mode a pen drag only moves the dot, and a quick tap
   (under TAP_MOVE px and TAP_TIME ms) is replayed as a click on whatever sits under it,
   so the instructor can point at a button and press it with the same pencil; sliders,
   scrolling and text selection stay with the finger. Pencil hover (iPadOS 16.4+) moves
   the laser without touching. A mouse moves the laser on hover but clicks through, so
   the overlay is usable from a computer too. "Finger" makes every input draw, for tablets without a pen;
   while it is on, the page cannot be tapped. Settings persist for the tab (sessionStorage
   for a page's own copy, the extension's session storage for the extension's), so moving
   between pages of a site keeps the bar on.

   Geometry rule: everything is measured against the visual viewport, never the layout
   viewport. iPad Safari pins position: fixed boxes to the layout viewport, while a pinch
   zoom, a Stage Manager resize or Safari's own bars move the visual viewport inside it;
   a canvas sized from innerWidth/innerHeight then drifts away from the pencil and the bar
   ends up off screen. The canvas and the bar are translated to the visual viewport's
   corner on every viewport change, and strokes are kept in page coordinates (pageX/pageY),
   which every engine reports from the document origin regardless of zoom.

   Laser trail rule: the laser is for pointing, not for notes that stay. A pressed stroke
   is on screen for as long as the pen touches; LASER_HOLD ms after the lift it fades out
   over LIFT_FADE ms. The hold is short on purpose: long enough that the strokes of one
   underline or one circle drawn in two goes join up, short enough that the page is clean
   again by the time the instructor speaks. Anything meant to stay is the Pen's job. A
   hovering pencil or a mouse has nothing to lift, so that trail fades point by point
   after LASER_LIFE ms instead, and hovering does not keep a note alive. The laser has
   one look, a thin red line behind a glowing dot; the line sizes do not apply to it.

   Ink rule: the pen colors and the line sizes are two tables, PEN_COLORS and SIZES. The
   bar's color button, the size buttons, set() and the saved settings are all built from
   them, so another color or size is one more entry and nothing else. */
(function () {
  if (window.Presenter) return;

  // A script tag or a bookmark has a currentScript; the extension's content script does not.
  var embedded = !!document.currentScript;
  var STORE = "webpen-presenter";
  var OWNER = "data-webpen-presenter"; // on <html>, the one thing both JS worlds can see
  var BAR_VAR = "--webpen-presenter-bar";
  var DOCK_GAP = 12; // px between the bar, pill or chip and the edge it is docked to
  var EDGES = ["bottom", "right", "top", "left"]; // the grip's tap walks them in this order
  var CORNER = 80; // px at the bottom where sites keep corner buttons; reaching into it counts
  var Z_INDEX = zIndexFromTag(); // the host element; above everything unless the embedding site says otherwise
  var FRAME_MSG = "webpen-presenter"; // postMessage tag for frame to parent pointer forwarding
  var LASER_LIFE = 1200; // ms a hover trail point stays visible; long enough to survive Zoom's low frame rate
  var LASER_HOLD = 400; // ms the laser note stays after the lift before it fades
  var LIFT_FADE = 250; // ms the note takes to vanish once the hold is over
  var HOVER_IDLE = 1500;
  var MAX_TRACE = 12000; // pressed trace points; coalesced pen events add several per frame
  var MAX_REMOTE_POINTS = 64; // coalesced points one frame message may carry; more is a flood
  var ERASE_RADIUS = 14; // px around the eraser point; a stroke's half width is added on top
  var SNAP = 0.12; // a box or oval whose sides differ by less than this share of the longer one becomes a square or circle
  var MIN_SHAPE = 4; // px; a smaller drag is a slip, not a shape
  var FILL_ALPHA = 0.22;
  var ELLIPSE_SIDES = 48; // polygon the eraser tests an oval against
  var MODES = /^(mark|pen|rect|ellipse|erase)$/;

  /* Everything sits in a shadow root, so page rules never match the canvas or the buttons;
     :host{all:initial} also stops inherited properties (font, color, text-transform) from
     leaking in. The canvas and the dock get size and translate from the script; inset: 0 or
     100vh would drift on iPad Safari after a pinch zoom or window resize. The bar sits
     bottom-left, away from the bottom-right corner where sites tend to put chat and
     help widgets. */
  var STYLES = [
    ":host{all:initial;position:fixed;left:0;top:0;width:0;height:0;overflow:visible;display:block;",
    "z-index:" + Z_INDEX + "}",
    "canvas.presenter-canvas{position:fixed;left:0;top:0;transform-origin:0 0;z-index:0;",
    "pointer-events:none;display:none;margin:0;padding:0;border:0;border-radius:0;",
    "background:transparent;box-shadow:none;max-width:none;max-height:none}",
    "canvas.presenter-canvas-on{display:block}",
    "canvas.presenter-canvas-capture{pointer-events:auto;touch-action:none}",
    ".presenter-dock{position:fixed;left:0;top:0;transform-origin:0 0;z-index:1;pointer-events:none}",
    ".presenter-chip,.presenter-bar,.presenter-pill{position:absolute;left:0;top:0;pointer-events:auto;",
    "font:13px/1.4 -apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif}",
    ".presenter-chip{padding:6px 12px;border:0;border-radius:999px;background:#0f172a;color:#e2e8f0;",
    "cursor:pointer;opacity:.55;box-shadow:0 4px 14px rgba(0,0,0,.25)}",
    ".presenter-chip:hover,.presenter-chip:focus-visible{opacity:1}",
    ".presenter-bar{display:flex;flex-wrap:wrap;gap:4px;padding:4px;border-radius:20px;",
    "background:rgba(15,23,42,.92);box-shadow:0 4px 14px rgba(0,0,0,.25)}",
    // Column-wrapping flexbox does not widen an absolutely placed box in every engine, so
    // the upright bar is a grid whose row count the script sets from the free height.
    ".presenter-bar.presenter-upright{display:grid;grid-auto-flow:column}",
    // The dots sit on a child: the button's background shorthand would wipe them on hover.
    ".presenter-grip{min-width:28px;cursor:grab;touch-action:none}",
    ".presenter-dots{display:block;width:12px;height:18px;margin:auto;pointer-events:none;",
    "background-image:radial-gradient(circle,#94a3b8 1.3px,transparent 1.7px);background-size:6px 6px}",
    ".presenter-pill{display:flex;align-items:center;min-height:32px;padding:4px 14px;border:0;",
    "border-radius:999px;background:rgba(15,23,42,.92);color:#e2e8f0;cursor:grab;touch-action:none;",
    "box-shadow:0 4px 14px rgba(0,0,0,.25)}",
    ".presenter-pill:hover,.presenter-pill:focus-visible{background:#334155}",
    ".presenter-btn{min-width:44px;min-height:32px;padding:4px 10px;border:0;border-radius:999px;",
    "background:transparent;color:#e2e8f0;font:inherit;cursor:pointer;touch-action:manipulation}",
    ".presenter-btn:hover,.presenter-btn:focus-visible{background:#334155}",
    ".presenter-active{background:#dc2626;color:#fff}",
    ".presenter-active:hover,.presenter-active:focus-visible{background:#b91c1c}",
    ".presenter-swatch{display:inline-block;width:10px;height:10px;border-radius:50%;margin-right:6px;",
    "vertical-align:-1px;box-shadow:0 0 0 1.5px #e2e8f0}",
    // A size button shows a dot as wide as its line; the dot takes the text color, so it
    // turns white with the rest of an active button.
    ".presenter-size{min-width:36px;padding:4px 6px}",
    ".presenter-dot{display:block;margin:auto;border-radius:50%;background:currentColor;pointer-events:none}",
    ".presenter-mark{width:26px;height:26px;margin:3px 5px;border-radius:7px;align-self:center;",
    "pointer-events:none}",
    // Upright, the mark shares the grip's cell, so it never costs the bar a row.
    ".presenter-upright .presenter-grip{grid-area:1/1;min-width:28px;margin-right:34px}",
    ".presenter-upright .presenter-mark{grid-area:1/1;justify-self:end;margin:3px 4px}",
    ".presenter-chip[hidden],.presenter-bar[hidden],.presenter-pill[hidden]{display:none}",
    "@media print{.presenter-canvas,.presenter-dock{display:none!important}}"
  ].join("");
  var MAX_PIXELS = 16777216; // backing store cap; older iOS refuses larger canvases and zoom multiplies the size
  var TAP_MOVE = 10; // px of pencil travel that still counts as a tap in Laser mode
  var TAP_TIME = 500; // ms
  var PEN_COLORS = { red: "#dc2626", blue: "#2563eb", black: "#111111" }; // the button walks them in this order
  // px for the pen and the shapes, px for the highlighter, and the dot on the size's button
  var SIZES = [
    { id: "fine", name: "Fine", pen: 1.5, mark: 12, dot: 3 },
    { id: "normal", name: "Normal", pen: 3.5, mark: 22, dot: 6 },
    { id: "thick", name: "Thick", pen: 7, mark: 34, dot: 10 },
    { id: "bold", name: "Bold", pen: 12, mark: 48, dot: 15 }
  ];
  var DEFAULT_SIZE = "normal";
  /* The maker's mark at the end of the bar, a white plate MARK.size px square: one
     character per pixel, its place in MARK.code picking six hex digits of MARK.colors. */
  // MARK: written by scripts/brand.py, do not edit by hand
  var MARK = { size: 52, code: "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_",
    colors: "fffffffffffefffefefefefefefdfcfdfdfdfdfcfbfcfcfcfbfbfbfbf9f8f6f2f1f1e9e6efe1daedd4cadcdad9e8cec4eac2b2cac8c7e0b09cb1b1b0e7997aca9b87d9825f9c9b9a91827bf56730e65e29d36337b86846cc5424b34b21866e636464637b5342933d1a6e301452525248433f3a3a393922161716140b0b0a070908060907060808060807060706050807",
    px: "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAEAAAAAAEAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAACCAGQWWQEACCAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAACEAANWZZZZWNAAECAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADEAAMUaZWSSWZaUMAAEAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAEAAKUaZZSJAAJSaZaSKACEAAAAAAAAAAAAAAAAAAAAAAAAAAAADCAGQbZaULAAKKAALUaZbQDAEDAAAAAAAAAAAAAAAAAAAAAAAACEAAPWaaWNAALUbbULAANWaaWNAAGCAAAAAAAAAAAAAAAAAAAAAEAAMWdaWQAAKSbaddabSJADQbadULAAEAAAAAAAAAAAAAAAAAAACAKUddbSJAAQbddWQQWddcQAAKSdddSKADAAAAAAAAAAAAAAAAACASbdeVLAANWddcPAAAAQcddWNAAMWedcQAEAAAAAAAAAAAAAAAAASeeWNAAMVedcSIACEECAJSedeVLAAPceeQAAAAAAAAAAAAAAAAAAceWAAKVeeeVLAAEAAAAAAALVeeeSJAJcecAAAAAAAAAAAAAAAAAAcePAQceiWNAAGDAAFDRTAAAANciecQANecAAAAAAAAAAAAAAAAAAciNAcicQAAECDAADGARjcVNMABQciiWQicAAAAAAAAAAAAAAAAAAhiNAYiSAGAAAAAAAAAFhiicbNAAKViiiicAAAAAAAAAAAAAAAAAAhjPAYiVETmmmgAARlhhhiieddUMAANYjjhAAAAAAAAAAAAAAAAAAhjPAYjVAXtttpOAYonjjiiedWbaMUUASjhAAAAAAAAAAAAAAAAAAhjPAYjVAXqpptTAlnnjjiieedbaZZWEOjhAAAAAAAAAAAAAAAAAAhjPAfjXAXtolqfIonhjjiieeUQPQZUAPjhAAAAAAAAAAAAAAAAAAhnRAfnXFXtoYtlRplfjjiiedUAAALNAOnhAAAAAAAAAAAAAAAAAAlnRAfnXAXtoToogpfYjjicVWdWNLAAARnlAAAAAAAAAAAAAAAAAAlnRAgnlOXtqOmtppTYjjVAAAUZZSCTARnlAAAAAAAAAAAAAAAAAAloOFTnokXtuMYqppLYjjMEJGSUNAgkARolAAAAAAAAAAAAAAAAAAlpTAALggXqtOTtqnAYjjMAEDAAAXpgARpmAAAAAAAAAAAAAAAAAAmvpgOAALXtuOLptgAOjjcLEDAJJXqgARrmAAAAAAAAAAAAAAAAAAmtptoYKALRRKARRLAALVVSLBHIAXqgARqmAAAAAAAAAAAAAAAAAAmrTgtrmTAAAAAAAAADAAAADHAATmtkARqmAAAAAAAAAAAAAAAAAAltRATmttkRAAHHHDAAEGGJAARkttmTARtmAAAAAAAAAAAAAAAAAAlqkJAIXotqgLAAHAAAAHAALfproYKAAgqmAAAAAAAAAAAAAAAAAATttmTAALfptoXIAFHHHAIXottgOAARkttXAAAAAAAAAAAAAAAAAFATmttgOAARkttmTAAAATmttkRAALfptnXADAAAAAAAAAAAAAAAAAFAKYotoYKAATmttkTTkttmTAAJXotpYKADAAAAAAAAAAAAAAAAAAAHAAOgttmTAAKYottttoYKAATmttgOAAHAAAAAAAAAAAAAAAAAAAAADIAARlttkRAAOgoogOAARkttmRAAIDAAAAAAAAAAAAAAAAAAAAAAAAFHAAXntqfLAALLAALYpsoXFAFFAAAAAAAAAAAAAAAAAAAAAAAAAAAAHDAKYoroXIAAIXorpYLAAHAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAHAAOgttmXXmttgOAAHAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADIAARmtrttmTAAHDAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAFFADXllXDAFFAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAHAAAAAAHAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA" };
  // MARK end
  var MAX_UNDO = 40;
  var state = { on: false, mode: "laser", allInput: false, color: "red", size: DEFAULT_SIZE, fill: false,
                dock: { edge: "bottom", at: 0 }, folded: false };
  var allowed = false;
  var strokes = [];
  var undoStack = []; // stroke lists as they were before each stroke, erase or clear, for Undo
  var eraseSnap = null; // strokes before the current erase gesture, kept until it changes something
  var laser = [];
  var current = null;
  var activePointer = null;
  var tap = null;
  var eraser = null;
  var released = 0; // performance.now() when the last pressed trace was lifted
  var dirty = true;
  var raf = 0;
  var lastHover = 0;
  var canvas, ctx, host, dock, chip, bar;
  var vp = { x: 0, y: 0, w: 1, h: 1, pageX: 0, pageY: 0, scale: 1 };
  var px = 1;
  var inFrame = false;
  try { inFrame = window.top !== window; } catch (e) { inFrame = true; }
  var frameTag = Math.random().toString(36).slice(2, 8); // keeps pointer ids from different frames apart at the top
  var changeListeners = [];
  /* Only the extension's own channel hands this token to frames, so a message without it
     is stray traffic. A copy the page loaded itself has no such channel, makes no token and
     ignores every frame message, which also keeps the token out of Presenter.state() there. */
  var frameToken = inFrame || embedded ? null : makeToken();

  function makeToken() {
    var bytes = new Uint8Array(16);
    try { crypto.getRandomValues(bytes); } catch (e) {
      for (var i = 0; i < bytes.length; i++) bytes[i] = Math.floor(Math.random() * 256);
    }
    var s = "";
    for (var j = 0; j < bytes.length; j++) s += (bytes[j] + 256).toString(16).slice(1);
    return s;
  }

  if (embedded) try {
    var saved = JSON.parse(sessionStorage.getItem(STORE) || "null");
    if (saved && typeof saved === "object") {
      state.on = !!saved.on;
      state.mode = MODES.test(saved.mode) ? saved.mode : "laser";
      state.allInput = !!saved.allInput;
      state.color = isColor(saved.color) ? saved.color : "red";
      state.size = sizeFrom(saved) || DEFAULT_SIZE;
      state.fill = !!saved.fill;
      state.dock = dockOf(saved.dock) || state.dock;
      state.folded = !!saved.folded;
    }
    allowed = sessionStorage.getItem(STORE + ":allowed") === "1";
  } catch (e) {}

  function persist() {
    if (embedded) try { sessionStorage.setItem(STORE, JSON.stringify(state)); } catch (e) {}
    for (var i = 0; i < changeListeners.length; i++) {
      try { changeListeners[i](snapshot()); } catch (e) {}
    }
  }

  function snapshot() {
    var s = { on: state.on, mode: state.mode, allInput: state.allInput, color: state.color, size: state.size,
              fill: state.fill, dock: { edge: state.dock.edge, at: state.dock.at }, folded: state.folded,
              enabled: !!canvas };
    if (!canvas && !inFrame && document.documentElement.hasAttribute(OWNER)) s.yielded = true;
    if (frameToken) s.token = frameToken;
    return s;
  }

  function isColor(c) {
    return typeof c === "string" && Object.prototype.hasOwnProperty.call(PEN_COLORS, c);
  }

  function sizeOf(id) {
    for (var i = 0; i < SIZES.length; i++) if (SIZES[i].id === id) return SIZES[i];
    return null;
  }

  // Settings saved before there were sizes say thick: true or false instead.
  function sizeFrom(s) {
    if (sizeOf(s.size)) return s.size;
    if (typeof s.thick === "boolean") return s.thick ? "thick" : DEFAULT_SIZE;
    return null;
  }

  function nameOf(id) {
    return id.charAt(0).toUpperCase() + id.slice(1);
  }

  function dockOf(d) {
    if (!d || typeof d !== "object" || EDGES.indexOf(d.edge) < 0) return null;
    var at = typeof d.at === "number" && isFinite(d.at) ? Math.min(Math.max(d.at, 0), 1) : 0;
    return { edge: d.edge, at: at };
  }

  function urlFlag() {
    return /[?&]present=1(&|$)/.test(location.search) || location.hash === "#present";
  }

  // A content script has no currentScript, so a carrier always gets the default.
  function zIndexFromTag() {
    var tag = document.currentScript;
    var v = tag ? Number(tag.getAttribute("data-z-index")) : 0;
    return v > 0 ? Math.floor(v) : 2147483000;
  }

  /* ---- UI ---- */

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text) n.textContent = text;
    return n;
  }

  function button(label, title, onTap) {
    var b = el("button", "presenter-btn", label);
    b.type = "button";
    b.title = title;
    b.addEventListener("click", onTap);
    return b;
  }

  function brandMark() {
    var mark = el("canvas", "presenter-mark");
    mark.width = mark.height = MARK.size;
    mark.setAttribute("role", "img");
    mark.setAttribute("aria-label", "MDragon Solutions");
    mark.title = "WebPenPresenter by MDragon Solutions";
    var g = mark.getContext("2d");
    var image = g.createImageData(MARK.size, MARK.size);
    for (var i = 0; i < MARK.px.length; i++) {
      var at = MARK.code.indexOf(MARK.px.charAt(i)) * 6;
      for (var k = 0; k < 3; k++) image.data[i * 4 + k] = parseInt(MARK.colors.substr(at + k * 2, 2), 16);
      image.data[i * 4 + 3] = 255;
    }
    g.putImageData(image, 0, 0);
    return mark;
  }

  var modeButtons = {};
  var fingerButton, colorButton, colorSwatch, colorLabel, fillButton;
  var sizeButtons = {};
  var grip, pill, pillSwatch, pillLabel;
  var MODE_NAMES = { laser: "Laser", mark: "Mark", pen: "Pen", rect: "Box", ellipse: "Oval", erase: "Erase" };

  function build() {
    host = el("div", "presenter-host");
    var root = host.attachShadow({ mode: "open" });
    var style = el("style");
    style.textContent = STYLES;
    root.appendChild(style);

    canvas = el("canvas", "presenter-canvas");
    canvas.setAttribute("aria-hidden", "true");
    ctx = canvas.getContext("2d");

    chip = button("Pointer", "Show the presenter tools", function () { state.folded = false; setOn(true); });
    chip.className = "presenter-chip presenter-ui";

    pill = button("", "Unfold the tools; drag to move", function () {
      if (justDragged()) return;
      setFolded(false);
      grip.focus({ preventScroll: true });
    });
    pill.className = "presenter-pill presenter-ui";
    pillSwatch = el("span", "presenter-swatch");
    pillLabel = el("span");
    pill.appendChild(pillSwatch);
    pill.appendChild(pillLabel);
    draggable(pill, pill);

    bar = el("div", "presenter-bar presenter-ui");
    bar.setAttribute("role", "toolbar");
    bar.setAttribute("aria-label", "Presenter tools");
    grip = button("", "Move the bar: drag it to any edge, or tap for the next edge", function () {
      if (justDragged()) return;
      var i = EDGES.indexOf(state.dock.edge);
      setDock({ edge: EDGES[(i + 1) % EDGES.length], at: state.dock.at });
    });
    grip.className = "presenter-btn presenter-grip";
    grip.appendChild(el("span", "presenter-dots"));
    grip.setAttribute("aria-label", "Move the bar to the next edge");
    draggable(grip, bar);
    modeButtons.laser = button("Laser", "Red dot with a fading trail", function () { setMode("laser"); });
    modeButtons.mark = button("Mark", "Translucent highlighter, stays until Clear", function () { setMode("mark"); });
    modeButtons.pen = button("Pen", "Line that stays until Clear; the color button and the dots set its color and size", function () { setMode("pen"); });
    modeButtons.rect = button("Box", "Drag corner to corner for a box; nearly even sides make a square", function () { setMode("rect"); });
    modeButtons.ellipse = button("Oval", "Drag corner to corner for an oval; nearly even sides make a circle", function () { setMode("ellipse"); });
    var colors = Object.keys(PEN_COLORS);
    colorButton = button("", "Pen color: tap for the next of " + colors.join(", "), function () {
      setColor(colors[(colors.indexOf(state.color) + 1) % colors.length]);
    });
    colorButton.className = "presenter-btn presenter-color";
    colorSwatch = el("span", "presenter-swatch");
    colorLabel = el("span");
    colorButton.appendChild(colorSwatch);
    colorButton.appendChild(colorLabel);
    SIZES.forEach(function (size) {
      var b = button("", size.name + " line for the pen, the highlighter and the shapes", function () { setSize(size.id); });
      b.className = "presenter-btn presenter-size";
      b.setAttribute("aria-label", size.name + " line");
      b.setAttribute("data-size", size.id);
      var dot = el("span", "presenter-dot");
      dot.style.width = dot.style.height = size.dot + "px";
      b.appendChild(dot);
      sizeButtons[size.id] = b;
    });
    fillButton = button("Fill", "Tint the inside of the next boxes and ovals", function () { setFill(!state.fill); });
    modeButtons.erase = button("Erase", "Rub out part of a mark or line, or a whole shape", function () { setMode("erase"); });
    fingerButton = button("Finger", "Draw with fingers too (the page cannot be tapped while on)", function () {
      setAllInput(!state.allInput);
    });
    bar.appendChild(grip);
    bar.appendChild(button("Fold", "Fold the bar into one small button; the current tool keeps working", function () {
      setFolded(true);
      pill.focus({ preventScroll: true });
    }));
    bar.appendChild(modeButtons.laser);
    bar.appendChild(modeButtons.mark);
    bar.appendChild(modeButtons.pen);
    bar.appendChild(modeButtons.rect);
    bar.appendChild(modeButtons.ellipse);
    bar.appendChild(colorButton);
    SIZES.forEach(function (size) { bar.appendChild(sizeButtons[size.id]); });
    bar.appendChild(fillButton);
    bar.appendChild(modeButtons.erase);
    bar.appendChild(button("Undo", "Take back the last stroke, erase or clear", undo));
    bar.appendChild(button("Clear", "Erase every mark and line", clear));
    bar.appendChild(fingerButton);
    bar.appendChild(button("Hide", "Hide the tools and the overlay", function () { setOn(false); }));
    bar.appendChild(brandMark());

    dock = el("div", "presenter-dock");
    dock.appendChild(chip);
    dock.appendChild(bar);
    dock.appendChild(pill);
    root.appendChild(canvas);
    root.appendChild(dock);
    document.documentElement.appendChild(host);

    layout();
    window.addEventListener("resize", layout);
    window.addEventListener("scroll", layout, { passive: true });
    if (window.visualViewport) {
      window.visualViewport.addEventListener("resize", layout);
      window.visualViewport.addEventListener("scroll", layout);
    }
    bindInput();
    render();
  }

  function render() {
    chip.hidden = state.on;
    bar.hidden = !state.on || state.folded;
    pill.hidden = !state.on || !state.folded;
    canvas.classList.toggle("presenter-canvas-on", state.on);
    canvas.classList.toggle("presenter-canvas-capture", state.on && state.allInput);
    Object.keys(modeButtons).forEach(function (m) {
      modeButtons[m].classList.toggle("presenter-active", state.mode === m);
      modeButtons[m].setAttribute("aria-pressed", String(state.mode === m));
    });
    fingerButton.classList.toggle("presenter-active", state.allInput);
    fingerButton.setAttribute("aria-pressed", String(state.allInput));
    colorSwatch.style.background = PEN_COLORS[state.color];
    colorLabel.textContent = nameOf(state.color);
    Object.keys(sizeButtons).forEach(function (id) {
      sizeButtons[id].classList.toggle("presenter-active", state.size === id);
      sizeButtons[id].setAttribute("aria-pressed", String(state.size === id));
    });
    fillButton.classList.toggle("presenter-active", state.fill);
    fillButton.setAttribute("aria-pressed", String(state.fill));
    var inked = state.mode === "mark" ? "#facc15" : state.mode === "laser" ? "#ef4444"
      : state.mode === "erase" ? "" : PEN_COLORS[state.color];
    pillSwatch.style.display = inked ? "" : "none";
    pillSwatch.style.background = inked;
    pillLabel.textContent = MODE_NAMES[state.mode] + (state.allInput ? " + Finger" : "");
    place();
    dirty = true;
    schedule();
  }

  function shown() {
    return !state.on ? chip : state.folded ? pill : bar;
  }

  /* Puts whatever is showing against its edge. Measured in the dock's own px, which is
     the visual viewport, so a pinch zoom keeps it on screen. The upright bar gets as many
     rows as fit and spills into a second column on a short screen (a phone on its side). */
  function place() {
    var d = state.dock;
    var w = Math.max(1, Math.round(vp.w)), h = Math.max(1, Math.round(vp.h));
    var upright = d.edge === "left" || d.edge === "right";
    bar.classList.toggle("presenter-upright", upright);
    if (upright) {
      var first = bar.firstChild;
      var row = (first ? first.offsetHeight : 32) + 4;
      var rows = Math.max(1, Math.floor((h - 2 * DOCK_GAP - 8 + 4) / row));
      bar.style.gridTemplateRows = "repeat(" + Math.min(rows, bar.children.length - 1) + ", auto)";
      bar.style.maxWidth = "none";
    } else {
      bar.style.gridTemplateRows = "";
      bar.style.maxWidth = Math.max(0, w - 2 * DOCK_GAP) + "px";
    }
    var box = shown();
    // An absolutely placed box shrinks to the room right of its left edge, so it is
    // measured from the corner or a bar near the right edge would wrap and come out tall.
    box.style.left = "0px";
    box.style.top = "0px";
    var bw = box.offsetWidth, bh = box.offsetHeight;
    var x, y;
    if (upright) {
      x = d.edge === "left" ? DOCK_GAP : w - DOCK_GAP - bw;
      y = DOCK_GAP + d.at * Math.max(0, h - bh - 2 * DOCK_GAP);
    } else {
      x = DOCK_GAP + d.at * Math.max(0, w - bw - 2 * DOCK_GAP);
      y = d.edge === "top" ? DOCK_GAP : h - DOCK_GAP - bh;
    }
    x = Math.round(Math.max(0, x));
    y = Math.round(Math.max(0, y));
    var boxes = [chip, bar, pill];
    for (var i = 0; i < boxes.length; i++) {
      boxes[i].style.left = x + "px";
      boxes[i].style.top = y + "px";
    }
    reportHeight(y + bh > h - CORNER ? h - y : 0);
  }

  // Layout runs on every scroll, so the style is written only when the value changes.
  var reportedHeight = -1;
  function reportHeight(v) {
    if (v === reportedHeight) return;
    reportedHeight = v;
    document.documentElement.style.setProperty(BAR_VAR, v + "px");
  }

  /* The handle follows any pointer, pen included: the input listeners skip the dock, so
     nothing is drawn while it moves. Move and up are taken on window, not the handle,
     because a synthetic or a fast pointer can leave the handle before capture applies. The
     click that follows a drop must not count as a tap; on iPad Safari it can arrive a task
     or two after pointerup, hence a time window rather than a flag cleared on the spot. */
  var DRAG_CLICK = 400; // ms after a drop in which the handle ignores its click
  var droppedAt = -Infinity;

  function justDragged() {
    return performance.now() - droppedAt < DRAG_CLICK;
  }

  function draggable(handle, box) {
    var drag = null;
    handle.addEventListener("pointerdown", function (e) {
      if (e.button > 0 || drag) return;
      var r = handle.getBoundingClientRect(), b = box.getBoundingClientRect();
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: false,
               dx: r.left - b.left + r.width / 2, dy: r.top - b.top + r.height / 2 };
      try { handle.setPointerCapture(e.pointerId); } catch (err) {}
      window.addEventListener("pointermove", move, true);
      window.addEventListener("pointerup", end, true);
      window.addEventListener("pointercancel", end, true);
    });
    function move(e) {
      if (!drag || e.pointerId !== drag.id) return;
      e.preventDefault();
      if (!drag.moved && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < TAP_MOVE) return;
      drag.moved = true;
      dropAt(e.clientX, e.clientY, drag, box);
    }
    function end(e) {
      if (!drag || e.pointerId !== drag.id) return;
      var d = drag;
      drag = null;
      window.removeEventListener("pointermove", move, true);
      window.removeEventListener("pointerup", end, true);
      window.removeEventListener("pointercancel", end, true);
      if (!d.moved) return;
      droppedAt = performance.now();
      persist();
    }
  }

  /* The nearest edge wins. The spot along it is chosen so the handle stays under the
     pointer, measured again after the bar has turned, since turning moves the handle. */
  function dropAt(cx, cy, drag, box) {
    var r = dock.getBoundingClientRect();
    var x = cx - r.left, y = cy - r.top;
    var gaps = { left: x, right: r.width - x, top: y, bottom: r.height - y };
    var edge = "bottom";
    for (var k in gaps) if (gaps[k] < gaps[edge]) edge = k;
    var turned = (edge === "left" || edge === "right") !== (state.dock.edge === "left" || state.dock.edge === "right");
    state.dock = { edge: edge, at: state.dock.at };
    place();
    if (turned && box === bar) {
      drag.dx = grip.offsetLeft + grip.offsetWidth / 2;
      drag.dy = grip.offsetTop + grip.offsetHeight / 2;
    }
    var upright = edge === "left" || edge === "right";
    var free = upright ? r.height - box.offsetHeight - 2 * DOCK_GAP : r.width - box.offsetWidth - 2 * DOCK_GAP;
    var start = upright ? y - drag.dy : x - drag.dx;
    state.dock.at = free > 0 ? Math.min(Math.max((start - DOCK_GAP) / free, 0), 1) : 0;
    place();
  }

  function setDock(d) {
    state.dock = dockOf(d) || state.dock;
    persist();
    render();
  }

  function setFolded(v) {
    state.folded = v;
    persist();
    render();
  }

  function setOn(on) {
    state.on = on;
    if (!on) { laser = []; current = null; activePointer = null; }
    persist();
    render();
  }

  function setMode(mode) {
    state.mode = mode;
    current = null;
    eraser = null;
    persist();
    render();
  }

  function setAllInput(v) {
    state.allInput = v;
    persist();
    render();
  }

  function setColor(c) {
    state.color = c;
    persist();
    render();
  }

  function setSize(id) {
    state.size = id;
    persist();
    render();
  }

  function setFill(v) {
    state.fill = v;
    persist();
    render();
  }

  function isShape(mode) {
    return mode === "rect" || mode === "ellipse";
  }

  // Corner to corner, so dragging up or left works too. A pen or finger has no Shift key.
  function shapeEnd(a, p) {
    var dx = p.x - a.x, dy = p.y - a.y;
    var w = Math.abs(dx), h = Math.abs(dy);
    var side = Math.max(w, h);
    if (side && Math.abs(w - h) < side * SNAP) {
      return { x: a.x + (dx < 0 ? -side : side), y: a.y + (dy < 0 ? -side : side) };
    }
    return { x: p.x, y: p.y };
  }

  function shapeBox(st) {
    var a = st.pts[0], b = st.pts[1] || a;
    return { x: Math.min(a.x, b.x), y: Math.min(a.y, b.y), w: Math.abs(b.x - a.x), h: Math.abs(b.y - a.y) };
  }

  function shapeOutline(st) {
    var r = shapeBox(st);
    if (st.mode === "rect") {
      return [{ x: r.x, y: r.y }, { x: r.x + r.w, y: r.y }, { x: r.x + r.w, y: r.y + r.h },
              { x: r.x, y: r.y + r.h }, { x: r.x, y: r.y }];
    }
    var out = [];
    for (var i = 0; i <= ELLIPSE_SIDES; i++) {
      var t = i / ELLIPSE_SIDES * Math.PI * 2;
      out.push({ x: r.x + r.w / 2 + Math.cos(t) * r.w / 2, y: r.y + r.h / 2 + Math.sin(t) * r.h / 2 });
    }
    return out;
  }

  function insideShape(st, p) {
    var r = shapeBox(st);
    if (st.mode === "rect") return p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h;
    if (!r.w || !r.h) return false;
    var nx = (p.x - r.x - r.w / 2) / (r.w / 2), ny = (p.y - r.y - r.h / 2) / (r.h / 2);
    return nx * nx + ny * ny <= 1;
  }

  // A shape goes whole: splitting a box into runs would leave stray corners behind.
  function hitsShape(st, p, r) {
    if (st.fill && insideShape(st, p)) return true;
    var o = shapeOutline(st);
    for (var i = 1; i < o.length; i++) if (segmentDistance(p, o[i - 1], o[i]) < r) return true;
    return false;
  }

  function strokeWidth(mode) {
    var size = sizeOf(state.size);
    return mode === "mark" ? size.mark : size.pen;
  }

  function remember(list) {
    undoStack.push(list);
    if (undoStack.length > MAX_UNDO) undoStack.shift();
  }

  function undo() {
    if (!undoStack.length) return;
    strokes = undoStack.pop();
    current = null;
    eraseSnap = null;
    dirty = true;
    schedule();
  }

  function clear() {
    if (strokes.length) remember(strokes);
    strokes = [];
    current = null;
    dirty = true;
    schedule();
  }

  function viewport() {
    var v = window.visualViewport;
    if (v && v.width) {
      return { x: v.offsetLeft, y: v.offsetTop, w: v.width, h: v.height,
               pageX: v.pageLeft, pageY: v.pageTop, scale: v.scale || 1 };
    }
    return { x: 0, y: 0, w: window.innerWidth, h: window.innerHeight,
             pageX: window.scrollX, pageY: window.scrollY, scale: 1 };
  }

  function layout() {
    vp = viewport();
    var w = Math.max(1, Math.round(vp.w));
    var h = Math.max(1, Math.round(vp.h));
    px = Math.min((window.devicePixelRatio || 1) * vp.scale, Math.sqrt(MAX_PIXELS / (w * h)));
    var bw = Math.round(w * px);
    var bh = Math.round(h * px);
    if (canvas.width !== bw || canvas.height !== bh) {
      canvas.width = bw;
      canvas.height = bh;
    }
    canvas.style.width = w + "px";
    canvas.style.height = h + "px";
    dock.style.width = w + "px";
    dock.style.height = h + "px";
    var shift = "translate(" + vp.x + "px, " + vp.y + "px)";
    canvas.style.transform = shift;
    dock.style.transform = shift;
    place();
    dirty = true;
    schedule();
  }

  /* ---- Input ---- */

  /* Listeners sit on window, so an event from inside the shadow root arrives retargeted
     to the host; composedPath still exposes the button that was really hit. */
  function isUi(e) {
    if (!dock) return false;
    var path = typeof e.composedPath === "function" ? e.composedPath() : null;
    var t = path && path.length ? path[0] : e.target;
    return !!(t && t !== canvas && t.nodeType === 1 && dock.contains(t));
  }

  function draws(e) {
    return state.on && !isUi(e) && (state.allInput || e.pointerType === "pen");
  }

  function hovers(e) {
    return state.on && state.mode === "laser" && !isUi(e) && e.buttons === 0 &&
      (e.pointerType === "pen" || e.pointerType === "mouse");
  }

  /* The pen never reaches the page, so a Laser-mode tap is replayed as a click on the
     element under it. The canvas has pointer-events: none here, so elementFromPoint skips
     it. Only click and focus are replayed: that works for buttons, links, checkboxes,
     radios and text fields, not for sliders or selects, which keep needing a finger. A tap
     that lands on an iframe is left alone: the frame saw the same pen and replays it. */
  function tapThrough(x, y) {
    var el = document.elementFromPoint(x, y);
    if (!el || el === host || el.tagName === "IFRAME") return;
    if (typeof el.focus === "function") {
      try { el.focus({ preventScroll: true }); } catch (err) { el.focus(); }
    }
    if (typeof el.click === "function") el.click();
  }

  function docPoint(e) {
    return { x: e.pageX, y: e.pageY };
  }

  function addLaser(e, pressed, start) {
    laser.push({ x: e.pageX, y: e.pageY, t: performance.now(), pressed: !!pressed, start: !!start });
    if (laser.length > MAX_TRACE) laser.shift();
    lastHover = performance.now();
    dirty = true;
    schedule();
  }

  function pointsOf(e) {
    if (e.points) return e.points;
    var list = typeof e.getCoalescedEvents === "function" ? e.getCoalescedEvents() : null;
    return list && list.length ? list : [e];
  }

  function segmentDistance(p, a, b) {
    var dx = b.x - a.x, dy = b.y - a.y;
    var l2 = dx * dx + dy * dy;
    var t = l2 ? Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / l2)) : 0;
    return Math.hypot(a.x + t * dx - p.x, a.y + t * dy - p.y);
  }

  /* Removes every point whose neighbouring segments pass within the eraser and splits the
     stroke into the runs that remain. Segments are tested, not just points, because a fast
     pen stroke leaves gaps of tens of px between samples. Lone points left by a split are
     dropped so the eraser does not leave dots behind. */
  function eraseAt(p) {
    var out = [];
    var changed = false;
    for (var s = 0; s < strokes.length; s++) {
      var st = strokes[s];
      var pts = st.pts;
      var r = ERASE_RADIUS + (st.width || strokeWidth(st.mode)) / 2;
      if (isShape(st.mode)) {
        if (hitsShape(st, p, r)) changed = true;
        else out.push(st);
        continue;
      }
      var hit = [];
      var any = false;
      for (var i = 0; i < pts.length; i++) {
        var h = pts.length === 1
          ? Math.hypot(pts[0].x - p.x, pts[0].y - p.y) < r
          : (i > 0 && segmentDistance(p, pts[i - 1], pts[i]) < r) ||
            (i + 1 < pts.length && segmentDistance(p, pts[i], pts[i + 1]) < r);
        hit.push(h);
        if (h) any = true;
      }
      if (!any) { out.push(st); continue; }
      changed = true;
      var run = [];
      for (var k = 0; k <= pts.length; k++) {
        if (k < pts.length && !hit[k]) { run.push(pts[k]); continue; }
        if (run.length > 1) out.push({ mode: st.mode, color: st.color, width: st.width, pts: run });
        run = [];
      }
    }
    if (changed) {
      if (eraseSnap) { remember(eraseSnap); eraseSnap = null; }
      strokes = out;
    }
    return changed;
  }

  // The undo entry pushed at pointerdown goes too, or Undo would first take back nothing.
  function dropSlip(st) {
    var r = shapeBox(st);
    if (Math.max(r.w, r.h) >= MIN_SHAPE || strokes[strokes.length - 1] !== st) return;
    strokes = undoStack.pop() || strokes.slice(0, -1);
  }

  function onDown(e) {
    if (!draws(e)) return;
    e.preventDefault();
    e.stopPropagation();
    activePointer = e.pointerId;
    tap = null;
    if (state.mode === "laser") {
      addLaser(e, true, true);
      if (!state.allInput && !e.remote) tap = { x: e.clientX, y: e.clientY, t: performance.now() };
      return;
    }
    if (state.mode === "erase") {
      eraser = docPoint(e);
      eraseSnap = strokes;
      eraseAt(eraser);
      dirty = true;
      schedule();
      return;
    }
    current = {
      mode: state.mode,
      color: state.mode === "mark" ? "#facc15" : PEN_COLORS[state.color],
      width: strokeWidth(state.mode),
      pts: [docPoint(e)]
    };
    if (isShape(state.mode)) {
      current.fill = state.fill;
      current.pts.push(current.pts[0]);
    }
    remember(strokes);
    strokes = strokes.concat([current]);
    dirty = true;
    schedule();
  }

  function onMove(e) {
    if (activePointer !== null && e.pointerId === activePointer) {
      e.preventDefault();
      e.stopPropagation();
      var pts = pointsOf(e);
      if (state.mode === "erase") {
        for (var m = 0; m < pts.length; m++) { eraser = docPoint(pts[m]); eraseAt(eraser); }
        dirty = true;
        schedule();
        return;
      }
      if (state.mode === "laser" || !current) {
        for (var j = 0; j < pts.length; j++) addLaser(pts[j], true);
        if (tap && Math.hypot(e.clientX - tap.x, e.clientY - tap.y) > TAP_MOVE) tap = null;
        return;
      }
      if (isShape(current.mode)) current.pts[1] = shapeEnd(current.pts[0], docPoint(pts[pts.length - 1]));
      else for (var i = 0; i < pts.length; i++) current.pts.push(docPoint(pts[i]));
      dirty = true;
      schedule();
      return;
    }
    if (hovers(e)) {
      if (e.pointerType === "pen") e.preventDefault();
      addLaser(e);
    }
  }

  function onUp(e) {
    if (activePointer === null || e.pointerId !== activePointer) return;
    if (draws(e)) { e.preventDefault(); e.stopPropagation(); }
    if (current && isShape(current.mode)) dropSlip(current);
    activePointer = null;
    current = null;
    eraser = null;
    eraseSnap = null;
    released = performance.now();
    dirty = true;
    schedule();
    var t = tap;
    tap = null;
    if (t && e.type === "pointerup" && performance.now() - t.t < TAP_TIME) tapThrough(t.x, t.y);
  }

  /* Safari synthesizes scrolling, text selection and click from touch events, not pointer
     events, so a stylus touch has to be cancelled here too or the pencil scrolls the page. */
  function onTouch(e) {
    if (!state.on || isUi(e)) return;
    if (state.allInput) { e.preventDefault(); return; }
    var touches = e.changedTouches || e.touches;
    for (var i = 0; i < touches.length; i++) {
      if (touches[i].touchType === "stylus") { e.preventDefault(); return; }
    }
  }

  /* Window capture runs before any listener the page put on document, so a page that
     handles pointerdown itself (drawing apps, maps) never sees the pen while the bar is on. */
  function bindInput() {
    var cap = { capture: true, passive: false };
    window.addEventListener("pointerdown", onDown, cap);
    window.addEventListener("pointermove", onMove, cap);
    window.addEventListener("pointerup", onUp, cap);
    window.addEventListener("pointercancel", onUp, cap);
    window.addEventListener("touchstart", onTouch, cap);
    window.addEventListener("touchmove", onTouch, cap);
    window.addEventListener("selectstart", function (e) {
      if (activePointer !== null) e.preventDefault();
    }, true);
    window.addEventListener("message", onFrameMessage);
  }

  /* ---- Frames ---- */

  /* Inside an iframe the pen is captured with the same rules, but nothing is drawn: every
     event becomes a message to the parent with the frame's own client coordinates. */
  var frameActive = null;
  var frameTap = null;

  function post(type, e, pts) {
    if (!frameToken) return;
    var msg = { webpen: FRAME_MSG, token: frameToken, type: type, tag: frameTag, pointerId: e.pointerId,
                pointerType: e.pointerType, buttons: e.buttons, x: e.clientX, y: e.clientY };
    if (pts) msg.points = pts.map(function (p) { return { x: p.clientX, y: p.clientY }; });
    window.parent.postMessage(msg, "*");
  }

  function frameDown(e) {
    if (!draws(e)) return;
    e.preventDefault();
    e.stopPropagation();
    frameActive = e.pointerId;
    frameTap = state.mode === "laser" && !state.allInput ? { x: e.clientX, y: e.clientY, t: performance.now() } : null;
    post("pointerdown", e);
  }

  function frameMove(e) {
    if (frameActive !== null && e.pointerId === frameActive) {
      e.preventDefault();
      e.stopPropagation();
      if (frameTap && Math.hypot(e.clientX - frameTap.x, e.clientY - frameTap.y) > TAP_MOVE) frameTap = null;
      post("pointermove", e, pointsOf(e));
      return;
    }
    if (hovers(e)) {
      if (e.pointerType === "pen") e.preventDefault();
      post("pointermove", e);
    }
  }

  function frameUp(e) {
    if (frameActive === null || e.pointerId !== frameActive) return;
    if (draws(e)) { e.preventDefault(); e.stopPropagation(); }
    frameActive = null;
    post(e.type, e);
    var t = frameTap;
    frameTap = null;
    if (t && e.type === "pointerup" && performance.now() - t.t < TAP_TIME) tapThrough(t.x, t.y);
  }

  function bindFrame() {
    var cap = { capture: true, passive: false };
    window.addEventListener("pointerdown", frameDown, cap);
    window.addEventListener("pointermove", frameMove, cap);
    window.addEventListener("pointerup", frameUp, cap);
    window.addEventListener("pointercancel", frameUp, cap);
    window.addEventListener("touchstart", onTouch, cap);
    window.addEventListener("touchmove", onTouch, cap);
    window.addEventListener("message", onFrameMessage);
  }

  function finite(v) {
    return typeof v === "number" && isFinite(v);
  }

  /* A message from a child frame is rebuilt field by field (nothing from the page is passed
     through as is), mapped through that iframe's box into this window's client coordinates,
     then drawn here or, in a nested frame, forwarded one level up. A point is clamped to the
     sender's box, so whatever a frame claims, it can only ever touch its own area. */
  function onFrameMessage(ev) {
    var m = ev.data;
    if (!m || m.webpen !== FRAME_MSG || !frameToken || m.token !== frameToken) return;
    if (!/^pointer(down|move|up|cancel)$/.test(m.type) || !finite(m.x) || !finite(m.y)) return;
    var frames = document.getElementsByTagName("iframe");
    var frame = null;
    for (var i = 0; i < frames.length; i++) {
      if (frames[i].contentWindow === ev.source) { frame = frames[i]; break; }
    }
    if (!frame) return;
    // The bounding box includes a CSS transform on the iframe and the client sizes do not,
    // so a scaled frame needs the ratio between them or its points land outside its box.
    var r = frame.getBoundingClientRect();
    var sx = r.width / (frame.offsetWidth || 1);
    var sy = r.height / (frame.offsetHeight || 1);
    var w = Math.max(0, frame.clientWidth);
    var h = Math.max(0, frame.clientHeight);
    function map(p) {
      return { x: r.left + (frame.clientLeft + Math.min(Math.max(p.x, 0), w)) * sx,
               y: r.top + (frame.clientTop + Math.min(Math.max(p.y, 0), h)) * sy };
    }
    var head = map(m);
    var out = { webpen: FRAME_MSG, token: frameToken, type: m.type,
                tag: String(m.tag).slice(0, 12), pointerId: String(m.pointerId).slice(0, 12),
                pointerType: /^(pen|mouse|touch)$/.test(m.pointerType) ? m.pointerType : "touch",
                buttons: finite(m.buttons) ? m.buttons : 0, x: head.x, y: head.y };
    if (Array.isArray(m.points)) {
      out.points = [];
      for (var k = 0; k < m.points.length && out.points.length < MAX_REMOTE_POINTS; k++) {
        var p = m.points[k];
        if (p && finite(p.x) && finite(p.y)) out.points.push(map(p));
      }
    }
    if (inFrame) { window.parent.postMessage(out, "*"); return; }
    if (!canvas) return;
    var e = remoteEvent(out);
    if (out.type === "pointerdown") onDown(e);
    else if (out.type === "pointermove") onMove(e);
    else onUp(e);
  }

  function remoteEvent(m) {
    var sx = window.scrollX, sy = window.scrollY;
    var e = { type: m.type, pointerType: m.pointerType, pointerId: m.tag + ":" + m.pointerId,
              buttons: m.buttons, clientX: m.x, clientY: m.y, pageX: m.x + sx, pageY: m.y + sy,
              remote: true, target: null, preventDefault: function () {}, stopPropagation: function () {} };
    if (m.points) {
      e.points = m.points.map(function (p) { return { clientX: p.x, clientY: p.y, pageX: p.x + sx, pageY: p.y + sy }; });
    }
    return e;
  }

  /* ---- Drawing ---- */

  function schedule() {
    if (!raf) raf = requestAnimationFrame(frame);
  }

  function frame() {
    raf = 0;
    if (!state.on) {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      return;
    }
    var now = performance.now();
    var before = laser.length;
    laser = laser.filter(function (p) {
      if (p.pressed) return activePointer !== null || now - released < LASER_HOLD + LIFT_FADE;
      return now - p.t <= LASER_LIFE;
    });
    // Points that just expired must be painted away even when nothing else changed,
    // or a throttled tab (1 Hz in the background) keeps the last trail on screen.
    if (laser.length !== before) dirty = true;
    var liveLaser = laser.length > 0;
    if (dirty || liveLaser) paint(now);
    dirty = false;
    if (liveLaser) schedule();
  }

  function paint(now) {
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.restore();

    ctx.setTransform(px, 0, 0, px, 0, 0);
    ctx.translate(-vp.pageX, -vp.pageY);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    for (var s = 0; s < strokes.length; s++) drawStroke(strokes[s]);
    if (eraser) drawEraser();
    if (laser.length) drawLaser(now);
  }

  function drawEraser() {
    ctx.save();
    ctx.beginPath();
    ctx.arc(eraser.x, eraser.y, ERASE_RADIUS, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(255, 255, 255, 0.35)";
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = "rgba(15, 23, 42, 0.7)";
    ctx.stroke();
    ctx.restore();
  }

  function drawShape(st) {
    var r = shapeBox(st);
    ctx.globalCompositeOperation = "source-over";
    ctx.strokeStyle = ctx.fillStyle = st.color || PEN_COLORS.red;
    ctx.lineWidth = st.width || strokeWidth(st.mode);
    ctx.beginPath();
    if (st.mode === "rect") ctx.rect(r.x, r.y, r.w, r.h);
    else ctx.ellipse(r.x + r.w / 2, r.y + r.h / 2, r.w / 2, r.h / 2, 0, 0, Math.PI * 2);
    if (st.fill) {
      ctx.globalAlpha = FILL_ALPHA;
      ctx.fill();
      ctx.globalAlpha = 1;
    }
    ctx.stroke();
  }

  function drawStroke(st) {
    var pts = st.pts;
    if (!pts.length) return;
    if (isShape(st.mode)) { drawShape(st); return; }
    if (st.mode === "mark") {
      ctx.globalCompositeOperation = "multiply";
      ctx.strokeStyle = "rgba(250, 204, 21, 0.55)";
    } else {
      ctx.globalCompositeOperation = "source-over";
      ctx.strokeStyle = st.color || PEN_COLORS.red;
    }
    ctx.lineWidth = st.width || strokeWidth(st.mode);
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    if (pts.length === 1) ctx.lineTo(pts[0].x + 0.1, pts[0].y);
    for (var i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
    ctx.stroke();
    ctx.globalCompositeOperation = "source-over";
  }

  function drawLaser(now) {
    ctx.save();
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    var since = now - released;
    var lift = activePointer !== null || since < LASER_HOLD ? 1 : 1 - (since - LASER_HOLD) / LIFT_FADE;
    for (var i = 1; i < laser.length; i++) {
      if (laser[i].start) continue;
      var a = laser[i].pressed ? lift : 1 - (now - laser[i].t) / LASER_LIFE;
      if (a <= 0) continue;
      ctx.strokeStyle = "rgba(239, 68, 68, " + (a * 0.6).toFixed(3) + ")";
      ctx.lineWidth = 2 + 6 * a;
      ctx.beginPath();
      ctx.moveTo(laser[i - 1].x, laser[i - 1].y);
      ctx.lineTo(laser[i].x, laser[i].y);
      ctx.stroke();
    }
    var head = laser[laser.length - 1];
    var idle = now - lastHover;
    var headAlpha = idle > HOVER_IDLE ? Math.max(0, 1 - (idle - HOVER_IDLE) / 600) : 1;
    if (head.pressed) headAlpha = Math.max(0, lift);
    if (headAlpha > 0) {
      ctx.globalAlpha = headAlpha;
      var glow = ctx.createRadialGradient(head.x, head.y, 2, head.x, head.y, 26);
      glow.addColorStop(0, "rgba(239, 68, 68, 0.55)");
      glow.addColorStop(1, "rgba(239, 68, 68, 0)");
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(head.x, head.y, 26, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#ef4444";
      ctx.beginPath();
      ctx.arc(head.x, head.y, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "rgba(255, 255, 255, 0.85)";
      ctx.beginPath();
      ctx.arc(head.x - 2, head.y - 2, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  /* ---- Activation ---- */

  /* The page's own copy and the extension's run in separate JS worlds, so window.Presenter
     cannot tell them apart; two overlays would replay every laser tap twice. */
  function enable() {
    if (!canvas) {
      if (document.documentElement.hasAttribute(OWNER)) return false;
      document.documentElement.setAttribute(OWNER, "");
      build();
    }
    if (!allowed) {
      allowed = true;
      if (embedded) try { sessionStorage.setItem(STORE + ":allowed", "1"); } catch (e) {}
    }
    return true;
  }

  function init() {
    if (inFrame) { state.on = false; bindFrame(); return; }
    if (embedded && (allowed || urlFlag())) enable();
  }

  /* set() takes any of mode, color (a PEN_COLORS name), size (a SIZES id), fill, allInput, dock ({edge, at}) and folded,
     for a carrier's own buttons (the extension popup) so mouse users need not reach the bar on the page. */
  window.Presenter = {
    enable: enable,
    show: function () { if (enable()) setOn(true); },
    hide: function () { if (canvas) setOn(false); },
    toggle: function () { if (canvas && state.on) setOn(false); else if (enable()) setOn(true); },
    shown: function () { return !!canvas && state.on; },
    clear: function () { if (canvas) clear(); },
    undo: function () { if (canvas) undo(); },
    viewport: function () { return vp; },
    state: snapshot,
    set: function (s) {
      if (!s || typeof s !== "object" || !enable()) return;
      if (s.mode === "laser" || MODES.test(s.mode)) setMode(s.mode);
      if (isColor(s.color)) setColor(s.color);
      if (sizeFrom(s)) setSize(sizeFrom(s));
      if (typeof s.fill === "boolean") setFill(s.fill);
      if (dockOf(s.dock)) setDock(s.dock);
      if (typeof s.folded === "boolean") setFolded(s.folded);
      if (typeof s.allInput === "boolean") setAllInput(s.allInput);
    },
    inFrame: inFrame,
    onChange: function (fn) { if (typeof fn === "function") changeListeners.push(fn); },
    frameState: function (s) {
      if (!inFrame || !s || typeof s !== "object") return;
      state.on = !!s.on;
      state.mode = MODES.test(s.mode) ? s.mode : "laser";
      state.allInput = !!s.allInput;
      if (typeof s.token === "string" && s.token) frameToken = s.token;
      if (!state.on) { frameActive = null; frameTap = null; }
    }
  };

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
