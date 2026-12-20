// Playground: posters one at a time (arrows), colour swatches, every text editable in place.
// Selecting text marks it in the poster's own colours; weight buttons in the dock change only that text.
(function () {
  const $ = (s) => document.querySelector(s);
  const posters = [...document.querySelectorAll(".poster")];
  const originals = posters.map((p) => p.innerHTML);
  const PALS = [
    ["#f6f6f2", "#1f36b8"],   // blue on white
    ["#fbf9f4", "#ff4a1c"],   // red on cream
    ["#f2bc1b", "#151412"],   // ink on yellow
    ["#151412", "#f4f1ea"],   // cream on ink
    ["#f3d6cc", "#7a1f12"],   // brick on pink
  ];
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
  function setPal(i) {
    const p = posters[cur];
    p.dataset.pal = i;
    p.style.setProperty("--bg", PALS[i][0]); p.style.setProperty("--fg", PALS[i][1]);
    [...sw.children].forEach((b, j) => b.setAttribute("aria-pressed", j === i));
  }

  // ── switching posters ──
  function show(i) {
    closeSel();
    cur = (i + posters.length) % posters.length;
    posters.forEach((p, j) => (p.hidden = j !== cur));
    $("#pgCount").textContent = `${cur + 1} / ${posters.length}`;
    setPal(+posters[cur].dataset.pal);
    $("#pgSs01").setAttribute("aria-pressed", posters[cur].classList.contains("ss01"));
  }
  // RTL: the left arrow moves forward
  $("#pgNext").addEventListener("click", () => show(cur + 1));
  $("#pgPrev").addEventListener("click", () => show(cur - 1));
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
  const box = $("#posters");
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
    p.dataset.pal = [0, 1, 2][cur] ?? 0;
    show(cur);
  });

  show(0);
})();
