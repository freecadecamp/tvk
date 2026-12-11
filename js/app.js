(() => {
  'use strict';

  const data = window.TVK_DATA;
  if (!data) return;

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const state = {
    lang: (localStorage.getItem('tvk_lang') === 'ta') ? 'ta' : 'en',
    category: 'all',
    quoteIndex: 0,
    lightboxOpen: false,
    lightboxList: data.gallery,
    lightboxIndex: 0
  };

  // DOM References
  const langToggleBtn = document.getElementById('langToggleBtn');
  const langPills = document.querySelectorAll('[data-lang-label]');
  const mobileMenuBtn = document.getElementById('mobileMenuBtn');
  const mobileDrawer = document.getElementById('mobileDrawer');
  const scrollProgress = document.getElementById('scrollProgress');

  const activeQuoteText = document.getElementById('activeQuoteText');
  const activeQuoteAuthor = document.getElementById('activeQuoteAuthor');
  const prevQuoteBtn = document.getElementById('prevQuoteBtn');
  const nextQuoteBtn = document.getElementById('nextQuoteBtn');
  const quoteDots = document.getElementById('quoteDots');
  const quotesGrid = document.getElementById('quotesGrid');

  const filterPills = document.getElementById('filterPills');
  const galleryCountPill = document.getElementById('galleryCountPill');
  const galleryGrid = document.getElementById('galleryGrid');

  const lightbox = document.getElementById('lightbox');
  const lightboxBackdrop = document.getElementById('lightboxBackdrop');
  const lbCloseBtn = document.getElementById('lbCloseBtn');
  const lbPrevBtn = document.getElementById('lbPrevBtn');
  const lbNextBtn = document.getElementById('lbNextBtn');
  const lbImage = document.getElementById('lbImage');
  const lbCategory = document.getElementById('lbCategory');
  const lbCaptionText = document.getElementById('lbCaptionText');
  const lbCounter = document.getElementById('lbCounter');

  const backToTopBtn = document.getElementById('backToTopBtn');

  function getCategoryLabel(catId, lang = state.lang) {
    const found = data.categories.find(c => c.id === catId);
    if (!found) return catId;
    return lang === 'ta' ? found.ta : found.en;
  }

  function getFilteredItems(cat = state.category) {
    if (cat === 'all') return data.gallery;
    return data.gallery.filter(item => item.category === cat);
  }

  // 1. Bilingual Translation Engine
  function applyTranslations(animate = false) {
    const dict = data.translations[state.lang] || data.translations.en;

    const updateDOM = () => {
      document.documentElement.lang = state.lang === 'ta' ? 'ta' : 'en';
      document.documentElement.setAttribute('data-lang', state.lang);
      document.title = dict.pageTitle;

      document.querySelectorAll('[data-i18n]').forEach(el => {
        const key = el.getAttribute('data-i18n');
        if (dict[key] !== undefined) {
          el.textContent = dict[key];
        }
      });

      langPills.forEach(pill => {
        const isMatch = pill.getAttribute('data-lang-label') === state.lang;
        pill.classList.toggle('active', isMatch);
      });

      renderQuotesSection();
      renderFilterPills();
      renderGallery();
      if (state.lightboxOpen) {
        updateLightboxContent();
      }
    };

    if (animate && !prefersReducedMotion) {
      document.body.classList.add('translating');
      window.setTimeout(() => {
        updateDOM();
        document.body.classList.remove('translating');
      }, 140);
    } else {
      updateDOM();
    }
  }

  function toggleLanguage() {
    state.lang = state.lang === 'en' ? 'ta' : 'en';
    localStorage.setItem('tvk_lang', state.lang);
    applyTranslations(true);
  }

  langToggleBtn?.addEventListener('click', toggleLanguage);

  // Mobile Menu
  mobileMenuBtn?.addEventListener('click', () => {
    const isHidden = mobileDrawer.hasAttribute('hidden');
    if (isHidden) {
      mobileDrawer.removeAttribute('hidden');
      mobileMenuBtn.setAttribute('aria-expanded', 'true');
    } else {
      mobileDrawer.setAttribute('hidden', '');
      mobileMenuBtn.setAttribute('aria-expanded', 'false');
    }
  });

  mobileDrawer?.querySelectorAll('a').forEach(link => {
    link.addEventListener('click', () => {
      mobileDrawer.setAttribute('hidden', '');
      mobileMenuBtn.setAttribute('aria-expanded', 'false');
    });
  });

  // 2. Quotes Carousel & Cards
  function renderActiveQuote() {
    const q = data.quotes[state.quoteIndex];
    if (!q || !activeQuoteText) return;
    activeQuoteText.textContent = state.lang === 'ta' ? q.ta : q.en;
    activeQuoteAuthor.textContent = state.lang === 'ta' ? q.authorTa : q.authorEn;

    quoteDots?.querySelectorAll('.quote-dot').forEach((dot, idx) => {
      dot.classList.toggle('active', idx === state.quoteIndex);
      dot.setAttribute('aria-selected', idx === state.quoteIndex ? 'true' : 'false');
    });
  }

  function renderQuotesSection() {
    if (quoteDots) {
      quoteDots.innerHTML = '';
      data.quotes.forEach((_, idx) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'quote-dot' + (idx === state.quoteIndex ? ' active' : '');
        btn.setAttribute('role', 'tab');
        btn.setAttribute('aria-label', `Quote ${idx + 1}`);
        btn.addEventListener('click', () => {
          state.quoteIndex = idx;
          renderActiveQuote();
        });
        quoteDots.appendChild(btn);
      });
    }

    renderActiveQuote();

    if (quotesGrid) {
      quotesGrid.innerHTML = '';
      data.quotes.forEach((q, idx) => {
        const card = document.createElement('article');
        card.className = 'quote-card';
        card.setAttribute('data-dyn-i18n', '');
        const p = document.createElement('p');
        p.textContent = state.lang === 'ta' ? `“${q.ta}”` : `“${q.en}”`;
        const cite = document.createElement('cite');
        cite.textContent = state.lang === 'ta' ? q.authorTa : q.authorEn;
        card.append(p, cite);
        card.addEventListener('click', () => {
          state.quoteIndex = idx;
          renderActiveQuote();
        });
        quotesGrid.appendChild(card);
      });
    }
  }

  prevQuoteBtn?.addEventListener('click', () => {
    state.quoteIndex = (state.quoteIndex - 1 + data.quotes.length) % data.quotes.length;
    renderActiveQuote();
  });

  nextQuoteBtn?.addEventListener('click', () => {
    state.quoteIndex = (state.quoteIndex + 1) % data.quotes.length;
    renderActiveQuote();
  });

  if (!prefersReducedMotion) {
    let quoteTimer = window.setInterval(() => {
      state.quoteIndex = (state.quoteIndex + 1) % data.quotes.length;
      renderActiveQuote();
    }, 6500);

    const carouselEl = document.querySelector('.quote-carousel');
    carouselEl?.addEventListener('mouseenter', () => clearInterval(quoteTimer));
    carouselEl?.addEventListener('mouseleave', () => {
      quoteTimer = window.setInterval(() => {
        state.quoteIndex = (state.quoteIndex + 1) % data.quotes.length;
        renderActiveQuote();
      }, 6500);
    });
  }

  // 3. Event Filter Pills & Sorted Gallery
  function renderFilterPills() {
    if (!filterPills) return;
    filterPills.innerHTML = '';
    data.categories.forEach(cat => {
      const count = cat.id === 'all'
        ? data.gallery.length
        : data.gallery.filter(i => i.category === cat.id).length;

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'filter-pill' + (state.category === cat.id ? ' active' : '');
      btn.setAttribute('role', 'tab');
      btn.setAttribute('aria-selected', state.category === cat.id ? 'true' : 'false');
      const label = state.lang === 'ta' ? cat.ta : cat.en;
      btn.textContent = `${label} (${count})`;
      btn.addEventListener('click', () => {
        state.category = cat.id;
        renderFilterPills();
        renderGallery();
      });
      filterPills.appendChild(btn);
    });
  }

  function renderGallery() {
    if (!galleryGrid) return;
    const items = getFilteredItems(state.category);
    const dict = data.translations[state.lang] || data.translations.en;

    if (galleryCountPill) {
      galleryCountPill.textContent = `${dict['gallery.showingPrefix']} ${items.length} ${dict['gallery.photosWord']}`;
    }

    galleryGrid.innerHTML = '';
    const frag = document.createDocumentFragment();

    items.forEach((item, idx) => {
      const fig = document.createElement('figure');
      fig.className = 'gallery-item';
      fig.style.animationDelay = `${Math.min(idx * 18, 280)}ms`;
      fig.tabIndex = 0;
      fig.setAttribute('role', 'button');
      const caption = state.lang === 'ta' ? item.captionTa : item.captionEn;
      fig.setAttribute('aria-label', caption);

      const thumb = document.createElement('div');
      thumb.className = 'gallery-thumb';

      const img = document.createElement('img');
      img.src = item.src;
      img.alt = caption;
      img.loading = 'lazy';
      img.decoding = 'async';
      img.width = item.w;
      img.height = item.h;

      const badge = document.createElement('span');
      badge.className = 'gallery-cat-badge';
      badge.textContent = getCategoryLabel(item.category);

      thumb.append(img, badge);

      const capEl = document.createElement('figcaption');
      capEl.className = 'gallery-caption';
      capEl.setAttribute('data-dyn-i18n', '');
      capEl.textContent = caption;

      fig.append(thumb, capEl);

      const openHandler = () => openLightbox(items, idx);
      fig.addEventListener('click', openHandler);
      fig.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          openHandler();
        }
      });

      frag.appendChild(fig);
    });

    galleryGrid.appendChild(frag);
  }

  // Timeline jump cards
  document.querySelectorAll('[data-jump-category]').forEach(btn => {
    btn.addEventListener('click', () => {
      const cat = btn.getAttribute('data-jump-category');
      if (cat) {
        state.category = cat;
        renderFilterPills();
        renderGallery();
        document.getElementById('gallery')?.scrollIntoView({ behavior: prefersReducedMotion ? 'auto' : 'smooth' });
      }
    });
  });

  // External spotlight triggers (Hero / Flag / Leader / Contact cards)
  document.querySelectorAll('[data-lightbox-id]').forEach(el => {
    const trigger = () => {
      const targetId = el.getAttribute('data-lightbox-id');
      const idx = data.gallery.findIndex(item => item.id === targetId);
      if (idx !== -1) {
        openLightbox(data.gallery, idx);
      }
    };
    el.addEventListener('click', trigger);
    el.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        trigger();
      }
    });
  });

  // Custom standalone SVG/asset lightbox triggers (Official TVK Flag & Logo)
  document.querySelectorAll('[data-lightbox-custom]').forEach(el => {
    const trigger = () => {
      const src = el.getAttribute('data-lightbox-custom');
      const customItem = [{
        id: 'custom',
        category: 'tribute',
        src,
        captionEn: el.getAttribute('data-cap-en') || 'TVK Official Flag & Logo',
        captionTa: el.getAttribute('data-cap-ta') || 'தமிழக வெற்றிக் கழகக் கொடி மற்றும் இலச்சினை'
      }];
      openLightbox(customItem, 0);
    };
    el.addEventListener('click', trigger);
    el.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        trigger();
      }
    });
  });

  // 4. Full-Screen Lightbox
  function updateLightboxContent() {
    const item = state.lightboxList[state.lightboxIndex];
    if (!item) return;
    const caption = state.lang === 'ta' ? item.captionTa : item.captionEn;
    lbImage.src = item.src;
    lbImage.alt = caption;
    lbCategory.textContent = getCategoryLabel(item.category);
    lbCaptionText.textContent = caption;
    lbCounter.textContent = `${state.lightboxIndex + 1} / ${state.lightboxList.length}`;
  }

  function openLightbox(list, index) {
    state.lightboxList = list;
    state.lightboxIndex = index;
    state.lightboxOpen = true;
    updateLightboxContent();
    lightbox.removeAttribute('hidden');
    document.body.style.overflow = 'hidden';
    lbCloseBtn?.focus();
  }

  function closeLightbox() {
    state.lightboxOpen = false;
    lightbox.setAttribute('hidden', '');
    document.body.style.overflow = '';
  }

  function stepLightbox(delta) {
    if (!state.lightboxOpen || !state.lightboxList.length) return;
    state.lightboxIndex = (state.lightboxIndex + delta + state.lightboxList.length) % state.lightboxList.length;
    updateLightboxContent();
  }

  lbCloseBtn?.addEventListener('click', closeLightbox);
  lightboxBackdrop?.addEventListener('click', closeLightbox);
  lbPrevBtn?.addEventListener('click', () => stepLightbox(-1));
  lbNextBtn?.addEventListener('click', () => stepLightbox(1));

  // Keyboard shortcuts: Esc, Arrows for Lightbox; T for Tamil/English quick toggle
  document.addEventListener('keydown', (e) => {
    if (state.lightboxOpen) {
      if (e.key === 'Escape') closeLightbox();
      else if (e.key === 'ArrowLeft') stepLightbox(-1);
      else if (e.key === 'ArrowRight') stepLightbox(1);
      return;
    }

    if ((e.key === 't' || e.key === 'T') && !e.ctrlKey && !e.metaKey && !e.altKey) {
      const tag = (e.target && e.target.tagName) ? e.target.tagName.toLowerCase() : '';
      if (tag !== 'input' && tag !== 'textarea') {
        toggleLanguage();
      }
    }
  });

  // 5. Scroll Progress, Back-to-Top, Reveal Animations & Number Counters
  window.addEventListener('scroll', () => {
    if (!scrollProgress) return;
    const docHeight = document.documentElement.scrollHeight - window.innerHeight;
    const pct = docHeight > 0 ? (window.scrollY / docHeight) * 100 : 0;
    scrollProgress.style.width = `${Math.min(100, Math.max(0, pct))}%`;
  }, { passive: true });

  backToTopBtn?.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: prefersReducedMotion ? 'auto' : 'smooth' });
  });

  if ('IntersectionObserver' in window && !prefersReducedMotion) {
    const revealObs = new IntersectionObserver((entries, obs) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.remove('reveal-pending');
          entry.target.classList.add('is-visible');
          obs.unobserve(entry.target);
        }
      });
    }, { threshold: 0.08 });

    document.querySelectorAll('.reveal-up, .reveal-scale').forEach(el => {
      const rect = el.getBoundingClientRect();
      if (rect.top > window.innerHeight * 0.92) {
        el.classList.add('reveal-pending');
      } else {
        el.classList.add('is-visible');
      }
      revealObs.observe(el);
    });

    // Animate stat counters
    const counterObs = new IntersectionObserver((entries, obs) => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        const el = entry.target;
        const target = parseInt(el.getAttribute('data-count'), 10);
        if (!isNaN(target)) {
          let start = 0;
          const step = Math.max(1, Math.ceil(target / 24));
          const timer = window.setInterval(() => {
            start += step;
            if (start >= target) {
              el.textContent = String(target);
              clearInterval(timer);
            } else {
              el.textContent = String(start);
            }
          }, 28);
        }
        obs.unobserve(el);
      });
    }, { threshold: 0.5 });

    document.querySelectorAll('[data-count]').forEach(el => counterObs.observe(el));
  } else {
    document.querySelectorAll('.reveal-up, .reveal-scale').forEach(el => el.classList.add('is-visible'));
  }

  // 6. Hero Ambient Gold & Crimson Sparks Canvas
  function initParticles() {
    if (prefersReducedMotion) return;
    const canvas = document.getElementById('heroParticles');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = 0;
    let height = 0;
    const sparks = [];
    const sparkCount = 34;

    function resize() {
      width = canvas.width = canvas.offsetWidth;
      height = canvas.height = canvas.offsetHeight;
    }

    resize();
    window.addEventListener('resize', resize, { passive: true });

    for (let i = 0; i < sparkCount; i++) {
      sparks.push({
        x: Math.random() * (width || 1200),
        y: Math.random() * (height || 700),
        r: 1.2 + Math.random() * 2.4,
        vy: 0.25 + Math.random() * 0.55,
        vx: (Math.random() - 0.5) * 0.28,
        gold: Math.random() > 0.28,
        alpha: 0.25 + Math.random() * 0.55
      });
    }

    function tick() {
      ctx.clearRect(0, 0, width, height);
      for (const s of sparks) {
        s.y -= s.vy;
        s.x += s.vx;
        if (s.y < -10) {
          s.y = height + 10;
          s.x = Math.random() * width;
        }
        if (s.x < -10) s.x = width + 10;
        if (s.x > width + 10) s.x = -10;

        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fillStyle = s.gold
          ? `rgba(255, 209, 0, ${s.alpha})`
          : `rgba(220, 38, 38, ${s.alpha})`;
        ctx.fill();
      }
      requestAnimationFrame(tick);
    }

    requestAnimationFrame(tick);
  }

  // Initialize
  applyTranslations(false);
  initParticles();
})();
