// Zelda — home page: live skeleton hero + letter trail, glyph inspector, three-row tester.
(async function () {
  const $ = (s, r = document) => r.querySelector(s);
  const NS = "http://www.w3.org/2000/svg";
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const small = () => innerWidth < 600;

  const DATA = window.ZELDA_GLYPHS || await fetch("data/glyphs.json").then((r) => r.json());
  const MASTERS = DATA.masters; // sorted by wght
  const REG = MASTERS.find((m) => m.name === "Regular") || MASTERS[0];
  const CAP = DATA.capHeight || 662;
  const BY_CHAR = {};
  for (const [name, g] of Object.entries(REG.glyphs)) if (g.u) BY_CHAR[String.fromCodePoint(g.u)] = name;

  const HE = { "א": "אלף", "ב": "בית", "ג": "גימל", "ד": "דלת", "ה": "הא", "ו": "וו", "ז": "זין", "ח": "חית", "ט": "טית", "י": "יוד", "כ": "כף", "ך": "כף סופית", "ל": "למד", "מ": "מם", "ם": "מם סופית", "נ": "נון", "ן": "נון סופית", "ס": "סמך", "ע": "עין", "פ": "פא", "ף": "פא סופית", "צ": "צדי", "ץ": "צדי סופית", "ק": "קוף", "ר": "ריש", "ש": "שין", "ת": "תו", "0": "אפס", "1": "אחת", "2": "שתיים", "3": "שלוש", "4": "ארבע", "5": "חמש", "6": "שש", "7": "שבע", "8": "שמונה", "9": "תשע", "₪": "שקל", "€": "אירו" };
  const WNAME = { 200: "דק מאוד", 300: "דק", 400: "רגיל", 700: "בולד" };

  // ── outlines ──
  // Glyph at any weight: linear interpolation between the two nearest masters.
  function outline(name, w) {
    let a = MASTERS[0], b = MASTERS[MASTERS.length - 1];
    for (let i = 0; i < MASTERS.length - 1; i++) if (w >= MASTERS[i].wght && w <= MASTERS[i + 1].wght) { a = MASTERS[i]; b = MASTERS[i + 1]; break; }
    const ga = a.glyphs[name], gb = b.glyphs[name];
    if (!ga) return null;
    if (!gb || ga.s.length !== gb.s.length) return ga;
    const t = b.wght === a.wght ? 0 : (w - a.wght) / (b.wght - a.wght);
    const L = (p, q) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
    return { w: ga.w + (gb.w - ga.w) * t, s: ga.s.map((seg, i) => [seg[0], ...seg.slice(1).map((p, j) => L(p, gb.s[i][j + 1]))]) };
  }

  // Editable points: shared objects, so dragging moves path, handles and node together.
  function model(g, dx = 0) {
    const pts = [], segs = [];
    let start = null, prev = null;
    const P = (p, kind) => { const o = { x: p[0] + dx, y: p[1], ox: p[0] + dx, oy: p[1], vx: 0, vy: 0, kind, kids: [] }; pts.push(o); return o; };
    const isStart = (p) => start && Math.abs(p[0] + dx - start.ox) < .5 && Math.abs(p[1] - start.oy) < .5;
    for (const s of g.s) {
      const op = s[0];
      if (op === "moveTo") { start = prev = P(s[1], "on"); segs.push(["M", prev]); }
      else if (op === "lineTo") { const p = isStart(s[1]) ? start : P(s[1], "on"); segs.push(["L", p]); prev = p; }
      else if (op === "curveTo") {
        const c1 = P(s[1], "off"), c2 = P(s[2], "off");
        const e = isStart(s[3]) ? start : P(s[3], "on");
        prev.kids.push(c1); e.kids.push(c2);
        segs.push(["C", c1, c2, e, prev]); prev = e;
      } else if (op === "closePath") segs.push(["Z"]);
    }
    return { pts, segs };
  }
  const pathD = (segs) => segs.map((s) => s[0] === "Z" ? "Z" : s[0] === "C" ? `C${s[1].x} ${-s[1].y} ${s[2].x} ${-s[2].y} ${s[3].x} ${-s[3].y}` : `${s[0]}${s[1].x} ${-s[1].y}`).join("");
  const el = (tag, attrs = {}, parent) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); parent && parent.append(e); return e; };

  // Draw: baseline + top line, fill, outline, handles, nodes. Returns update() for redraws.
  // Shows the letter as it is seen: only its outer outline (overlapping parts are merged by a mask),
  // and only the points on that outline; points buried inside the fill are hidden.
  let maskN = 0;
  function drawSkeleton(svg, m, { x0, x1, unitPx, nodeSize = 8, hit = true }) {
    svg.textContent = "";
    for (const y of [0, CAP]) el("line", { class: "metric", x1: x0, x2: x1, y1: -y, y2: -y }, svg);
    const id = "skm" + ++maskN;
    const mask = el("mask", { id, maskUnits: "userSpaceOnUse", x: -1e5, y: -1e5, width: 2e5, height: 2e5 }, el("defs", {}, svg));
    el("rect", { x: -1e5, y: -1e5, width: 2e5, height: 2e5, fill: "#fff" }, mask);
    const hole = el("path", { fill: "#000" }, mask);
    const fill = el("path", { class: "fill" }, svg);
    const line = el("path", { class: "line", mask: `url(#${id})` }, svg);
    const hg = el("g", {}, svg);
    const handles = [];
    for (const s of m.segs) if (s[0] === "C") handles.push([s[4], s[1]], [s[3], s[2]]);
    const hl = handles.map(() => el("line", { class: "h" }, hg));
    const ng = el("g", {}, svg);
    const r = (nodeSize / 2) * unitPx;
    const dots = m.pts.map((p) => {
      const g = el("g", { class: "node" }, ng);
      if (hit) el("circle", { class: "hit", r: r * 3 }, g);
      if (p.kind === "on") el("rect", { class: "on", x: -r, y: -r, width: 2 * r, height: 2 * r }, g);
      else el("circle", { class: "off", r: r * .85 }, g);
      g._p = p;
      return g;
    });
    // a point is buried when every spot just around it is inside the filled letter
    const pt = new DOMPoint();
    const inside = (x, y) => { pt.x = x; pt.y = -y; return fill.isPointInFill(pt); };
    const RING = [...Array(8)].map((_, i) => [Math.cos(i * Math.PI / 4), Math.sin(i * Math.PI / 4)]);
    const buried = (p) => RING.every(([cx, cy]) => inside(p.x + cx * 4, p.y + cy * 4));
    function update() {
      const d = pathD(m.segs);
      fill.setAttribute("d", d); line.setAttribute("d", d); hole.setAttribute("d", d);
      const hide = new Set(m.pts.filter((p) => p.kind === "on" && buried(p)));
      for (const p of hide) p.kids.forEach((k) => hide.add(k));
      handles.forEach(([a, b], i) => {
        hl[i].setAttribute("x1", a.x); hl[i].setAttribute("y1", -a.y); hl[i].setAttribute("x2", b.x); hl[i].setAttribute("y2", -b.y);
        hl[i].classList.toggle("in", hide.has(a));
      });
      dots.forEach((g) => { g.setAttribute("transform", `translate(${g._p.x} ${-g._p.y})`); g.classList.toggle("in", hide.has(g._p)); });
    }
    update();
    return { update, dots };
  }

  // ════════ HERO ════════
  // The word is a real text field (hidden): typing, arrows, selection and delete are native.
  // We draw its skeleton, plus our own caret and selection, and map clicks back to positions.
  const hero = $("#hero"), heroSvg = $("#heroSvg"), heroInput = $("#heroInput"), heroW = $("#heroW"), heroWord = $(".hero-word");
  const TOP = 800, BOT = -230;
  let edges = [0], unitPx = 1;
  function layoutHero() {
    const w = +heroW.value;
    $("#heroWOut").textContent = w;
    const parts = [...heroInput.value].map((c) => {
      const name = c === " " ? "space" : BY_CHAR[c];
      return (name && outline(name, w)) || { w: 320, s: [] };
    });
    const total = parts.reduce((a, g) => a + g.w, 0);
    const cw = heroWord.clientWidth - 2 * parseFloat(getComputedStyle(heroWord).paddingLeft || 0) || 1000;
    const ch = heroWord.clientHeight || 500;
    const H = TOP - BOT, pad = small() ? 40 : 160;
    // fixed letter size: a short word keeps the same size, a long one shrinks to fit
    const W = Math.max(total + 2 * pad, H * cw / ch);
    const x0 = (W - total) / 2;
    heroSvg.setAttribute("viewBox", `0 ${-TOP} ${W} ${H}`);
    unitPx = W / cw;
    let x = x0 + total; edges = [x];
    const segs = [], pts = [];
    for (const g of parts) { x -= g.w; const mm = model(g, x); segs.push(...mm.segs); pts.push(...mm.pts); edges.push(x); }
    drawSkeleton(heroSvg, { segs, pts }, { x0: x0 - 60, x1: x0 + total + 60, unitPx, nodeSize: small() ? 4 : 6, hit: false });
    drawCaret();
  }
  function drawCaret() {
    heroSvg.querySelectorAll(".caret, .hsel").forEach((e) => e.remove());
    const n = edges.length - 1;
    const a = Math.min(heroInput.selectionStart ?? n, n), b = Math.min(heroInput.selectionEnd ?? a, n);
    const y = -CAP - 70, h = CAP + 140;
    if (a !== b) {
      const r = el("rect", { class: "hsel", x: edges[Math.max(a, b)], y, width: edges[Math.min(a, b)] - edges[Math.max(a, b)], height: h });
      heroSvg.insertBefore(r, heroSvg.querySelector(".fill"));
    } else {
      el("rect", { class: "caret", x: edges[a] - .75 * unitPx, y, width: 1.5 * unitPx, height: h }, heroSvg);
    }
  }
  function indexAt(ev) {
    const pt = new DOMPoint(ev.clientX, ev.clientY).matrixTransform(heroSvg.getScreenCTM().inverse());
    const n = edges.length - 1;
    if (pt.x >= edges[0]) return 0;
    for (let i = 0; i < n; i++) if (pt.x >= edges[i + 1]) return pt.x > (edges[i] + edges[i + 1]) / 2 ? i : i + 1;
    return n;
  }
  // mouse / touch: click places the caret, drag selects, double click selects a word
  let anchor = null;
  heroWord.addEventListener("pointerdown", (e) => {
    if (e.button) return;
    e.preventDefault();
    heroInput.focus({ preventScroll: true });
    const i = indexAt(e);
    anchor = e.shiftKey ? (heroInput.selectionDirection === "backward" ? heroInput.selectionEnd : heroInput.selectionStart) : i;
    heroInput.setSelectionRange(Math.min(anchor, i), Math.max(anchor, i), i < anchor ? "backward" : "forward");
    heroWord.setPointerCapture(e.pointerId);
    drawCaret();
  });
  heroWord.addEventListener("pointermove", (e) => {
    if (anchor === null) return;
    const i = indexAt(e);
    heroInput.setSelectionRange(Math.min(anchor, i), Math.max(anchor, i), i < anchor ? "backward" : "forward");
    drawCaret();
  });
  const endDrag = () => (anchor = null);
  heroWord.addEventListener("pointerup", endDrag);
  heroWord.addEventListener("pointercancel", endDrag);
  heroWord.addEventListener("dblclick", (e) => {
    const v = heroInput.value, i = indexAt(e);
    let s = i, t = i;
    while (s > 0 && v[s - 1] !== " ") s--;
    while (t < v.length && v[t] !== " ") t++;
    heroInput.setSelectionRange(s, t); drawCaret();
  });
  heroW.addEventListener("input", layoutHero);
  heroInput.addEventListener("input", layoutHero);
  for (const ev of ["keyup", "keydown", "select", "focus"]) heroInput.addEventListener(ev, () => requestAnimationFrame(drawCaret));
  document.addEventListener("selectionchange", () => document.activeElement === heroInput && drawCaret());
  addEventListener("resize", layoutHero);
  layoutHero();
  if (!matchMedia("(pointer: coarse)").matches) {
    heroInput.focus({ preventScroll: true });
    heroInput.setSelectionRange(heroInput.value.length, heroInput.value.length);
    drawCaret();
  }
  // typing while the hero is on screen goes into the word, even if focus moved elsewhere
  addEventListener("keydown", (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey || document.activeElement === heroInput) return;
    if (document.activeElement && document.activeElement.closest("input, textarea, select, [contenteditable], button")) return;
    if (hero.getBoundingClientRect().bottom < 80) return;
    if (e.key.length === 1 || e.key === "Backspace") heroInput.focus({ preventScroll: true });
  });

  // free letter trail: loose red letters that follow the cursor in a mess
  const trail = $("#trail");
  const LETTERS = "אבגדהוזחטיכלמנסעפצקרשתךםןףץ";
  let last = null, travelled = 0;
  function letter(x, y, vx, vy) {
    const s = document.createElement("span");
    s.className = "fl";
    s.textContent = LETTERS[Math.floor(Math.random() * LETTERS.length)];
    const size = Math.round((small() ? 14 : 18) + Math.random() ** 1.8 * (small() ? 30 : 52));
    s.style.fontSize = size + "px";
    s.style.fontWeight = Math.round(200 + Math.random() * 500);
    trail.append(s);
    const jx = (Math.random() - .5) * 46, jy = (Math.random() - .5) * 46;
    const x0 = x + jx - size * .3, y0 = y + jy - size * .5;
    const r0 = (Math.random() - .5) * 50, r1 = r0 + (Math.random() - .5) * 70;
    const dx = vx * 4 + (Math.random() - .5) * 90, dy = vy * 4 + 30 + Math.random() * 80;
    const dur = 1100 + Math.random() * 700;
    s.animate([
      { transform: `translate(${x0}px, ${y0}px) rotate(${r0}deg) scale(.4)`, opacity: 0 },
      { transform: `translate(${x0 + dx * .12}px, ${y0 + dy * .12}px) rotate(${r0}deg) scale(1)`, opacity: 1, offset: .12 },
      { transform: `translate(${x0 + dx * .6}px, ${y0 + dy * .6}px) rotate(${(r0 + r1) / 2}deg) scale(1)`, opacity: 1, offset: .6 },
      { transform: `translate(${x0 + dx}px, ${y0 + dy}px) rotate(${r1}deg) scale(.85)`, opacity: 0 },
    ], { duration: dur, easing: "cubic-bezier(.2,.6,.4,1)", fill: "forwards" }).onfinish = () => s.remove();
    while (trail.children.length > 60) trail.firstChild.remove();
  }
  if (!reduced) {
    hero.addEventListener("pointermove", (e) => {
      if (e.target.closest(".hero-meta")) { last = null; return; }
      const r = hero.getBoundingClientRect();
      const x = e.clientX - r.left, y = e.clientY - r.top;
      if (!last) { last = [x, y]; return; }
      const dx = x - last[0], dy = y - last[1];
      travelled += Math.hypot(dx, dy);
      if (travelled > 18) { travelled = 0; letter(x, y, dx, dy); if (Math.random() < .35) letter(x, y, dx, dy); }
      last = [x, y];
    });
    hero.addEventListener("pointerleave", () => (last = null));
  }

  // ════════ GLYPHS ════════
  const gSvg = $("#gSvg"), gMaster = $("#gMaster"), gSkel = $("#gSkel"), glyphsSec = $("#glyphs");
  let master = "Regular";
  for (const m of MASTERS) {
    const b = document.createElement("button");
    b.textContent = WNAME[m.wght] || m.name;
    b.style.fontWeight = m.wght;
    b.setAttribute("aria-pressed", m.name === master);
    b.addEventListener("click", () => { master = m.name; gMaster.querySelectorAll("button").forEach((x) => x.setAttribute("aria-pressed", x === b)); renderGlyph(); });
    gMaster.append(b);
  }
  const GROUPS = [
    ["אותיות", [..."אבגדהוזחטיכךלמםנןסעפףצץקרשת"].map((c) => [c, BY_CHAR[c]]).concat([["ד", "dalet-hb.ss01", true]])],
    ["ספרות", [..."0123456789"].map((c) => [c, BY_CHAR[c]])],
    ["סימנים", [..."₪€.,:;?!׳״\"'()-–־/&@%*+#"].map((c) => [c, BY_CHAR[c]])],
  ];
  let cur = { char: "א", name: BY_CHAR["א"] };
  const gGroups = $("#gGroups");
  for (const [label, items] of GROUPS) {
    const ok = items.filter((i) => i[1] && REG.glyphs[i[1]]);
    if (!ok.length) continue;
    const p = document.createElement("p"); p.className = "glbl"; p.textContent = label; gGroups.append(p);
    const grid = document.createElement("div"); grid.className = "grid"; gGroups.append(grid);
    for (const [c, name, alt] of ok) {
      const b = document.createElement("button");
      b.textContent = c;
      if (alt) { b.classList.add("ss01"); b.title = "ד׳ חלופית"; }
      b.setAttribute("aria-pressed", name === cur.name);
      b.setAttribute("aria-label", (HE[c] || c) + (alt ? " חלופית" : ""));
      b.addEventListener("click", () => { cur = { char: c, name, alt }; gGroups.querySelectorAll("button").forEach((x) => x.setAttribute("aria-pressed", x === b)); renderGlyph(); });
      grid.append(b);
    }
  }

  let gModel = null, gSk = null;
  function renderGlyph() {
    const g = MASTERS.find((x) => x.name === master).glyphs[cur.name];
    const top = 790, bottom = -170;
    const W = Math.max(g.w, 900), dx = (W - g.w) / 2;
    gSvg.setAttribute("viewBox", `${-40} ${-top} ${W + 80} ${top - bottom}`);
    gModel = model(g, dx);
    const unitPx = Math.max((W + 80) / (gSvg.clientWidth || 600), (top - bottom) / (gSvg.clientHeight || 600));
    gSk = drawSkeleton(gSvg, gModel, { x0: -40, x1: W + 40, unitPx, nodeSize: 7 });
    $("#gName").textContent = (HE[cur.char] || cur.char) + (cur.alt ? " חלופית" : "");
    $("#gWidth").textContent = Math.round(g.w);
    $("#gNodes").textContent = gSk.dots.filter((d) => !d.classList.contains("in")).length;
    bindDrag();
  }
  const flip = (btn, cls, invert) => btn.addEventListener("click", () => {
    const on = btn.getAttribute("aria-pressed") !== "true";
    btn.setAttribute("aria-pressed", on);
    glyphsSec.classList.toggle(cls, invert ? !on : on);
    if (btn === gSkel) $("#gHint").hidden = !on;
  });
  flip(gSkel, "solid", true);
  addEventListener("resize", renderGlyph);

  // drag a node; let go → it springs back
  let springing = false;
  function bindDrag() {
    for (const d of gSk.dots) {
      d.addEventListener("pointerdown", (e) => {
        e.preventDefault();
        d.setPointerCapture(e.pointerId);
        const ctm = gSvg.getScreenCTM().inverse();
        const toSvg = (ev) => { const pt = new DOMPoint(ev.clientX, ev.clientY).matrixTransform(ctm); return [pt.x, -pt.y]; };
        const p = d._p, [sx, sy] = toSvg(e);
        const group = [p, ...p.kids].map((q) => ({ q, bx: q.x, by: q.y }));
        p.held = true;
        const move = (ev) => { const [x, y] = toSvg(ev); for (const o of group) { o.q.x = o.bx + x - sx; o.q.y = o.by + y - sy; } gSk.update(); };
        const up = () => { p.held = false; d.removeEventListener("pointermove", move); d.removeEventListener("pointerup", up); d.removeEventListener("pointercancel", up); spring(); };
        d.addEventListener("pointermove", move); d.addEventListener("pointerup", up); d.addEventListener("pointercancel", up);
      });
    }
  }
  function spring() {
    if (springing) return; springing = true;
    const step = () => {
      let moving = false;
      for (const p of gModel.pts) {
        if (p.held || gModel.pts.some((q) => q.held && q.kids.includes(p))) continue;
        if (reduced) { p.x = p.ox; p.y = p.oy; continue; }
        p.vx = (p.vx + (p.ox - p.x) * .14) * .74; p.vy = (p.vy + (p.oy - p.y) * .14) * .74;
        p.x += p.vx; p.y += p.vy;
        if (Math.abs(p.x - p.ox) > .3 || Math.abs(p.y - p.oy) > .3 || Math.abs(p.vx) > .3) moving = true; else { p.x = p.ox; p.y = p.oy; p.vx = p.vy = 0; }
      }
      gSk.update();
      if (moving || gModel.pts.some((p) => p.held)) requestAnimationFrame(step); else springing = false;
    };
    requestAnimationFrame(step);
  }
  renderGlyph();

  // ════════ TESTER: title / short / long ════════
  const ROWS = [
    { k: "title", name: "כותרת", w: 700, s: 120, ms: 60, l: 100, t: -10, max: 260, html: "<p>זלדה מנגנת</p>" },
    { k: "short", name: "פסקה קצרה", w: 400, s: 44, ms: 30, l: 118, t: 0, max: 120, html: "<p>אות טובה נכונה גם כשהיא לבד, ומילה טובה נבנית מהרווחים שבין האותיות.</p>" },
    { k: "long", name: "פסקה ארוכה", w: 300, s: 15, ms: 15, l: 155, t: 0, max: 48, cols: true, html: [
      "זלדה נולדה מתוך מחברת סקיצות: קווים ישרים שנפגשים בפינות רכות, ומשקל שזז בין דק כמו חוט לכבד כמו חותמת. היא נבנתה כדי לעבוד גם בכותרת ענקית על קיר וגם בפסקה קטנה בעמוד של ספר. כל אות נבדקה מול השכנות שלה, כי אות טובה נכונה גם כשהיא לבד, אבל מילה טובה נבנית מהרווחים שביניהן.",
      "בפונט ארבעה משקלי מאסטר, וכל מה שביניהם זמין על ציר אחד רציף. אפשר לבחור בדיוק את המשקל שהעיצוב צריך: 412, 538 או כל מספר אחר בין 200 ל־700. יש בו ספרות, סימני פיסוק, סימן שקל וחלופה לדלת, ועוד יבואו.",
    ].map((p) => `<p>${p}</p>`).join("") },
  ];
  const tRows = $("#tRows"), tester = $("#tester");
  const pop = $("#tPop"), popW = $("#tPopW");
  let mark = null;
  const rng = (label, min, max, val, fmt = (v) => v) => {
    const l = document.createElement("label"); l.className = "rng";
    l.innerHTML = `<span class="t"><span>${label}</span><output></output></span><input class="slider" type="range" min="${min}" max="${max}" step="1" value="${val}">`;
    const i = l.querySelector("input"), o = l.querySelector("output");
    const show = () => (o.textContent = fmt(+i.value));
    i.addEventListener("input", show); show();
    return { l, i, show };
  };
  for (const R of ROWS) {
    const row = document.createElement("div"); row.className = "row";
    const lab = document.createElement("div"); lab.className = "lab";
    lab.innerHTML = `<b>${R.name}</b>`;
    const text = document.createElement("div");
    text.className = "text" + (R.cols ? " cols" : "");
    text.contentEditable = "true"; text.spellcheck = false;
    text.setAttribute("aria-label", R.name + ", אפשר לערוך");
    R.wR = rng("משקל", 200, 700, R.w); R.sR = rng("גודל", 12, R.max, R.s); R.lR = rng("שורה", 80, 200, R.l);
    lab.append(R.wR.l, R.sR.l, R.lR.l);
    row.append(lab, text); tRows.append(row);
    R.text = text; R.row = row;
    R.apply = () => {
      text.style.fontWeight = R.wR.i.value; text.style.fontSize = R.sR.i.value + "px";
      text.style.lineHeight = R.lR.i.value / 100; text.style.letterSpacing = R.t / 1000 + "em";
      placePop();
    };
    [R.wR, R.sR, R.lR].forEach((x) => x.i.addEventListener("input", R.apply));
    R.reset = () => {
      text.innerHTML = R.html;
      R.wR.i.value = R.w; R.sR.i.value = small() ? R.ms : R.s; R.lR.i.value = R.l;
      [R.wR, R.sR, R.lR].forEach((x) => x.show()); R.apply();
    };
    row.addEventListener("focusin", () => ROWS.forEach((x) => x.row.classList.toggle("active", x === R)));
    R.reset();
  }
  ROWS[0].row.classList.add("active");
  $("#tSs01").addEventListener("click", (e) => { const on = e.currentTarget.getAttribute("aria-pressed") !== "true"; e.currentTarget.setAttribute("aria-pressed", on); tester.classList.toggle("ss01", on); });
  $("#tReset").addEventListener("click", () => { closeSel(); ROWS.forEach((R) => R.reset()); $("#tSs01").setAttribute("aria-pressed", false); tester.classList.remove("ss01"); });

  // selection → red mark with pins + a popover that changes only that text's weight
  function closeSel() {
    if (!mark) return;
    mark.classList.remove("sel");
    if (!mark.style.fontWeight) mark.replaceWith(...mark.childNodes);
    mark = null; pop.hidden = true;
  }
  function placePop() {
    if (!mark) return;
    const r = mark.getClientRects()[0] || mark.getBoundingClientRect(), base = tester.getBoundingClientRect();
    const w = pop.offsetWidth || 240;
    const left = Math.max(8, Math.min(r.left + r.width / 2 - w / 2 - base.left, base.width - w - 8));
    pop.style.left = left + "px";
    pop.style.top = r.top - base.top - pop.offsetHeight - 18 + "px";
  }
  function onSelect() {
    const s = getSelection();
    if (!s.rangeCount || s.isCollapsed) return;
    const rg = s.getRangeAt(0);
    const host = (rg.commonAncestorContainer.nodeType === 1 ? rg.commonAncestorContainer : rg.commonAncestorContainer.parentElement).closest(".text");
    if (!host) return;
    const block = (n) => (n.nodeType === 1 ? n : n.parentElement).closest("p");
    if (block(rg.startContainer) !== block(rg.endContainer) || !rg.toString().trim()) return;
    closeSel();
    const anc = rg.commonAncestorContainer.nodeType === 1 ? rg.commonAncestorContainer : rg.commonAncestorContainer.parentElement;
    const inside = anc.closest(".w");
    if (inside && inside.textContent === rg.toString()) mark = inside;
    else {
      mark = document.createElement("span"); mark.className = "w";
      mark.append(rg.extractContents());
      mark.querySelectorAll(".w").forEach((x) => x.replaceWith(...x.childNodes));
      rg.insertNode(mark);
    }
    mark.classList.add("sel");
    s.removeAllRanges();
    const w = parseInt(mark.style.fontWeight) || parseInt(host.style.fontWeight) || 400;
    popW.value = w; $("#tPopOut").textContent = w;
    pop.hidden = false; placePop();
  }
  tRows.addEventListener("mouseup", () => setTimeout(onSelect));
  tRows.addEventListener("keyup", (e) => e.shiftKey && onSelect());
  tRows.addEventListener("touchend", () => setTimeout(onSelect, 350));
  popW.addEventListener("input", () => { if (!mark) return; mark.style.fontWeight = popW.value; $("#tPopOut").textContent = popW.value; placePop(); });
  document.addEventListener("pointerdown", (e) => { if (mark && !pop.contains(e.target) && !mark.contains(e.target)) closeSel(); });
  tRows.addEventListener("input", () => { if (mark && !tRows.contains(mark)) { mark = null; pop.hidden = true; } });
  addEventListener("resize", placePop);
})();
