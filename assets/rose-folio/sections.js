(() => {
  const root = document.documentElement;
  const byId = (id) => document.getElementById(id);
  const all = (selector, within = document) => Array.from(within.querySelectorAll(selector));
  const clean = (value) => value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/\s+/g, " ").trim();
  const terms = (value) => clean(value).split(" ").filter(Boolean);
  const matches = (text, words) => words.every((word) => text.includes(word));
  const pagePath = location.pathname;
  const sections = all(".main-nav a[data-section]");
  const searchDialog = byId("site-search");
  const figureDialog = byId("figure-dialog");

  const themeButton = document.querySelector(".theme-toggle");
  const systemTheme = window.matchMedia("(prefers-color-scheme: dark)");
  let preference = "system";
  try { preference = localStorage.getItem("theme") || "system"; } catch {}
  function applyTheme() {
    const dark = preference === "dark" || (preference === "system" && systemTheme.matches);
    root.toggleAttribute("data-night", dark);
    themeButton.setAttribute("aria-pressed", String(dark));
    themeButton.setAttribute("aria-label", dark ? "Switch to light theme" : "Switch to dark theme");
  }
  applyTheme();
  systemTheme.addEventListener("change", applyTheme);
  themeButton.addEventListener("click", () => {
    preference = root.hasAttribute("data-night") ? "light" : "dark";
    try { localStorage.setItem("theme", preference); } catch {}
    applyTheme();
  });
  document.querySelector(".nav-actions").hidden = false;

  function paperRecord(row, path) {
    const title = row.querySelector("h3").textContent.trim();
    const venue = row.querySelector(".venue")?.textContent.trim() || "";
    const detail = [venue, row.dataset.year].filter(Boolean).join(" · ");
    const href = path + "#" + encodeURIComponent(row.id);
    const text = clean([title, detail, row.dataset.key, row.querySelector(".authors").textContent,
      row.querySelector(".reference").textContent].join(" "));
    return {title, detail, href, text};
  }

  const filter = byId("pub-filter");
  let clearPapers;
  if (filter) {
    const rows = all(".paper-row").map((row) => ({row, item: row.closest("li"), text: paperRecord(row, pagePath).text}));
    const yearLists = all(".year-groups > ol.bibliography");
    const clear = byId("filter-clear");
    function filterPapers() {
      const words = terms(filter.value);
      let visible = 0;
      rows.forEach(({item, text}) => {
        item.hidden = !matches(text, words);
        if (!item.hidden) visible++;
      });
      yearLists.forEach((list) => {
        list.hidden = !list.querySelector("li:not([hidden])");
        const label = list.previousElementSibling;
        if (label?.matches("h2.bibliography")) label.hidden = list.hidden;
      });
      byId("pub-count").textContent = visible + (visible === 1 ? " publication" : " publications");
      byId("pub-empty").hidden = visible !== 0;
      clear.hidden = !filter.value;
    }
    clearPapers = () => { filter.value = ""; filterPapers(); };
    [clear, byId("reset-articles")].forEach((button) => {
      button.addEventListener("click", () => { clearPapers(); filter.focus(); });
    });
    filter.addEventListener("input", filterPapers);
    filterPapers();
    document.querySelector(".pub-toolbar").hidden = false;

    all(".author-switch").forEach((button) => {
      const tail = byId(button.getAttribute("aria-controls"));
      const shortLabel = button.textContent.trim();
      function expand(open) {
        tail.hidden = !open;
        button.setAttribute("aria-expanded", String(open));
        button.textContent = open ? "Show fewer" : shortLabel;
      }
      expand(false);
      button.hidden = false;
      button.addEventListener("click", () => expand(tail.hidden));
    });
  }

  if (figureDialog && typeof figureDialog.showModal === "function") {
    all(".figure").forEach((link) => link.addEventListener("click", (event) => {
      if (event.button !== 0 || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
      event.preventDefault();
      const large = byId("large-figure");
      large.src = link.href;
      large.alt = link.querySelector("img").alt;
      byId("figure-title").textContent = link.closest(".paper-row").querySelector("h3").textContent;
      byId("original-figure").href = link.href;
      figureDialog.showModal();
    }));
  }

  const printButton = byId("print-cv");
  if (printButton) {
    printButton.hidden = false;
    printButton.addEventListener("click", () => window.print());
  }

  function followFragment() {
    let name;
    try { name = decodeURIComponent(location.hash.slice(1)); } catch { return; }
    const cvLinks = all(".cv-index a");
    let target = byId(name);
    // Older CV links use the section title as the fragment.
    if (!target && name && cvLinks.length) {
      target = all("[data-section-title]").find((node) => node.dataset.sectionTitle === name);
      if (target) target.scrollIntoView();
    }
    if (target && target.closest("li[hidden]") && clearPapers) {
      clearPapers();
      target.scrollIntoView();
    }
    cvLinks.forEach((link) => {
      if (link.hash === "#" + (target?.id || "cv-general")) link.setAttribute("aria-current", "location");
      else link.removeAttribute("aria-current");
    });
  }
  window.addEventListener("hashchange", followFragment);
  followFragment();

  const launch = document.querySelector(".search-launch");
  if (typeof searchDialog.showModal !== "function") { launch.hidden = true; return; }
  const input = byId("global-query");
  const results = byId("search-results");
  const pages = sections.map((link) => ({title: link.dataset.section, detail: "", href: link.href, text: clean(link.dataset.section + " " + link.textContent)}));
  pages.push({title: "About", detail: "", href: document.querySelector(".monogram").href, text: "about homepage yihan zhu"});
  const indexed = new Map();
  const pending = new Map();

  function indexPage(content, path) {
    const records = all(".paper-row", content).map((row) => paperRecord(row, path));
    all(".cv-index a", content).forEach((link) => {
      const title = link.textContent.trim(), href = link.getAttribute("href");
      const section = content.querySelector(href);
      records.push({title, detail: "Curriculum vitae", href: path + href, text: clean(title + " CV curriculum vitae " + (section?.textContent || ""))});
    });
    all(".cat-card", content).forEach((card) => {
      const title = card.querySelector(".cat-name").textContent.trim();
      const detail = card.querySelector(".cat-breed").textContent.trim();
      records.push({title, detail, href: path + "#" + card.id, text: clean([title, detail, "cats photo album"].join(" "))});
    });
    indexed.set(path, records);
  }

  indexPage(document, pagePath);
  function showResults() {
    const words = terms(input.value);
    const hits = words.length ? pages.concat(...indexed.values()).filter((hit) => matches(hit.text, words)) : pages;
    results.replaceChildren();
    for (const hit of hits) {
      const link = document.createElement("a");
      link.href = hit.href;
      link.textContent = hit.title;
      if (hit.detail) {
        const meta = document.createElement("small");
        meta.textContent = hit.detail;
        link.append(meta);
      }
      link.addEventListener("click", () => {
        searchDialog.close();
        if (link.pathname === pagePath && link.hash === location.hash) followFragment();
      });
      results.append(link);
    }
    if (!hits.length) {
      const note = document.createElement("p");
      note.textContent = pending.size ? "Searching…" : "No matches.";
      results.append(note);
    }
  }

  function loadIndex(path) {
    if (indexed.has(path) || pending.has(path)) return;
    const task = fetch(path).then(async (response) => {
      if (!response.ok) return;
      const template = document.createElement("template");
      template.innerHTML = await response.text();
      indexPage(template.content, path);
    }).catch(() => {}).finally(() => {
      pending.delete(path);
      if (searchDialog.open) showResults();
    });
    pending.set(path, task);
  }

  function openSearch() {
    if (figureDialog?.open) figureDialog.close();
    if (!searchDialog.open) searchDialog.showModal();
    input.value = "";
    for (const link of sections) loadIndex(link.pathname);
    showResults();
    input.focus();
  }

  launch.addEventListener("click", openSearch);
  input.addEventListener("input", showResults);
  document.addEventListener("keydown", (event) => {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
      event.preventDefault();
      if (searchDialog.open) searchDialog.close();
      else openSearch();
    } else if (searchDialog.open && event.key === "ArrowDown" && event.target === input) {
      const first = results.querySelector("a");
      if (first) { event.preventDefault(); first.focus(); }
    }
  });
  [searchDialog, figureDialog].filter(Boolean).forEach((dialog) => {
    dialog.addEventListener("click", (event) => {
      if (event.target !== dialog) return;
      const box = dialog.getBoundingClientRect();
      if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) dialog.close();
    });
  });
})();
