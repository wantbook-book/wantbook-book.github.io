(() => {
  'use strict';
  const root = document.documentElement;
  const description = document.querySelector('meta[name="description"]');
  const englishDescription = description.content;
  const languageButtons = [...document.querySelectorAll('[data-set-language]')];
  const filterButtons = [...document.querySelectorAll('[data-filter]')];
  const publications = [...document.querySelectorAll('.publication')];
  const groups = [...document.querySelectorAll('.publication-group')];
  const count = document.querySelector('.publication-count');
  const yearButtons = document.querySelectorAll('.year-toggle');
  const emptyMessage = document.querySelector('.publication-empty');
  const currentYear = String(new Date().getFullYear());
  const yearOf = group => group.querySelector('.publication-year').textContent.trim();
  const hasOtherYears = groups.some(group => yearOf(group) !== currentYear);
  let allYears = false;
  let publicationType = 'all';
  let language = 'en';

  const themeToggle = document.querySelector('.theme-toggle');
  function setTheme(dark) {
    root.dataset.theme = dark ? 'dark' : 'light';
    themeToggle.setAttribute('aria-pressed', String(dark));
    document.querySelector('meta[name="theme-color"]').content = dark ? '#161724' : '#ffffff';
  }
  setTheme(root.dataset.theme === 'dark');
  themeToggle.addEventListener('click', () => {
    setTheme(root.dataset.theme !== 'dark');
    try { localStorage.setItem('wenkai-theme', root.dataset.theme); } catch { /* Storage is optional. */ }
  });

  const menuToggle = document.querySelector('.menu-toggle');
  const nav = document.querySelector('#main-nav');
  const navLinks = [...nav.querySelectorAll('a')];
  const sections = navLinks.map(link => document.querySelector(link.hash));
  const backTop = document.querySelector('.back-top');

  function setMenu(open) {
    nav.classList.toggle('open', open);
    menuToggle.setAttribute('aria-expanded', String(open));
  }
  menuToggle.addEventListener('click', () => {
    const open = !nav.classList.contains('open');
    setMenu(open);
    if (open) navLinks[0].focus({ preventScroll: true });
  });
  document.addEventListener('click', event => {
    if (!menuToggle.contains(event.target)) setMenu(false);
  });
  document.addEventListener('focusin', event => {
    if (!nav.contains(event.target) && !menuToggle.contains(event.target)) setMenu(false);
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && nav.classList.contains('open')) {
      setMenu(false);
      menuToggle.focus();
    }
  });
  matchMedia('(max-width: 1030px)').addEventListener('change', () => setMenu(false));

  let activeLink;
  function updateNavigation() {
    let current = 0;
    sections.forEach((section, index) => {
      if (section.getBoundingClientRect().top <= 100) current = index;
    });
    if (window.scrollY + window.innerHeight >= root.scrollHeight - 1) current = sections.length - 1;
    if (navLinks[current] !== activeLink) {
      activeLink?.removeAttribute('aria-current');
      activeLink = navLinks[current];
      activeLink.setAttribute('aria-current', 'location');
    }
    backTop.classList.toggle('visible', window.scrollY > 360);
  }
  window.addEventListener('scroll', updateNavigation, { passive: true });
  window.addEventListener('resize', updateNavigation);
  window.addEventListener('load', updateNavigation);

  // Keep the full byline in the source and in print. A compact preview always includes Wenkai.
  function prepareByline(paper) {
    const authors = paper.querySelector('.authors');
    const names = authors.textContent.split(', ');
    if (names.length < 9) return;
    const full = document.createElement('span');
    full.className = 'author-full';
    full.id = paper.id + '-authors';
    full.append(...authors.childNodes);
    const preview = document.createElement('span');
    preview.className = 'author-preview';
    let previous = -1;
    names.forEach((name, index) => {
      const own = name.startsWith('Wenkai Fang');
      if (!own && index > 1 && index < names.length - 1) return;
      if (index > 0) preview.append(index > previous + 1 ? ', …, ' : ', ');
      const label = document.createElement(own ? 'strong' : 'span');
      label.textContent = name;
      preview.append(label);
      previous = index;
    });
    const button = document.createElement('button');
    button.className = 'author-toggle';
    button.type = 'button';
    button.setAttribute('aria-controls', full.id);
    const en = document.createElement('span');
    const zh = document.createElement('span');
    en.dataset.lang = 'en';
    zh.dataset.lang = 'zh';
    zh.lang = 'zh-CN';
    button.append(en, zh);
    function expand(open) {
      full.hidden = !open;
      preview.hidden = open;
      button.setAttribute('aria-expanded', String(open));
      en.textContent = open ? 'Show less' : `All ${names.length} authors`;
      zh.textContent = open ? '收起' : `全部 ${names.length} 位作者`;
    }
    expand(false);
    button.addEventListener('click', () => expand(full.hidden));
    authors.append(preview, full, button);
  }
  publications.forEach(prepareByline);

  function updatePublications() {
    let visible = 0;
    let matching = 0;
    groups.forEach(group => {
      const inRange = allYears || yearOf(group) === currentYear;
      let groupCount = 0;
      group.querySelectorAll('.publication').forEach(paper => {
        const matches = publicationType === 'all' || paper.dataset.status === publicationType;
        paper.hidden = !inRange || !matches;
        if (matches) matching++;
        if (!paper.hidden) groupCount++;
      });
      group.hidden = groupCount === 0;
      visible += groupCount;
    });
    filterButtons.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.filter === publicationType)));
    const zh = language === 'zh';
    const scope = allYears ? '' : `${currentYear} · `;
    count.textContent = scope + (zh ? `${visible} 篇论文` : `${visible} ${visible === 1 ? 'paper' : 'papers'}`);
    emptyMessage.hidden = visible > 0;
    emptyMessage.textContent = allYears
      ? (zh ? '暂无符合条件的论文。' : 'No publications match this selection.')
      : (zh ? `${currentYear} 年暂无符合条件的论文。` : `No matching publications for ${currentYear} yet.`);
    yearButtons.forEach(button => {
      const belowList = button.classList.contains('year-toggle-bottom');
      button.hidden = !hasOtherYears || (belowList && matching === 0);
      button.setAttribute('aria-expanded', String(allYears));
      if (allYears) {
        button.textContent = zh ? `仅看 ${currentYear} 年` : `Show ${currentYear} only`;
      } else if (belowList && publicationType === 'all') {
        button.textContent = zh ? `查看全部 ${matching} 篇论文` : `View all ${matching} publications`;
      } else {
        button.textContent = zh ? '展开全部年份' : 'View all years';
      }
    });
  }

  yearButtons.forEach(button => button.addEventListener('click', () => {
    allYears = !allYears;
    updatePublications();
    if (!allYears) button.scrollIntoView({ block: 'nearest', behavior: 'instant' });
  }));

  // Direct links to older or filtered-out publications must still reach their targets.
  function revealLinkedPaper() {
    const target = document.getElementById(location.hash.slice(1));
    const group = target?.closest('.publication-group');
    if (!group) return;
    const paper = target.closest('.publication');
    if (yearOf(group) !== currentYear) allYears = true;
    if (paper && paper.dataset.status !== publicationType) publicationType = 'all';
    updatePublications();
    target.scrollIntoView({ block: 'start', behavior: 'instant' });
  }
  window.addEventListener('hashchange', revealLinkedPaper);

  function setLanguage(nextLanguage, remember = false) {
    language = nextLanguage === 'zh' ? 'zh' : 'en';
    root.lang = language === 'zh' ? 'zh-CN' : 'en';
    document.title = language === 'zh' ? '方文凯 · 浙江大学' : 'Wenkai Fang · Zhejiang University';
    description.content = language === 'zh'
      ? '方文凯，浙江大学计算机科学与技术学院博士研究生，研究大模型智能体的推理与决策，目前专注于智能体实时推理系统。'
      : englishDescription;
    languageButtons.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.setLanguage === language)));
    document.querySelectorAll('[data-label-en]').forEach(element => {
      element.setAttribute('aria-label', language === 'zh' ? element.dataset.labelZh : element.dataset.labelEn);
    });
    document.querySelectorAll('[data-alt-en]').forEach(element => {
      element.alt = language === 'zh' ? element.dataset.altZh : element.dataset.altEn;
    });
    if (remember) {
      try { localStorage.setItem('wenkai-language', language); } catch { /* Switching works even when storage is disabled. */ }
      try {
        const url = new URL(location.href);
        url.searchParams.set('lang', language);
        history.replaceState(null, '', url);
      } catch { /* The same page also works when opened as a local file. */ }
    }
    updatePublications();
  }

  languageButtons.forEach(button => button.addEventListener('click', () => setLanguage(button.dataset.setLanguage, true)));
  filterButtons.forEach(button => button.addEventListener('click', () => {
    publicationType = button.dataset.filter;
    updatePublications();
  }));

  let savedLanguage;
  try { savedLanguage = localStorage.getItem('wenkai-language'); } catch { /* The first visit defaults to English. */ }
  const requestedLanguage = new URLSearchParams(location.search).get('lang');
  setLanguage(['en', 'zh'].includes(requestedLanguage) ? requestedLanguage : savedLanguage);
  root.classList.add('js');
  revealLinkedPaper();
  updateNavigation();

  const dialog = document.querySelector('#figure-dialog');
  if (dialog && typeof dialog.showModal === 'function') {
    const dialogImage = document.querySelector('#figure-dialog-image');
    const dialogTitle = document.querySelector('#figure-dialog-title');
    const dialogCaption = document.querySelector('#figure-dialog-caption');
    const dialogSource = document.querySelector('#figure-dialog-source');
    document.querySelectorAll('[data-figure]').forEach(link => link.addEventListener('click', event => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      const title = link.closest('.publication').querySelector('h4');
      dialogTitle.textContent = title.textContent;
      dialogTitle.lang = 'en';
      dialogImage.src = link.href;
      dialogImage.alt = link.querySelector('img').alt;
      dialogCaption.textContent = language === 'zh' ? link.dataset.captionZh : link.dataset.captionEn;
      const source = link.dataset.figureSource || title.querySelector('a')?.href;
      dialogSource.hidden = !source;
      if (source) {
        dialogSource.href = source;
        const label = language === 'zh' ? link.dataset.sourceLabelZh : link.dataset.sourceLabelEn;
        dialogSource.textContent = label || 'arXiv ↗';
      } else {
        dialogSource.removeAttribute('href');
        dialogSource.textContent = '';
      }
      dialog.showModal();
      document.body.classList.add('dialog-open');
    }));
    dialog.querySelector('.dialog-close').addEventListener('click', () => dialog.close());
    dialog.addEventListener('click', event => {
      const rect = dialog.getBoundingClientRect();
      if (event.target === dialog && (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom)) dialog.close();
    });
    dialog.addEventListener('close', () => document.body.classList.remove('dialog-open'));
  }
})();
