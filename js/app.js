(() => {
  const DATA = window.BB_DATA;
  const state = {
    lang: 'ru',
    charFilter: 'all',
    charQuery: '',
    activeSeason: 1,
    allSpoilersOpen: false,
    openEpisodeSpoilers: new Set(),
    mediaFilter: 'ALL',
    lightboxIndex: 0,
    filteredMedia: DATA.media.slice(),
    dossierSpoilerOpen: false,
    activeCharId: null
  };

  const t = (key) => (DATA.i18n[state.lang] && DATA.i18n[state.lang][key]) || DATA.i18n.ru[key] || key;

  const esc = (s) => String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

  function showToast(msg) {
    const el = document.getElementById('toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(showToast._timer);
    showToast._timer = setTimeout(() => el.classList.remove('show'), 2800);
  }

  function applyI18n() {
    document.querySelectorAll('[data-i18n]').forEach((el) => {
      const key = el.getAttribute('data-i18n');
      el.textContent = t(key);
    });
    document.querySelectorAll('[data-i18n-placeholder]').forEach((el) => {
      el.setAttribute('placeholder', t(el.getAttribute('data-i18n-placeholder')));
    });
    document.querySelectorAll('.lang-toggle button').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.lang === state.lang);
    });
  }

  function refreshIcons() {
    if (window.lucide && typeof window.lucide.createIcons === 'function') {
      window.lucide.createIcons();
    }
  }

  /* Story Chapters */
  function renderStory() {
    const grid = document.getElementById('storyChapters');
    if (!grid) return;
    grid.innerHTML = DATA.storyChapters.map((ch) => `
      <article class="chapter-card reveal">
        <div class="chapter-media">
          <img src="${ch.img}" alt="${esc(ch.title)}" loading="lazy" />
          <span class="chapter-num">CHAPTER ${ch.num} • ${esc(ch.en.toUpperCase())}</span>
        </div>
        <div class="chapter-body">
          <h3>${esc(ch.title)}</h3>
          <p>${esc(ch.text)}</p>
        </div>
      </article>
    `).join('');
  }

  /* Characters Catalog */
  function renderCharacters() {
    const grid = document.getElementById('charactersGrid');
    const countEl = document.getElementById('charactersCount');
    if (!grid) return;
    const q = state.charQuery.trim().toLowerCase();
    const list = DATA.characters.filter((c) => {
      const catOk = state.charFilter === 'all' || c.category === state.charFilter;
      const qOk = !q ||
        c.nameEn.toLowerCase().includes(q) ||
        c.nameRu.toLowerCase().includes(q) ||
        c.actor.toLowerCase().includes(q) ||
        c.faction.toLowerCase().includes(q);
      return catOk && qOk;
    });

    if (countEl) {
      countEl.textContent = `${list.length} / ${DATA.characters.length}`;
    }

    if (!list.length) {
      grid.innerHTML = `<div style="grid-column:1/-1;padding:36px;text-align:center;border:1px solid var(--border);color:var(--text-muted);">Персонажи не найдены по заданному запросу.</div>`;
      return;
    }

    grid.innerHTML = list.map((c) => `
      <article class="char-card" style="--card-accent:${c.accent}" data-char-id="${c.id}">
        <div class="char-visual">
          <img src="${c.img}" alt="${esc(c.nameEn)}" loading="lazy" />
          <span class="char-faction-tag">${esc(c.faction)}</span>
          <div class="char-monogram">
            <span class="char-atomic">${esc(c.atomic)}</span>
            <span class="char-symbol">${esc(c.symbol)}</span>
          </div>
          <div class="char-hover-cta"><span>${esc(t('viewChar'))}</span></div>
        </div>
        <div class="char-body">
          <div class="char-name-en">${esc(c.nameEn)}</div>
          <div class="char-name-ru">${esc(c.nameRu)}</div>
          <p class="char-desc">${esc(c.short)}</p>
          <div class="char-foot">
            <span>${esc(c.actor)}</span>
            <span>${esc(c.episodes.split('(')[0].trim())}</span>
          </div>
        </div>
      </article>
    `).join('');

    grid.querySelectorAll('.char-card').forEach((card) => {
      card.addEventListener('click', () => openCharacterModal(card.dataset.charId));
    });
  }

  /* Character Detail Modal */
  function openCharacterModal(id) {
    const c = DATA.characters.find((x) => x.id === id);
    if (!c) return;
    state.activeCharId = id;
    state.dossierSpoilerOpen = false;
    renderDossierModal(c);
    document.getElementById('characterModal').classList.add('open');
    document.body.style.overflow = 'hidden';
  }

  function renderDossierModal(c) {
    const body = document.getElementById('characterModalBody');
    const relatedHtml = c.related.map((rid) => {
      const rc = DATA.characters.find((x) => x.id === rid);
      if (!rc) return '';
      return `<button class="related-chip" data-jump-char="${rc.id}">${esc(rc.nameEn)} — ${esc(rc.nameRu.split('(')[0].trim())}</button>`;
    }).join('');

    body.innerHTML = `
      <div class="dossier-hero" style="--card-accent:${c.accent}">
        <img src="${c.img}" alt="${esc(c.nameEn)}" />
        <div class="char-monogram" style="border-color:${c.accent};width:104px;height:104px;flex-shrink:0;">
          <span class="char-atomic" style="color:${c.accent}">${esc(c.atomic)}</span>
          <span class="char-symbol" style="font-size:52px;">${esc(c.symbol)}</span>
        </div>
        <div>
          <div class="eyebrow" style="color:${c.accent}">${esc(c.faction)}</div>
          <h2 style="font-family:var(--font-display);font-size:clamp(36px,5vw,58px);line-height:0.94;letter-spacing:0.04em;">${esc(c.nameEn)}</h2>
          <div style="color:var(--sand);font-size:15px;margin-top:4px;">${esc(c.nameRu)}</div>
        </div>
      </div>
      <div class="dossier-body">
        <div class="dossier-meta-grid">
          <div class="dossier-meta-cell"><span>Актёр</span><strong>${esc(c.actor)}</strong></div>
          <div class="dossier-meta-cell"><span>Появления</span><strong>${esc(c.episodes)}</strong></div>
          <div class="dossier-meta-cell"><span>Категория</span><strong>${esc(c.category.toUpperCase())}</strong></div>
          <div class="dossier-meta-cell"><span>Фракция</span><strong>${esc(c.faction)}</strong></div>
        </div>
        <div>
          <div class="eyebrow">Краткое описание</div>
          <p style="color:#d6dad5;font-size:15px;">${esc(c.short)}</p>
        </div>
        <div>
          <div class="eyebrow">Роль в истории</div>
          <p style="color:#b8c0b8;font-size:14px;">${esc(c.role)}</p>
        </div>
        <div class="spoiler-box ${state.dossierSpoilerOpen ? '' : 'hidden'}">
          <div style="font-family:var(--font-mono);font-size:10px;letter-spacing:0.14em;color:var(--sand);margin-bottom:6px;text-transform:uppercase;">
            ${esc(t('spoilerWarning'))}
          </div>
          <div class="spoiler-text">${esc(c.bio)}</div>
          <button class="spoiler-btn" id="dossierSpoilerBtn">
            ${state.dossierSpoilerOpen ? esc(t('spoilerHide')) : esc(t('spoilerShow'))}
          </button>
        </div>
        <div>
          <div class="eyebrow">Связанные персонажи</div>
          <div class="related-chips">${relatedHtml}</div>
        </div>
      </div>
    `;

    const sBtn = document.getElementById('dossierSpoilerBtn');
    if (sBtn) {
      sBtn.addEventListener('click', () => {
        state.dossierSpoilerOpen = !state.dossierSpoilerOpen;
        renderDossierModal(c);
      });
    }

    body.querySelectorAll('[data-jump-char]').forEach((btn) => {
      btn.addEventListener('click', () => openCharacterModal(btn.dataset.jumpChar));
    });
  }

  /* Seasons & Episodes */
  function renderSeasons() {
    const tabsEl = document.getElementById('seasonTabs');
    const bannerEl = document.getElementById('seasonBanner');
    const gridEl = document.getElementById('episodesGrid');
    const toggleAllBtn = document.getElementById('toggleAllSpoilers');
    if (!tabsEl || !bannerEl || !gridEl) return;

    tabsEl.innerHTML = DATA.seasons.map((s) => `
      <button class="season-tab ${s.number === state.activeSeason ? 'active' : ''}" data-season="${s.number}">
        <div class="s-num">SEASON 0${s.number}</div>
        <div class="s-meta">${esc(s.year)} • ${s.episodesCount} EP.</div>
      </button>
    `).join('');

    tabsEl.querySelectorAll('.season-tab').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.activeSeason = Number(btn.dataset.season);
        renderSeasons();
      });
    });

    const season = DATA.seasons.find((s) => s.number === state.activeSeason) || DATA.seasons[0];
    bannerEl.innerHTML = `
      <img src="${season.img}" alt="Season ${season.number}" />
      <div class="season-banner-body">
        <div class="eyebrow">СЕЗОН ${season.number} • ${esc(season.year)} • ${season.episodesCount} ЭПИЗОДОВ</div>
        <h3>BREAKING BAD — SEASON ${season.number}</h3>
        <p>${esc(season.overview)}</p>
      </div>
    `;

    if (toggleAllBtn) {
      toggleAllBtn.textContent = state.allSpoilersOpen ? t('spoilerHideAll') : t('spoilerShowAll');
    }

    gridEl.innerHTML = season.episodes.map((ep) => {
      const key = `${season.number}-${ep.num}`;
      const isOpen = state.allSpoilersOpen || state.openEpisodeSpoilers.has(key);
      return `
        <article class="episode-card">
          <div class="ep-top">
            <span>S0${season.number}E${String(ep.num).padStart(2, '0')}</span>
            <span>EPISODE ${ep.num}</span>
          </div>
          <div>
            <div class="ep-title-en">${esc(ep.en)}</div>
            <div class="ep-title-ru">${esc(ep.ru)}</div>
          </div>
          <div class="spoiler-box ${isOpen ? '' : 'hidden'}">
            <div class="spoiler-text">${esc(ep.desc)}</div>
            <button class="spoiler-btn" data-ep-spoiler="${key}">
              ${isOpen ? esc(t('spoilerHide')) : esc(t('spoilerShow'))}
            </button>
          </div>
        </article>
      `;
    }).join('');

    gridEl.querySelectorAll('[data-ep-spoiler]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const k = btn.dataset.epSpoiler;
        if (state.openEpisodeSpoilers.has(k)) {
          state.openEpisodeSpoilers.delete(k);
        } else {
          state.openEpisodeSpoilers.add(k);
        }
        renderSeasons();
      });
    });
  }

  /* Locations */
  function renderLocations() {
    const grid = document.getElementById('locationsGrid');
    if (!grid) return;
    grid.innerHTML = DATA.locations.map((loc) => `
      <article class="loc-card reveal" data-loc-id="${loc.id}">
        <div class="loc-media">
          <img src="${loc.img}" alt="${esc(loc.nameRu)}" loading="lazy" />
          <span class="loc-tag">${esc(loc.tag)}</span>
        </div>
        <div class="loc-body">
          <h3>${esc(loc.nameRu)}</h3>
          <div class="loc-en">${esc(loc.nameEn)}</div>
          <p>${esc(loc.desc)}</p>
          <div class="loc-meta"><strong>Значение:</strong> ${esc(loc.significance)}</div>
        </div>
      </article>
    `).join('');

    grid.querySelectorAll('.loc-card').forEach((card) => {
      card.addEventListener('click', () => openLocationModal(card.dataset.locId));
    });
  }

  function openLocationModal(id) {
    const loc = DATA.locations.find((l) => l.id === id);
    if (!loc) return;
    const body = document.getElementById('characterModalBody');
    body.innerHTML = `
      <div class="dossier-hero">
        <img src="${loc.img}" alt="${esc(loc.nameRu)}" />
        <div>
          <div class="eyebrow">${esc(loc.tag)}</div>
          <h2 style="font-family:var(--font-display);font-size:clamp(34px,5vw,54px);line-height:0.95;">${esc(loc.nameRu)}</h2>
          <div style="color:var(--teal);font-family:var(--font-mono);font-size:12px;margin-top:6px;">${esc(loc.nameEn)}</div>
        </div>
      </div>
      <div class="dossier-body">
        <div>
          <div class="eyebrow">Описание локации</div>
          <p style="color:#d6dad5;font-size:15px;">${esc(loc.desc)}</p>
        </div>
        <div>
          <div class="eyebrow">Значение в сериале</div>
          <p style="color:#b8c0b8;font-size:14px;">${esc(loc.significance)}</p>
        </div>
        <div class="dossier-meta-cell">
          <span>Местоположение / Съёмки</span>
          <strong>${esc(loc.location)}</strong>
        </div>
      </div>
    `;
    document.getElementById('characterModal').classList.add('open');
    document.body.style.overflow = 'hidden';
  }

  /* Media Gallery & Lightbox */
  function renderMedia() {
    const grid = document.getElementById('mediaGrid');
    if (!grid) return;
    state.filteredMedia = state.mediaFilter === 'ALL'
      ? DATA.media.slice()
      : DATA.media.filter((m) => m.cat === state.mediaFilter);

    grid.innerHTML = state.filteredMedia.map((m, idx) => `
      <figure class="media-item" data-media-idx="${idx}">
        <img src="${m.img}" alt="${esc(m.title)}" loading="lazy" />
        <figcaption class="media-caption">
          <span>${esc(m.cat)}</span>
          <h4>${esc(m.title)}</h4>
        </figcaption>
      </figure>
    `).join('');

    grid.querySelectorAll('.media-item').forEach((item) => {
      item.addEventListener('click', () => openLightbox(Number(item.dataset.mediaIdx)));
    });
  }

  function openLightbox(idx) {
    state.lightboxIndex = idx;
    updateLightbox();
    document.getElementById('lightboxModal').classList.add('open');
    document.body.style.overflow = 'hidden';
  }

  function updateLightbox() {
    const list = state.filteredMedia;
    if (!list.length) return;
    const item = list[state.lightboxIndex];
    document.getElementById('lightboxImg').src = item.img;
    document.getElementById('lightboxImg').alt = item.title;
    document.getElementById('lightboxCaption').textContent = `${item.cat} — ${item.title} (${item.desc})`;
  }

  function stepLightbox(dir) {
    const len = state.filteredMedia.length;
    if (!len) return;
    state.lightboxIndex = (state.lightboxIndex + dir + len) % len;
    updateLightbox();
  }

  /* Global Search Modal */
  function renderGlobalSearch(query) {
    const box = document.getElementById('globalSearchResults');
    if (!box) return;
    const q = query.trim().toLowerCase();
    const results = [];

    DATA.characters.forEach((c) => {
      if (!q || c.nameEn.toLowerCase().includes(q) || c.nameRu.toLowerCase().includes(q) || c.actor.toLowerCase().includes(q)) {
        results.push({ type: 'CHARACTER', title: `${c.nameEn} — ${c.nameRu}`, sub: c.actor, action: () => openCharacterModal(c.id) });
      }
    });

    DATA.locations.forEach((l) => {
      if (!q || l.nameEn.toLowerCase().includes(q) || l.nameRu.toLowerCase().includes(q)) {
        results.push({ type: 'LOCATION', title: `${l.nameRu} (${l.nameEn})`, sub: l.tag, action: () => openLocationModal(l.id) });
      }
    });

    DATA.seasons.forEach((s) => {
      s.episodes.forEach((ep) => {
        if (q && (ep.en.toLowerCase().includes(q) || ep.ru.toLowerCase().includes(q))) {
          results.push({
            type: `S0${s.number}E${String(ep.num).padStart(2, '0')}`,
            title: `${ep.en} — ${ep.ru}`,
            sub: `Сезон ${s.number} (${s.year})`,
            action: () => {
              state.activeSeason = s.number;
              renderSeasons();
              document.getElementById('seasons').scrollIntoView({ behavior: 'smooth' });
            }
          });
        }
      });
    });

    const shown = q ? results.slice(0, 20) : results.slice(0, 8);
    if (!shown.length) {
      box.innerHTML = `<div style="padding:20px;color:var(--text-muted);text-align:center;">Ничего не найдено по запросу «${esc(query)}».</div>`;
      return;
    }

    box.innerHTML = shown.map((r, i) => `
      <button class="search-result-row" data-sr-idx="${i}">
        <div>
          <div style="font-weight:600;color:var(--text-main);font-size:14px;">${esc(r.title)}</div>
          <div style="font-size:12px;color:var(--text-muted);">${esc(r.sub)}</div>
        </div>
        <span class="search-type">${esc(r.type)}</span>
      </button>
    `).join('');

    box.querySelectorAll('.search-result-row').forEach((btn) => {
      btn.addEventListener('click', () => {
        closeAllModals();
        shown[Number(btn.dataset.srIdx)].action();
      });
    });
  }

  function closeAllModals() {
    document.querySelectorAll('.modal-backdrop').forEach((m) => m.classList.remove('open'));
    document.body.style.overflow = '';
  }

  function initReveal() {
    const items = document.querySelectorAll('.reveal');
    if (!('IntersectionObserver' in window)) {
      items.forEach((el) => el.classList.add('visible'));
      return;
    }
    const obs = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('visible');
          obs.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12 });
    items.forEach((el) => obs.observe(el));
  }

  function bindEvents() {
    // Scroll Progress + Header + Back to Top
    const header = document.getElementById('siteHeader');
    const prog = document.getElementById('scrollProgress');
    const btt = document.getElementById('backToTop');
    window.addEventListener('scroll', () => {
      const y = window.scrollY;
      const docH = document.documentElement.scrollHeight - window.innerHeight;
      if (prog) prog.style.width = `${docH > 0 ? Math.min(100, (y / docH) * 100) : 0}%`;
      if (header) header.classList.toggle('scrolled', y > 36);
      if (btt) btt.classList.toggle('show', y > 480);
    }, { passive: true });

    if (btt) btt.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));

    // Language toggle
    document.querySelectorAll('.lang-toggle button').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.lang = btn.dataset.lang;
        applyI18n();
        renderCharacters();
        renderSeasons();
      });
    });

    // Mobile drawer
    const drawer = document.getElementById('mobileDrawer');
    document.getElementById('mobileMenuBtn').addEventListener('click', () => drawer.classList.add('open'));
    document.getElementById('drawerClose').addEventListener('click', () => drawer.classList.remove('open'));
    drawer.querySelectorAll('a').forEach((a) => a.addEventListener('click', () => drawer.classList.remove('open')));

    // Character Filters & Search
    document.querySelectorAll('#charFilterTabs .filter-tab').forEach((tab) => {
      tab.addEventListener('click', () => {
        document.querySelectorAll('#charFilterTabs .filter-tab').forEach((tEl) => tEl.classList.remove('active'));
        tab.classList.add('active');
        state.charFilter = tab.dataset.filter;
        renderCharacters();
      });
    });
    document.getElementById('charSearchInput').addEventListener('input', (e) => {
      state.charQuery = e.target.value;
      renderCharacters();
    });

    // Global Spoiler Toggle
    document.getElementById('toggleAllSpoilers').addEventListener('click', () => {
      state.allSpoilersOpen = !state.allSpoilersOpen;
      if (!state.allSpoilersOpen) state.openEpisodeSpoilers.clear();
      renderSeasons();
    });

    // Media Filters
    document.querySelectorAll('#mediaFilterTabs .filter-tab').forEach((tab) => {
      tab.addEventListener('click', () => {
        document.querySelectorAll('#mediaFilterTabs .filter-tab').forEach((tEl) => tEl.classList.remove('active'));
        tab.classList.add('active');
        state.mediaFilter = tab.dataset.media;
        renderMedia();
      });
    });

    // Lightbox controls
    document.getElementById('lightboxPrev').addEventListener('click', () => stepLightbox(-1));
    document.getElementById('lightboxNext').addEventListener('click', () => stepLightbox(1));

    // Global Search open
    document.getElementById('openGlobalSearch').addEventListener('click', () => {
      document.getElementById('searchModal').classList.add('open');
      document.body.style.overflow = 'hidden';
      const inp = document.getElementById('globalSearchInput');
      renderGlobalSearch(inp.value);
      setTimeout(() => inp.focus(), 60);
    });
    document.getElementById('globalSearchInput').addEventListener('input', (e) => renderGlobalSearch(e.target.value));

    // Close modals
    document.querySelectorAll('.modal-close, .modal-backdrop').forEach((el) => {
      el.addEventListener('click', (e) => {
        if (e.target === el || el.classList.contains('modal-close')) {
          closeAllModals();
        }
      });
    });

    // Keyboard shortcuts
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') closeAllModals();
      if (document.getElementById('lightboxModal').classList.contains('open')) {
        if (e.key === 'ArrowLeft') stepLightbox(-1);
        if (e.key === 'ArrowRight') stepLightbox(1);
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        document.getElementById('openGlobalSearch').click();
      }
    });

    // Newsletter form
    document.getElementById('newsletterForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const input = e.target.querySelector('input');
      if (input.value.trim()) {
        showToast('Спасибо! Подписка на фан-архив оформлена (демо-режим).');
        input.value = '';
      }
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    applyI18n();
    renderStory();
    renderCharacters();
    renderSeasons();
    renderLocations();
    renderMedia();
    bindEvents();
    initReveal();
    refreshIcons();
  });
})();
