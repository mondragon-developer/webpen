const L = require("./lib");
const RED = (p) => p && p[0] > 200 && p[1] < 100 && p[3] > 0;
const BLUE = (p) => p && p[2] > 200 && p[0] < 100 && p[3] > 0;
const BLACK = (p) => p && p[0] < 60 && p[1] < 60 && p[2] < 60 && p[3] > 200;
const CLEAR = (p) => p && p[3] === 0;
const out = [];
const log = (name, ok, info) => { out.push({ name, ok, info }); console.log((ok ? "PASS " : "FAIL ") + name + (info ? "  " + JSON.stringify(info) : "")); };

async function clickBar(page, label) {
  await page.evaluate((label) => {
    const q = (s) => document.querySelector(s) || (document.querySelector(".presenter-host") && document.querySelector(".presenter-host").shadowRoot.querySelector(s));
    const b = Array.from(q(".presenter-bar").querySelectorAll("button")).find((x) => x.textContent.trim().startsWith(label));
    b.click();
  }, label);
  await L.settle(page, 50);
}

async function drawTests(page, name, origin) {
  const ox = origin ? origin.x : 300, oy = origin ? origin.y : 300;
  const u0 = await L.ui(page);
  log(name + ": bar shown inside viewport", u0.hasBar && !u0.barHidden && u0.bar.y + u0.bar.h <= u0.vh && u0.bar.x >= 0, { bar: u0.bar, vh: u0.vh, btns: u0.btns.map((b) => b.w + "x" + b.h + "/" + b.cs).join(" ") });
  log(name + ": canvas covers viewport", u0.canvas && u0.canvas.x === 0 && u0.canvas.y === 0 && u0.canvas.w === u0.vw && u0.canvas.h === u0.vh, u0.canvas);
  const r1 = await L.pen(page, [{ x: ox, y: oy }, { x: ox + 30, y: oy }, { x: ox + 60, y: oy }]);
  await L.settle(page, 100);
  log(name + ": laser pen stroke paints", RED(await L.pixel(page, ox + 60, oy)), { targets: r1.map((r) => r.target + (r.prevented ? "!" : "")).join(",") });
  await clickBar(page, "Pen");
  await L.pen(page, [{ x: ox, y: oy + 40 }, { x: ox + 60, y: oy + 40 }]);
  await L.settle(page, 100);
  log(name + ": pen red paints", RED(await L.pixel(page, ox + 30, oy + 40)));
  await clickBar(page, "Red");
  await L.pen(page, [{ x: ox, y: oy + 80 }, { x: ox + 60, y: oy + 80 }]);
  await L.settle(page, 100);
  log(name + ": pen blue paints", BLUE(await L.pixel(page, ox + 30, oy + 80)));
  await L.pen(page, [{ x: ox, y: oy + 120 }, { x: ox + 60, y: oy + 120 }], { pointerType: "mouse", pointerId: 1 });
  await L.settle(page, 100);
  log(name + ": mouse does not draw", CLEAR(await L.pixel(page, ox + 30, oy + 120)));
  await clickBar(page, "Erase");
  await L.pen(page, [{ x: ox + 30, y: oy + 30 }, { x: ox + 30, y: oy + 50 }]);
  await L.settle(page, 100);
  log(name + ": erase removes red", CLEAR(await L.pixel(page, ox + 30, oy + 40)));
  await clickBar(page, "Undo");
  await L.settle(page, 100);
  log(name + ": undo restores red", RED(await L.pixel(page, ox + 30, oy + 40)));
  const before = await page.evaluate(() => scrollY);
  await page.evaluate(() => window.scrollBy(0, 50));
  await L.settle(page, 200);
  const after = await page.evaluate(() => scrollY);
  if (after !== before) {
    log(name + ": stroke moves with the page on scroll", RED(await L.pixel(page, ox + 30, oy + 40 - (after - before))) && CLEAR(await L.pixel(page, ox + 30, oy + 40)), { before, after });
    await page.evaluate((b) => window.scrollTo(0, b), before);
    await L.settle(page, 200);
  } else log(name + ": scroll test skipped (page not scrollable)", true);
  await clickBar(page, "Clear");
  await L.settle(page, 100);
  log(name + ": clear empties", CLEAR(await L.pixel(page, ox + 30, oy + 40)) && CLEAR(await L.pixel(page, ox + 30, oy + 80)));
  await clickBar(page, "Laser");
}

async function toRed(page) {
  const color = () => page.evaluate(() => document.querySelector(".presenter-host").shadowRoot.querySelector(".presenter-color").textContent.trim());
  for (let i = 0; i < 3 && (await color()) !== "Red"; i++) await clickShadow(page, ".presenter-color");
}

// The fill is the pen color at FILL_ALPHA, so it passes RED too; only alpha tells it apart.
const TINT = (p) => p && p[0] > 200 && p[3] > 30 && p[3] < 90;

async function shapeTests(page, name) {
  const ox = 300, oy = 300;
  const drag = (a, b) => L.pen(page, [a, { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, b]);
  // Every pen lift in any mode restarts the laser hold, so the note drawTests wrote at
  // y 300 is still up; let it fade before reading pixels there.
  await L.settle(page, 900);
  // drawTests leaves the color on blue
  await toRed(page);
  await clickBar(page, "Box");
  await drag({ x: ox, y: oy }, { x: ox + 100, y: oy + 60 });
  await L.settle(page, 100);
  log(name + ": box outline paints, inside stays empty", RED(await L.pixel(page, ox + 50, oy)) && RED(await L.pixel(page, ox + 100, oy + 30)) && CLEAR(await L.pixel(page, ox + 50, oy + 30)));
  await drag({ x: ox, y: oy + 100 }, { x: ox + 80, y: oy + 176 });
  await L.settle(page, 100);
  log(name + ": nearly even sides snap to a square", RED(await L.pixel(page, ox + 40, oy + 180)) && CLEAR(await L.pixel(page, ox + 40, oy + 176)));
  await clickBar(page, "Fill");
  await clickBar(page, "Oval");
  await drag({ x: ox + 300, y: oy + 60 }, { x: ox + 200, y: oy });
  await L.settle(page, 100);
  const centre = await L.pixel(page, ox + 250, oy + 30);
  log(name + ": oval dragged backwards, filled with a tint", RED(await L.pixel(page, ox + 200, oy + 30)) && TINT(centre) && CLEAR(await L.pixel(page, ox + 202, oy + 2)), { centre });
  await clickBar(page, "Erase");
  await L.pen(page, [{ x: ox + 250, y: oy + 30 }]);
  await L.settle(page, 100);
  log(name + ": erasing inside a filled oval removes it whole", CLEAR(await L.pixel(page, ox + 250, oy + 30)) && CLEAR(await L.pixel(page, ox + 200, oy + 30)));
  await L.pen(page, [{ x: ox + 50, y: oy + 30 }]);
  await L.settle(page, 100);
  log(name + ": erasing inside an outlined box leaves it", RED(await L.pixel(page, ox + 50, oy)));
  await L.pen(page, [{ x: ox + 50, y: oy + 4 }]);
  await L.settle(page, 100);
  const edge = [await L.pixel(page, ox + 50, oy), await L.pixel(page, ox, oy + 30), await L.pixel(page, ox + 40, oy + 180)];
  log(name + ": erasing a box edge removes the whole box", CLEAR(edge[0]) && CLEAR(edge[1]) && RED(edge[2]), { edge });
  await clickBar(page, "Undo");
  await L.settle(page, 100);
  log(name + ": undo brings the box back whole", RED(await L.pixel(page, ox + 50, oy)) && RED(await L.pixel(page, ox, oy + 30)));
  const before = await page.evaluate(() => scrollY);
  await page.evaluate(() => window.scrollBy(0, 50));
  await L.settle(page, 200);
  const after = await page.evaluate(() => scrollY);
  if (after !== before) {
    log(name + ": box moves with the page on scroll", RED(await L.pixel(page, ox + 50, oy - (after - before))) && CLEAR(await L.pixel(page, ox + 50, oy)), { before, after });
    await page.evaluate((b) => window.scrollTo(0, b), before);
    await L.settle(page, 200);
  } else log(name + ": shape scroll test skipped (page not scrollable)", true);
  // A tap in Box mode is a slip: it must leave no undo entry, so the next Undo takes back
  // the oval's erase rather than an invisible zero-size box.
  await clickBar(page, "Box");
  await L.pen(page, [{ x: ox + 500, y: oy }]);
  await clickBar(page, "Undo");
  await L.settle(page, 100);
  log(name + ": a tap in Box mode draws nothing and leaves no undo step", TINT(await L.pixel(page, ox + 250, oy + 30)) && CLEAR(await L.pixel(page, ox + 500, oy)));
  await clickBar(page, "Clear");
  await clickBar(page, "Fill");
  await L.settle(page, 100);
  const left = [await L.pixel(page, ox + 50, oy), await L.pixel(page, ox + 250, oy + 30), await L.pixel(page, ox + 40, oy + 180)];
  log(name + ": clear empties shapes", left.every(CLEAR), { left });
  await clickBar(page, "Laser");
}

const inkBar = (page) => page.evaluate(() => {
  const root = document.querySelector(".presenter-host").shadowRoot;
  const sizes = Array.from(root.querySelectorAll("button[data-size]"));
  const color = root.querySelector(".presenter-color");
  return { color: color ? color.textContent.trim() : null, sizes: sizes.map((b) => b.dataset.size),
           pressed: sizes.filter((b) => b.getAttribute("aria-pressed") === "true").map((b) => b.dataset.size),
           named: sizes.every((b) => !!b.getAttribute("aria-label") && !!b.title),
           boxes: sizes.map((b) => { const r = b.getBoundingClientRect(); return Math.round(r.width) + "x" + Math.round(r.height); }) };
});

// Pen colors and line sizes. Starts and ends on Laser, red, the normal size.
async function inkTests(page, name) {
  const ox = 300, oy = 300;
  const line = (y) => L.pen(page, [{ x: ox, y }, { x: ox + 30, y }, { x: ox + 60, y }]);
  await clickBar(page, "Clear");
  await toRed(page);
  const b = await inkBar(page);
  const walk = [b.color];
  await clickBar(page, "Pen");
  for (let i = 0; i < 3; i++) {
    await clickShadow(page, ".presenter-color");
    walk.push((await inkBar(page)).color);
    if (walk[walk.length - 1] === "Black") { await line(oy); await L.settle(page, 100); }
  }
  log(name + ": the color button walks red, blue, black and back to red", walk.join(",") === "Red,Blue,Black,Red", { walk });
  const black = await L.pixel(page, ox + 30, oy);
  log(name + ": black pen paints black", BLACK(black), { black });
  log(name + ": four line sizes, each a named button of its own, normal chosen at first", b.sizes.join(",") === "fine,normal,thick,bold" && b.pressed.join(",") === "normal" && b.named && b.boxes.every((s) => s.split("x").every((n) => Number(n) >= 32)), b);
  const rows = [], pressed = [];
  for (let i = 0; i < b.sizes.length; i++) {
    await clickShadow(page, 'button[data-size="' + b.sizes[i] + '"]');
    pressed.push((await inkBar(page)).pressed.join("+"));
    await line(oy + 60 + i * 50);
    await L.settle(page, 100);
    rows.push(await L.inkedRows(page, ox + 30, oy + 60 + i * 50, 20));
  }
  const want = [[1, 2], [3, 4], [6, 8], [11, 13]];
  log(name + ": one tap picks a size, from a hairline to a bold line", rows.every((r, i) => r >= want[i][0] && r <= want[i][1]) && pressed.join(",") === b.sizes.join(","), { rows, pressed });
  await clickBar(page, "Mark");
  await line(oy + 320);
  await L.settle(page, 100);
  const mark = await L.inkedRows(page, ox + 30, oy + 320, 40);
  await clickShadow(page, 'button[data-size="fine"]');
  await line(oy + 400);
  await L.settle(page, 100);
  const fineMark = await L.inkedRows(page, ox + 30, oy + 400, 40);
  log(name + ": the size also sets the highlighter, bold and fine", mark >= 44 && mark <= 50 && fineMark >= 10 && fineMark <= 14, { mark, fineMark });
  await clickShadow(page, 'button[data-size="normal"]');
  await clickBar(page, "Clear");
  await clickBar(page, "Laser");
}

// The laser note stays while the pen touches and goes soon after it lifts; it keeps its
// own width whatever line size is chosen. Starts and ends on Laser.
async function laserTests(page, name) {
  const ox = 300, oy = 500;
  await clickBar(page, "Laser");
  await clickShadow(page, 'button[data-size="bold"]');
  await L.settle(page, 900);
  await L.pen(page, [{ x: ox, y: oy }, { x: ox + 60, y: oy }, { x: ox + 120, y: oy }], { keepDown: true });
  await L.settle(page, 1300);
  const held = await L.pixel(page, ox + 40, oy);
  const width = await L.inkedRows(page, ox + 40, oy, 20);
  log(name + ": the laser note stays for as long as the pen is down", RED(held), { held });
  log(name + ": the laser keeps its own thin line on the bold size", width >= 6 && width <= 9, { width });
  await L.pen(page, [{ x: ox + 120, y: oy }], { liftOnly: true });
  await L.settle(page, 120);
  const grace = await L.pixel(page, ox + 40, oy);
  log(name + ": it is still there a moment after the lift, so quick strokes join up", RED(grace), { grace });
  await L.settle(page, 800);
  const gone = [await L.pixel(page, ox + 40, oy), await L.pixel(page, ox + 120, oy)];
  log(name + ": it is gone within a second of the lift", gone.every(CLEAR), { gone });
  await clickShadow(page, 'button[data-size="normal"]');
}

// The maker's mark is the last thing on the bar: pixels on a white plate, named for a
// screen reader, and no target of its own, so a touch on it is a touch on the bar.
async function brandTests(page, name) {
  const m = await page.evaluate(() => {
    const root = document.querySelector(".presenter-host").shadowRoot;
    const bar = root.querySelector(".presenter-bar"), mark = root.querySelector("canvas.presenter-mark");
    if (!mark) return null;
    const r = mark.getBoundingClientRect();
    const d = mark.getContext("2d").getImageData(0, 0, mark.width, mark.height).data;
    let orange = 0, dark = 0;
    for (let i = 0; i < d.length; i += 4) {
      if (d[i] > 180 && d[i + 1] > 60 && d[i + 1] < 170 && d[i + 2] < 90) orange++;
      if (d[i] < 70 && d[i + 1] < 70 && d[i + 2] < 70) dark++;
    }
    const hit = root.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
    return { last: bar.lastElementChild === mark, role: mark.getAttribute("role"), label: mark.getAttribute("aria-label"), title: mark.title,
             box: Math.round(r.width) + "x" + Math.round(r.height), corner: [d[0], d[1], d[2], d[3]].join(","), orange, dark, hitsBar: hit === bar,
             insideBar: r.right <= bar.getBoundingClientRect().right && r.bottom <= bar.getBoundingClientRect().bottom };
  });
  log(name + ": the MDragon Solutions mark closes the bar, named for a screen reader", !!m && m.last && m.insideBar && m.role === "img" && m.label === "MDragon Solutions" && /MDragon Solutions/.test(m.title) && m.box === "26x26", m);
  log(name + ": the mark is drawn in its orange and black on a white plate", !!m && m.corner === "255,255,255,255" && m.orange > 40 && m.dark > 40, m && { corner: m.corner, orange: m.orange, dark: m.dark });
  log(name + ": a touch on the mark lands on the bar, not on a control of its own", !!m && m.hitsBar);
  // A screen exactly as tall as the buttons: the mark must not push the bar into a second column.
  const size = page.viewportSize();
  const fit = await page.evaluate(() => {
    const root = document.querySelector(".presenter-host").shadowRoot;
    return root.querySelectorAll(".presenter-bar button").length * (root.querySelector(".presenter-grip").offsetHeight + 4) + 28;
  });
  await page.setViewportSize({ width: size.width, height: fit }); await L.settle(page, 200);
  await clickShadow(page, ".presenter-grip"); await L.settle(page, 100);
  const u = await page.evaluate(() => {
    const root = document.querySelector(".presenter-host").shadowRoot;
    const box = (el) => el.getBoundingClientRect();
    const grip = box(root.querySelector(".presenter-grip")), mark = box(root.querySelector(".presenter-mark"));
    const others = Array.from(root.querySelectorAll(".presenter-bar button:not(.presenter-grip)")).map(box);
    return { upright: root.querySelector(".presenter-bar").classList.contains("presenter-upright"),
             columns: new Set(others.map((b) => Math.round(b.left))).size, sameRow: mark.top >= grip.top - 1 && mark.bottom <= grip.bottom + 1,
             beside: mark.left >= grip.right, gripWide: Math.round(grip.width), below: others.every((b) => b.top >= grip.bottom) };
  });
  log(name + ": upright, the mark shares the grip's row and the bar stays one column", u.upright && u.columns === 1 && u.sameRow && u.beside && u.below && u.gripWide >= 28, u);
  for (let i = 0; i < 3; i++) await clickShadow(page, ".presenter-grip");
  await page.setViewportSize(size); await L.settle(page, 200);
}

async function dockBox(page) {
  return page.evaluate(() => {
    const root = document.querySelector(".presenter-host").shadowRoot;
    const r = (el) => { const b = el.getBoundingClientRect(); return { x: Math.round(b.x), y: Math.round(b.y), w: Math.round(b.width), h: Math.round(b.height), hidden: el.hidden }; };
    return { bar: r(root.querySelector(".presenter-bar")), pill: r(root.querySelector(".presenter-pill")), grip: r(root.querySelector(".presenter-grip")),
             pillText: root.querySelector(".presenter-pill").textContent, v: getComputedStyle(document.documentElement).getPropertyValue("--webpen-presenter-bar").trim(), vw: innerWidth, vh: innerHeight };
  });
}

// Synthetic pen drag that starts on a handle inside the shadow root and moves over the page.
async function penDrag(page, sel, to) {
  return page.evaluate(({ sel, to }) => {
    const h = document.querySelector(".presenter-host").shadowRoot.querySelector(sel);
    const b = h.getBoundingClientRect();
    const from = { x: b.x + b.width / 2, y: b.y + b.height / 2 };
    const mk = (n, p, buttons) => new PointerEvent(n, { bubbles: true, cancelable: true, composed: true, pointerType: "pen", pointerId: 21, isPrimary: true, clientX: p.x, clientY: p.y, buttons, button: n === "pointermove" ? -1 : 0, view: window });
    h.dispatchEvent(mk("pointerdown", from, 1));
    for (let i = 1; i <= 6; i++) {
      const p = { x: from.x + (to.x - from.x) * i / 6, y: from.y + (to.y - from.y) * i / 6 };
      (document.elementFromPoint(p.x, p.y) || document.body).dispatchEvent(mk("pointermove", p, 1));
    }
    (document.elementFromPoint(to.x, to.y) || document.body).dispatchEvent(mk("pointerup", to, 0));
    return from;
  }, { sel, to });
}

async function clickShadow(page, sel) {
  await page.evaluate((sel) => document.querySelector(".presenter-host").shadowRoot.querySelector(sel).click(), sel);
  await L.settle(page, 50);
}

async function dockTests(page, name, savedState) {
  await clickBar(page, "Pen");
  let d = await dockBox(page);
  // A real mouse drag, with the pointer capture a browser applies to it.
  await page.mouse.move(d.grip.x + d.grip.w / 2, d.grip.y + d.grip.h / 2);
  await page.mouse.down();
  await page.mouse.move(d.vw / 2, d.vh / 2, { steps: 5 });
  await page.mouse.move(d.vw - 20, d.vh / 2, { steps: 5 });
  await page.mouse.up();
  await L.settle(page, 100);
  d = await dockBox(page);
  // Dropped halfway down, the tall bar reaches the bottom corner, so it reports its height.
  const reaches = d.bar.y + d.bar.h > d.vh - 80;
  log(name + ": dragging the grip to the right edge stands the bar upright there", d.bar.x + d.bar.w === d.vw - 12 && d.bar.h > d.bar.w && d.v === (reaches ? d.vh - d.bar.y : 0) + "px", { bar: d.bar, v: d.v });
  // Near the left, where the grip can follow whatever the bar's width in this machine's font.
  const from = await penDrag(page, ".presenter-grip", { x: 200, y: d.vh - 10 });
  await L.settle(page, 100);
  d = await dockBox(page);
  log(name + ": a pen drag on the grip lays the bar along the bottom and draws nothing", d.bar.y + d.bar.h === d.vh - 12 && d.bar.w > d.bar.h && CLEAR(await L.pixel(page, (from.x + 200) / 2, (from.y + d.vh - 10) / 2)) && d.v === (d.vh - d.bar.y) + "px", { bar: d.bar, v: d.v });
  log(name + ": the grip stays under the pen after the bar turns", Math.abs(d.grip.x + d.grip.w / 2 - 200) <= 2, { grip: d.grip });
  // The click that trails a drop is ignored for a moment, so a real tap comes later.
  await L.settle(page, 450);
  await clickShadow(page, ".presenter-grip");
  d = await dockBox(page);
  log(name + ": a tap on the grip moves the bar to the next edge (right)", d.bar.x + d.bar.w === d.vw - 12 && d.bar.h > d.bar.w, { bar: d.bar });
  await clickShadow(page, ".presenter-grip");
  d = await dockBox(page);
  log(name + ": and the next (top)", d.bar.y === 12 && d.bar.w > d.bar.h, { bar: d.bar });
  await clickBar(page, "Fold");
  d = await dockBox(page);
  log(name + ": Fold leaves one pill with the current tool at the same spot", d.bar.hidden && !d.pill.hidden && d.pill.y === 12 && /Pen/.test(d.pillText) && d.v === "0px", { pill: d.pill, text: d.pillText });
  await L.pen(page, [{ x: 300, y: 400 }, { x: 360, y: 400 }]);
  await L.settle(page, 100);
  const inked = await L.pixel(page, 330, 400);
  log(name + ": the pen keeps drawing while folded", !!inked && inked[3] > 0, { inked });
  await penDrag(page, ".presenter-pill", { x: 30, y: d.vh - 10 });
  await L.settle(page, 450);
  d = await dockBox(page);
  log(name + ": the pill drags to the bottom left and reports its height", d.pill.x === 12 && d.pill.y + d.pill.h === d.vh - 12 && d.v === (d.vh - d.pill.y) + "px", { pill: d.pill, v: d.v });
  if (savedState) {
    await page.reload(); await L.settle(page, 600);
    d = await dockBox(page);
    log(name + ": dock and fold are back after a reload", d.bar.hidden && !d.pill.hidden && d.pill.y + d.pill.h === d.vh - 12, { pill: d.pill });
  }
  await clickShadow(page, ".presenter-pill");
  d = await dockBox(page);
  log(name + ": a tap on the pill unfolds the bar where the pill was", !d.bar.hidden && d.pill.hidden && d.bar.x === 12 && d.bar.y + d.bar.h === d.vh - 12, { bar: d.bar });
  await clickBar(page, "Clear");
  await clickBar(page, "Laser");
}

function summary() {
  const fails = out.filter((o) => !o.ok).length;
  console.log("\n" + (out.length - fails) + " pass, " + fails + " fail");
  return fails;
}

module.exports = { RED, BLUE, BLACK, CLEAR, TINT, log, clickBar, drawTests, shapeTests, inkTests, laserTests, brandTests, dockTests, summary };
