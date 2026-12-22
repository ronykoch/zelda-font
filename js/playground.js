// Playground: posters one at a time (arrows), colour swatches, every text editable in place.
// Selecting text marks it in the poster's own colours; weight buttons in the dock change only that text.
(function () {
  const $ = (s) => document.querySelector(s);
  const posters = [...document.querySelectorAll(".poster")];
  const originals = posters.map((p) => p.innerHTML);
  const PALS = [
    ["#f6f6f2", "#1f36b8"],   // blue on white
    ["#fa7777", "#151412"],   // ink on pink (site colour)
    ["#f2bc1b", "#151412"],   // ink on yellow
    ["#151412", "#f4f1ea"],   // cream on ink
    ["#f3d6cc", "#7a1f12"],   // brick on pink
    ["#ecea9c", "#111111"],   // ink on pale yellow
  ];
  posters.forEach((p) => (p.dataset.pal0 = p.dataset.pal));
  const weights = $("#pgWeights"), hint = $("#pgHint"), sw = $("#pgSw");
  let cur = 0, mark = null;

  // ── colours ──
  PALS.forEach(([b, f], i) => {
    const btn = document.createElement("button");
    btn.style.setProperty("--b", b); btn.style.setProperty("--f", f);
    btn.setAttribute("aria-label", "צבע " + (i + 1));
    btn.addEventListener("click", () => setPal(i));
    sw.append(btn);
  });
  const paint = (p, i) => { p.style.setProperty("--bg", PALS[i][0]); p.style.setProperty("--fg", PALS[i][1]); };
  function setPal(i) {
    const p = posters[cur];
    p.dataset.pal = i;
    p.style.setProperty("--bg", PALS[i][0]); p.style.setProperty("--fg", PALS[i][1]);
    [...sw.children].forEach((b, j) => b.setAttribute("aria-pressed", j === i));
  }

  // ── carousel: centre poster in focus, neighbours smaller at the sides, stepper dots ──
  const box = $("#posters"), steps = $("#pgSteps");
  posters.forEach((p, i) => {
    const d = document.createElement("button");
    d.setAttribute("role", "tab"); d.setAttribute("aria-label", p.getAttribute("aria-label"));
    d.addEventListener("click", () => show(i));
    steps.append(d);
    p.addEventListener("click", () => { if (i !== cur) show(i); });
  });
  function layout() {
    const H = Math.max(240, box.clientHeight - 8);
    box.style.setProperty("--H", H + "px");
    const gap = Math.max(20, H * .05), S = .78;
    const n = posters.length;
    const off = (i) => { let d = (i - cur) % n; if (d > n / 2) d -= n; if (d < -n / 2) d += n; return d; };   // loops: neighbours on both sides
    const at = (i) => posters[((i % n) + n) % n];
    posters.forEach((p, i) => {
      const d = off(i), k = Math.abs(d), sc = d ? S : 1;
      let x = 0;   // distance from the centre to this poster's centre
      for (let j = 1; j <= k; j++) {
        const a = at(cur + Math.sign(d) * (j - 1)), b = at(cur + Math.sign(d) * j);
        x += a.offsetWidth * (j === 1 ? 1 : S) / 2 + b.offsetWidth * S / 2 + gap;
      }
      // RTL: the next poster waits on the left
      p.style.transform = `translate(calc(-50% + ${(-Math.sign(d) * x).toFixed(1)}px), -50%) scale(${sc})`;
      p.style.opacity = k === 0 ? 1 : k === 1 ? .5 : 0;
      p.classList.toggle("cur", k === 0);
      p.classList.toggle("far", k > 1);
    });
  }
  function show(i) {
    closeSel();
    cur = ((i % posters.length) + posters.length) % posters.length;
    [...steps.children].forEach((d, j) => d.setAttribute("aria-selected", j === cur));
    setPal(+posters[cur].dataset.pal);
    $("#pgSs01").setAttribute("aria-pressed", posters[cur].classList.contains("ss01"));
    layout();
  }
  addEventListener("resize", layout);
  addEventListener("keydown", (e) => {
    if (document.activeElement && document.activeElement.isContentEditable) return;
    if (e.key === "ArrowLeft") show(cur + 1);
    if (e.key === "ArrowRight") show(cur - 1);
  });

  // ── selection → weight ──
  function closeSel() {
    if (!mark) return;
    mark.classList.remove("sel");
    if (!mark.style.fontWeight) mark.replaceWith(...mark.childNodes);
    mark = null;
    weights.hidden = true; hint.hidden = false;
  }
  function syncWeights() {
    const w = parseInt(getComputedStyle(mark).fontWeight);
    [...weights.children].forEach((b) => b.setAttribute("aria-pressed", +b.dataset.w === w));
  }
  function onSelect() {
    const s = getSelection();
    if (!s.rangeCount || s.isCollapsed) return;
    const rg = s.getRangeAt(0);
    const el = (n) => (n.nodeType === 1 ? n : n.parentElement);
    const host = el(rg.commonAncestorContainer).closest("[contenteditable]");
    if (!host || !posters[cur].contains(host) || !rg.toString().trim()) return;
    closeSel();
    const inside = el(rg.commonAncestorContainer).closest(".w");
    if (inside && inside.textContent === rg.toString()) mark = inside;
    else {
      mark = document.createElement("span"); mark.className = "w";
      mark.append(rg.extractContents());
      mark.querySelectorAll(".w").forEach((x) => x.replaceWith(...x.childNodes));
      rg.insertNode(mark);
    }
    mark.classList.add("sel");
    s.removeAllRanges();
    weights.hidden = false; hint.hidden = true;
    syncWeights();
  }
  box.addEventListener("mouseup", () => setTimeout(onSelect));
  box.addEventListener("keyup", (e) => e.shiftKey && onSelect());
  box.addEventListener("touchend", () => setTimeout(onSelect, 350));
  weights.addEventListener("click", (e) => {
    const b = e.target.closest("button"); if (!b || !mark) return;
    mark.style.fontWeight = b.dataset.w; syncWeights();
  });
  document.addEventListener("pointerdown", (e) => {
    if (mark && !weights.contains(e.target) && !mark.contains(e.target)) closeSel();
  });
  box.addEventListener("input", () => { if (mark && !box.contains(mark)) { mark = null; weights.hidden = true; hint.hidden = false; } });
  // paste as plain text so the poster keeps its own type
  box.addEventListener("paste", (e) => { e.preventDefault(); document.execCommand("insertText", false, e.clipboardData.getData("text/plain")); });

  $("#pgSs01").addEventListener("click", (e) => {
    const on = e.currentTarget.getAttribute("aria-pressed") !== "true";
    e.currentTarget.setAttribute("aria-pressed", on); posters[cur].classList.toggle("ss01", on);
  });
  $("#pgReset").addEventListener("click", () => {
    closeSel();
    const p = posters[cur];
    p.innerHTML = originals[cur]; p.classList.remove("ss01");
    p.dataset.pal = p.dataset.pal0;
    show(cur);
  });

  posters.forEach((p) => paint(p, +p.dataset.pal));
  document.fonts.ready.then(() => { layout(); requestAnimationFrame(() => box.classList.add("ready")); });
  show(0);
})();
