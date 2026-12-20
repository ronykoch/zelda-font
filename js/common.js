// Shared header + footer for every page. <body data-page="home|playground|buy">
(function () {
  const page = document.body.dataset.page;
  const cur = (p) => (p === page ? ' aria-current="page"' : "");

  const header = document.createElement("header");
  header.className = "nav";
  header.innerHTML = `
    <nav class="nav-links" aria-label="ניווט ראשי">
      <a class="brand" href="index.html"${cur("home")}>הפונט</a>
      <a href="playground.html"${cur("playground")}>פלייגראונד</a>
    </nav>
    <a class="pill" href="buy.html"${cur("buy")}>לרכישה</a>`;
  document.body.prepend(header);

  const footer = document.createElement("footer");
  footer.className = "footer";
  footer.innerHTML = `
    <div><span class="brand">זלדה</span>&nbsp;&nbsp;פונט עברי וריאבלי · 4 משקלים</div>
    <div class="footer-left">
      <span>עוצב על ידי</span>
      <a class="ig" href="https://www.instagram.com/ronykoch/" target="_blank" rel="noopener">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.3" cy="6.7" r=".6" fill="currentColor"/></svg>
        <span>@ronykoch</span>
      </a>
    </div>`;
  document.body.append(footer);

  const onScroll = () => header.classList.toggle("scrolled", window.scrollY > 4);
  addEventListener("scroll", onScroll, { passive: true });
  onScroll();
})();

// Font weights (masters of Zelda-VF)
window.ZELDA_WEIGHTS = [
  { name: "ExtraLight", he: "דק מאוד", wght: 200 },
  { name: "Light", he: "דק", wght: 300 },
  { name: "Regular", he: "רגיל", wght: 400 },
  { name: "Bold", he: "בולד", wght: 700 },
];

// Hebrew names for the weight value, e.g. 320 → "דק"
window.weightLabel = function (w) {
  let best = ZELDA_WEIGHTS[0];
  for (const m of ZELDA_WEIGHTS) if (Math.abs(m.wght - w) < Math.abs(best.wght - w)) best = m;
  return best.he;
};

// Range input + live output helper
window.bindRange = function (input, output, fmt, onInput) {
  const update = () => {
    if (output) output.textContent = fmt ? fmt(+input.value) : input.value;
    onInput && onInput(+input.value);
  };
  input.addEventListener("input", update);
  update();
  return update;
};
