(() => {
  const site = document.querySelector('.site');
  const mode = site.querySelector('[data-mode]');
  const systemTheme = window.matchMedia('(prefers-color-scheme: dark)');
  let preference = 'system';
  try { preference = localStorage.getItem('theme') || 'system'; } catch {}
  function applyMode() {
    const night = preference === 'dark' || (preference === 'system' && systemTheme.matches);
    site.toggleAttribute('data-night', night);
    mode.setAttribute('aria-pressed', String(night));
    mode.querySelector('span').textContent = night ? '☾' : '☼';
  }
  applyMode();
  systemTheme.addEventListener('change', applyMode);
  mode.addEventListener('click', () => {
    preference = site.hasAttribute('data-night') ? 'light' : 'dark';
    try { localStorage.setItem('theme', preference); } catch {}
    applyMode();
  });
  site.querySelectorAll('.more-authors').forEach(button => button.addEventListener('click', () => {
    const expand = button.getAttribute('aria-expanded') !== 'true';
    button.textContent = expand ? button.dataset.full : button.dataset.short;
    button.setAttribute('aria-expanded', String(expand));
  }));

  const searchDialog = site.querySelector('.search-dialog');
  const imageDialog = site.querySelector('.image-dialog');
  [searchDialog, imageDialog].forEach(dialog => {
    dialog.querySelector('.close').addEventListener('click', () => dialog.close());
    dialog.addEventListener('click', event => {
      if (event.target !== dialog) return;
      const bounds = dialog.getBoundingClientRect();
      if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) dialog.close();
    });
  });
  site.querySelectorAll('.paper-figure').forEach(button => button.addEventListener('click', () => {
    const current = button.querySelector('img');
    const large = imageDialog.querySelector('img');
    large.src = current.src;
    large.alt = current.alt;
    imageDialog.querySelector('p').textContent = current.alt;
    imageDialog.showModal();
  }));

  const searchBox = searchDialog.querySelector('input');
  const results = searchDialog.querySelector('.search-results');
  const records = [];
  const add = (name, text, href) => records.push({name, text: (name+' '+text).toLocaleLowerCase(), href});
  site.querySelectorAll('nav > a').forEach(a => add(a.textContent, a.textContent === '🐈' ? 'cats' : '', a.getAttribute('href')));
  site.querySelectorAll('main h2').forEach(h => add(h.textContent, '', '#'+h.parentElement.id));
  const blog = site.querySelector('.blog-link');
  const blogTerms = 'research blog ' + blog.querySelector('.blog-summary').textContent;
  add(blog.querySelector('.blog-title').textContent, blogTerms, blog.getAttribute('href'));
  site.querySelectorAll('.cat-endpiece figcaption a').forEach(link => add(link.textContent, 'cats photo album', link.getAttribute('href')));
  site.querySelectorAll('.paper').forEach(p => add(p.querySelector('h3').textContent, p.innerText, '#'+p.id));
  site.querySelectorAll('.news-row').forEach(row => add(row.querySelector('div').textContent.trim(), row.querySelector('time').textContent, '#'+row.id));
  function renderSearch() {
    const query = searchBox.value.toLocaleLowerCase().trim();
    const list = records.filter(entry => !query || entry.text.includes(query));
    results.replaceChildren();
    if (!list.length) {
      const empty = document.createElement('p'); empty.textContent = 'No matches'; results.append(empty);
    }
    list.forEach(entry => {
      const a = document.createElement('a');
      a.textContent = entry.name; a.href = entry.href;
      if (entry.href.startsWith('#')) {
        a.addEventListener('click', event => {
          event.preventDefault();
          searchDialog.close();
          const target = document.getElementById(entry.href.slice(1));
          if (target) {
            target.scrollIntoView({block:'center'});
            target.classList.add('focus-hit');
            setTimeout(() => target.classList.remove('focus-hit'), 1300);
          }
        });
      } else { a.target = '_blank'; a.rel = 'noopener noreferrer'; }
      results.append(a);
    });
    results.scrollTop = 0;
  }
  const launchSearch = () => {
    if (imageDialog.open) imageDialog.close();
    if (!searchDialog.open) searchDialog.showModal();
    searchBox.value = ''; renderSearch(); searchBox.focus();
  };
  site.querySelector('[data-open-search]').addEventListener('click', launchSearch);
  searchBox.addEventListener('input', renderSearch);
  document.addEventListener('keydown', event => {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {event.preventDefault(); launchSearch();}
  });
})();
