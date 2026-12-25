(() => {
  const $ = (selector) => document.querySelector(selector);
  const theme = $(".theme");
  const root = document.documentElement;
  function applyTheme(dark) {
    root.toggleAttribute("data-night", dark);
    theme.setAttribute("aria-pressed", String(dark));
    theme.setAttribute("aria-label", dark ? "Switch to light theme" : "Switch to dark theme");
    $('meta[name="theme-color"]').content = dark ? "#122033" : "#f9fbfe";
  }
  const system = window.matchMedia("(prefers-color-scheme: dark)");
  let preference = "system";
  try {
    preference = localStorage.getItem("theme") || "system";
  } catch {}
  applyTheme(preference === "dark" || (preference === "system" && system.matches));
  system.addEventListener("change", () => {
    if (preference === "system") applyTheme(system.matches);
  });
  theme.hidden = false;
  theme.addEventListener("click", () => {
    const dark = !root.hasAttribute("data-night");
    applyTheme(dark);
    preference = dark ? "dark" : "light";
    try {
      localStorage.setItem("theme", preference);
    } catch {}
  });

  // Some browsers report the raw WebP dimensions even with a portrait orientation tag.
  function orient(photo) {
    photo.classList.toggle("sideways", photo.naturalWidth > photo.naturalHeight);
  }
  document.querySelectorAll("picture.upright img").forEach((photo) => {
    photo.addEventListener("load", () => orient(photo));
    if (photo.complete) orient(photo);
  });

  const viewer = $("#viewer");
  if (!viewer.showModal) return;
  const entries = Array.from(document.querySelectorAll("a.photo"));
  const large = $("#enlarged");
  let current = 0;
  let start = null;
  function orientFullPhoto() {
    if (entries[current].querySelector("picture.upright")) orient(large);
    else large.classList.remove("sideways");
  }
  large.addEventListener("load", orientFullPhoto);
  function display(index) {
    current = (index + entries.length) % entries.length;
    const entry = entries[current];
    large.alt = entry.querySelector("img").alt;
    large.classList.toggle("sideways", Boolean(entry.querySelector("img.sideways")));
    large.src = entry.href;
    if (large.complete) orientFullPhoto();
    $("#caption").textContent = entry.dataset.caption;
    $("#counter").textContent = current + 1 + " / " + entries.length;
  }
  entries.forEach((entry, i) => {
    entry.setAttribute("aria-haspopup", "dialog");
    entry.addEventListener("click", (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey || e.shiftKey) return;
      e.preventDefault();
      display(i);
      viewer.showModal();
    });
  });
  $(".prev").addEventListener("click", () => display(current - 1));
  $(".next").addEventListener("click", () => display(current + 1));
  $(".close").addEventListener("click", () => viewer.close());
  viewer.addEventListener("click", (e) => {
    if (e.target.matches("#viewer,.stage,.light-image")) viewer.close();
  });
  viewer.addEventListener("keydown", (e) => {
    if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
      e.preventDefault();
      display(current + (e.key === "ArrowLeft" ? -1 : 1));
    }
  });
  viewer.addEventListener(
    "touchstart",
    (e) => {
      start = e.touches.length === 1 ? e.touches[0] : null;
    },
    { passive: true }
  );
  viewer.addEventListener("touchcancel", () => {
    start = null;
  });
  viewer.addEventListener(
    "touchend",
    (e) => {
      if (!start || e.touches.length || window.visualViewport?.scale > 1.05) return;
      const end = e.changedTouches[0];
      const dx = end.clientX - start.clientX;
      const dy = end.clientY - start.clientY;
      start = null;
      if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.6) {
        if (e.cancelable) e.preventDefault();
        display(current + (dx > 0 ? -1 : 1));
      }
    },
    { passive: false }
  );
  viewer.addEventListener("close", () => {
    start = null;
  });
})();
