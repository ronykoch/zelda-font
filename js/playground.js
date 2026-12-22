// Playground: Zelda designs float in a dark room. One is in focus (centre, sharp, editable);
// the rest stay at their resting spots, blurred. Click one, a dot, or use the arrows to switch.
// Two knobs act on the design in focus: ratio (headline size against the rest) and headline weight.
(function () {
  const $ = (s) => document.querySelector(s);
  const stage = $("#stage"), steps = $("#pgSteps"), kIn = $("#pgK"), wIn = $("#pgW");
  const pieces = [...stage.querySelectorAll(".piece")];
  const originals = pieces.map((p) => p.innerHTML);
  let cur = 0;

  pieces.forEach((p, i) => {
    p.dataset.k = 100; p.style.setProperty("--w", p.dataset.w);
    const d = document.createElement("button");
    d.setAttribute("role", "tab"); d.setAttribute("aria-label", p.dataset.name);
    d.addEventListener("click", () => show(i));
    steps.append(d);
    p.addEventListener("click", () => { if (i !== cur) show(i); });
  });

  function layout() {
    const W = stage.clientWidth, H = stage.clientHeight, narrow = W < 700;
    pieces.forEach((p, i) => {
      const w = p.offsetWidth, h = p.offsetHeight;
      let cx, cy, s;
      if (i === cur) { cx = W / 2; cy = H / 2; s = Math.min((H * .88) / h, (W * (narrow ? .9 : .62)) / w); }
      else {
        const [x, y, hh] = p.dataset.rest.split(",").map(Number);
        cx = (W * x) / 100; cy = (H * y) / 100; s = (H * hh) / 100 / h;
      }
      p.style.transform = `translate(${(cx - (w * s) / 2).toFixed(1)}px, ${(cy - (h * s) / 2).toFixed(1)}px) scale(${s.toFixed(4)})`;
      p.classList.toggle("cur", i === cur);
    });
  }
  function show(i) {
    if (document.activeElement && document.activeElement.isContentEditable) document.activeElement.blur();
    cur = ((i % pieces.length) + pieces.length) % pieces.length;
    [...steps.children].forEach((d, j) => d.setAttribute("aria-selected", j === cur));
    const p = pieces[cur];
    kIn.value = p.dataset.k; wIn.value = p.style.getPropertyValue("--w");
    layout();
  }

  kIn.addEventListener("input", () => { const p = pieces[cur]; p.dataset.k = kIn.value; p.style.setProperty("--k", kIn.value / 100); });
  wIn.addEventListener("input", () => pieces[cur].style.setProperty("--w", wIn.value));
  $("#pgReset").addEventListener("click", () => {
    const p = pieces[cur];
    p.innerHTML = originals[cur]; p.dataset.k = 100;
    p.style.setProperty("--k", 1); p.style.setProperty("--w", p.dataset.w);
    show(cur);
  });

  addEventListener("resize", layout);
  addEventListener("keydown", (e) => {
    if (document.activeElement && document.activeElement.isContentEditable) {
      if (e.key === "Escape") document.activeElement.blur();
      return;
    }
    if (e.key === "ArrowLeft") show(cur + 1);
    if (e.key === "ArrowRight") show(cur - 1);
  });
  // paste as plain text so each design keeps its own type
  stage.addEventListener("paste", (e) => { e.preventDefault(); document.execCommand("insertText", false, e.clipboardData.getData("text/plain")); });

  show(0);
  document.fonts.ready.then(() => { layout(); requestAnimationFrame(() => stage.classList.add("ready")); });
})();
