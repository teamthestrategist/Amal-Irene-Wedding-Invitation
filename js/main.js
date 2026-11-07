/* ============================================================
   LINTO & FEMI — WEDDING INVITATION
   main.js — All interactivity
   ============================================================ */

'use strict';

/* ── Configuration ─────────────────────────────────────────── */
const weddingConfig = {
  groom:              "Linto George",
  bride:              "Femi Roy",
  weddingDate:        "2026-11-07",           // ISO date
  weddingDateDisplay: "Saturday, 7 November 2026",
  weddingVenue:       "St. Mary's Church, Chittissery P O, Thrissur",
  receptionVenue:     "Jubilee Memorial Parish Hall, Chittissery, Thrissur",
  phone1:             "8593850720",
  phone2:             "9895558575",
  musicFile:          "Music/Sunlight_on_the_Aisle.mp3",
  musicVolume:        0.5,                    // 0.0 – 1.0
  // Times for calendar events (IST)
  ceremonyTime:       "11:00",
  ceremonyEndTime:    "12:30",
  receptionTime:      "12:30",
  receptionEndTime:   "15:30",
  // Photos in Images/Moments/ folder
  moments: [
    { src: "Images/Moments/Image 1.jpeg", alt: "Linto & Femi — Beautiful Moments" },
    { src: "Images/Moments/Image 2.jpeg", alt: "Linto & Femi — Cherished Memories" },
    { src: "Images/Moments/Image 3.jpeg", alt: "Linto & Femi — Joyful Smiles" },
    { src: "Images/Moments/Image 5.jpeg", alt: "Linto & Femi — Together Forever" }
  ]
};

/* ── DOM References ────────────────────────────────────────── */
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

/* ── 1. FLOATING NAV — show after scrolling past hero ───────── */
function initFloatingNav() {
  const nav  = $('#floating-nav');
  const hero = $('#hero');
  if (!nav || !hero) return;

  const obs = new IntersectionObserver(
    ([entry]) => {
      nav.classList.toggle('show', !entry.isIntersecting);
    },
    { threshold: 0.15 }
  );
  obs.observe(hero);

  // Smooth-scroll links
  $$('a[data-scroll]', nav).forEach(link => {
    link.addEventListener('click', e => {
      e.preventDefault();
      const target = $(link.getAttribute('href'));
      if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  });
}

/* ── 2. COUNTDOWN ───────────────────────────────────────────── */
function initCountdown() {
  const wedding  = new Date(`${weddingConfig.weddingDate}T11:00:00+05:30`);
  const slots = {
    days:    $('#cd-days-slot'),
    hours:   $('#cd-hours-slot'),
    minutes: $('#cd-mins-slot'),
    seconds: $('#cd-secs-slot'),
  };
  const numEls   = {
    days:    $('#cd-days'),
    hours:   $('#cd-hours'),
    minutes: $('#cd-mins'),
    seconds: $('#cd-secs'),
  };
  const container = $('#countdown-grid');
  const complete  = $('#countdown-complete');

  if (!numEls.days && !slots.days) return;

  function pad(n) { return String(n).padStart(2, '0'); }

  const lastValues = {
    days: null,
    hours: null,
    minutes: null,
    seconds: null
  };

  function updateDigit(key, newVal, idName) {
    const formattedVal = String(newVal);
    if (lastValues[key] === formattedVal) return;
    const isInitial = lastValues[key] === null;
    lastValues[key] = formattedVal;

    const slot = slots[key];
    if (!slot) {
      if (numEls[key]) numEls[key].textContent = formattedVal;
      return;
    }

    if (isInitial) {
      const current = slot.querySelector('.hero__cd-val');
      if (current) {
        current.textContent = formattedVal;
        current.id = idName;
      } else {
        const span = document.createElement('span');
        span.className = 'hero__cd-val';
        span.id = idName;
        span.textContent = formattedVal;
        slot.appendChild(span);
      }
      return;
    }

    // Animate out previous spans (dropping down)
    const oldSpans = slot.querySelectorAll('.hero__cd-val');
    oldSpans.forEach(span => {
      span.removeAttribute('id');
      span.classList.remove('hero__cd-val--in');
      span.classList.add('hero__cd-val--out');
      setTimeout(() => {
        if (span.parentNode) span.parentNode.removeChild(span);
      }, 450);
    });

    // Create incoming span (dropping in from above)
    const newSpan = document.createElement('span');
    newSpan.className = 'hero__cd-val hero__cd-val--in';
    newSpan.id = idName;
    newSpan.textContent = formattedVal;
    slot.appendChild(newSpan);
  }

  function tick() {
    const now  = new Date();
    const diff = wedding - now;

    if (diff <= 0) {
      if (container)  container.style.display = 'none';
      if (complete)   complete.style.display  = 'block';
      return;
    }

    const days    = Math.floor(diff / 86400000);
    const hours   = Math.floor((diff % 86400000) / 3600000);
    const minutes = Math.floor((diff % 3600000) / 60000);
    const seconds = Math.floor((diff % 60000) / 1000);

    updateDigit('days', days, 'cd-days');
    updateDigit('hours', pad(hours), 'cd-hours');
    updateDigit('minutes', pad(minutes), 'cd-mins');
    updateDigit('seconds', pad(seconds), 'cd-secs');
  }

  tick();
  setInterval(tick, 1000);
}

/* ── 3. MUSIC PLAYER ────────────────────────────────────────── */
let audio         = null;
let musicButtons  = [];

function initMusic() {
  const globalBtn   = $('#music-btn');
  const mobileBtn   = $('#mobile-music-btn');
  const desktopBtn  = $('#desktop-music-btn');

  musicButtons = [globalBtn, mobileBtn, desktopBtn].filter(Boolean);

  audio = new Audio(weddingConfig.musicFile);
  audio.loop   = true;
  audio.volume = weddingConfig.musicVolume;

  musicButtons.forEach(btn => {
    btn.addEventListener('click', toggleMusic);
  });

  // Keyboard shortcut: 'm' key
  document.addEventListener('keydown', e => {
    if (e.key === 'm' || e.key === 'M') {
      if (audio) toggleMusic();
    }
  });
}

function updateMusicUI(isPlaying) {
  const hero = $('#hero');
  musicButtons.forEach(btn => {
    btn.classList.toggle('playing', isPlaying);
    btn.setAttribute('aria-label', isPlaying ? 'Pause music' : 'Play music');
  });

  if (hero) {
    hero.classList.toggle('desktop-music-playing', isPlaying);
  }
}

function toggleMusic() {
  if (!audio) return;
  if (audio.paused) {
    audio.play().then(() => {
      updateMusicUI(true);
    }).catch(() => {});
  } else {
    audio.pause();
    updateMusicUI(false);
  }
}

function startMusicAfterInteraction() {
  if (!audio) return;
  audio.play().then(() => {
    updateMusicUI(true);
  }).catch(() => {
    updateMusicUI(false);
  });
}

/* ── 4. OPEN INVITATION & SCROLL ───────────────────────────── */
function initOpenInvitation() {
  const btn       = $('#btn-open-invitation');
  const scrollBtn = $('#hero-scroll-btn');
  const content   = $('#invitation-content');
  if (!content) return;

  function revealAndScroll(e) {
    if (e) e.preventDefault();

    // Reveal content
    content.classList.add('revealed');

    // Start music if not started
    startMusicAfterInteraction();

    // Scroll smoothly to invitation intro
    setTimeout(() => {
      const intro = $('#invitation-intro');
      if (intro) intro.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 200);

    // Trigger reveal animations in content
    setTimeout(() => {
      $$('.invitation-reveal', content).forEach((el, i) => {
        setTimeout(() => el.classList.add('shown'), i * 120);
      });
    }, 500);

    // Launch celebratory gold and emerald confetti
    if (typeof launchConfetti === 'function') {
      launchConfetti();
    }
  }

  if (btn) btn.addEventListener('click', revealAndScroll);
  if (scrollBtn) scrollBtn.addEventListener('click', revealAndScroll);
}

/* ── 4B. HERO CONTROLS & MOBILE DRAWER ─────────────────────── */
function initHeroControls() {
  const menuBtn     = $('#hero-menu-btn');
  const drawer      = $('#hero-mobile-drawer');
  const closeBtn    = $('#hero-drawer-close');
  const backdrop    = $('#hero-drawer-backdrop');
  const drawerLinks = $$('[data-drawer-link]');
  const desktopLinks= $$('.hero__desktop-nav a[data-scroll]');

  function openDrawer() {
    if (!drawer) return;
    drawer.classList.add('active');
    drawer.setAttribute('aria-hidden', 'false');
    if (menuBtn) menuBtn.setAttribute('aria-expanded', 'true');
    document.body.style.overflow = 'hidden';
  }

  function closeDrawer() {
    if (!drawer) return;
    drawer.classList.remove('active');
    drawer.setAttribute('aria-hidden', 'true');
    if (menuBtn) menuBtn.setAttribute('aria-expanded', 'false');
    document.body.style.overflow = '';
  }

  if (menuBtn)  menuBtn.addEventListener('click', openDrawer);
  if (closeBtn) closeBtn.addEventListener('click', closeDrawer);
  if (backdrop) backdrop.addEventListener('click', closeDrawer);

  drawerLinks.forEach(link => {
    link.addEventListener('click', e => {
      e.preventDefault();
      closeDrawer();
      const content = $('#invitation-content');
      if (content) content.classList.add('revealed');
      const target = $(link.getAttribute('href'));
      if (target) {
        setTimeout(() => {
          target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 300);
      }
    });
  });

  desktopLinks.forEach(link => {
    link.addEventListener('click', e => {
      e.preventDefault();
      const content = $('#invitation-content');
      if (content) content.classList.add('revealed');
      const target = $(link.getAttribute('href'));
      if (target) {
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
  });
}

/* ── 5. SCROLL REVEAL (Intersection Observer) ───────────────── */
function initScrollReveal() {
  const items = $$('.reveal');
  if (!items.length) return;

  const obs = new IntersectionObserver(
    (entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('visible');
          obs.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.12, rootMargin: '0px 0px -40px 0px' }
  );

  items.forEach(el => obs.observe(el));
}

/* ── 6. DYNAMIC GALLERY & LIGHTBOX ──────────────────────────── */
function initGallery() {
  const grid     = $('#gallery__grid');
  const lightbox = $('#lightbox');
  if (!grid || !lightbox) return;

  // Active moments list from config
  let momentsList = (weddingConfig.moments || []).slice();

  const lb_img    = $('#lb-img');
  const lb_prev   = $('#lb-prev');
  const lb_next   = $('#lb-next');
  const lb_close  = $('#lb-close');
  const lb_count  = $('#lb-count');

  let current = 0;

  function openLightbox(index) {
    if (!momentsList.length) return;
    current = index;
    showImage(current);
    lightbox.classList.add('open');
    lightbox.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    lb_close && lb_close.focus();
  }

  function closeLightbox() {
    lightbox.classList.remove('open');
    lightbox.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
    const items = $$('.gallery__item', grid);
    if (items[current]) items[current].focus();
  }

  function showImage(index) {
    if (!momentsList[index]) return;
    lb_img.src = encodeURI(momentsList[index].src);
    lb_img.alt = momentsList[index].alt || 'Linto & Femi';
    if (lb_count) lb_count.textContent = `${index + 1} / ${momentsList.length}`;
  }

  function next() {
    if (!momentsList.length) return;
    current = (current + 1) % momentsList.length;
    showImage(current);
  }

  function prev() {
    if (!momentsList.length) return;
    current = (current - 1 + momentsList.length) % momentsList.length;
    showImage(current);
  }

  function updateGridCountClass(count) {
    grid.className = grid.className.replace(/\bgallery__grid--count-\d+\b/g, '').trim();
    grid.classList.add(`gallery__grid--count-${count}`);
    grid.dataset.count = count;
  }

  function renderGallery() {
    grid.innerHTML = '';
    updateGridCountClass(momentsList.length);
    momentsList.forEach((item, i) => {
      const card = document.createElement('article');
      card.className = 'gallery__item reveal visible';
      card.setAttribute('tabindex', '0');
      card.setAttribute('role', 'button');
      card.setAttribute('aria-label', item.alt || `View photo ${i + 1}`);

      const img = document.createElement('img');
      img.src = encodeURI(item.src);
      img.alt = item.alt || `Linto & Femi — Moment ${i + 1}`;
      img.loading = 'lazy';
      img.decoding = 'async';

      const overlay = document.createElement('div');
      overlay.className = 'gallery__item-overlay';
      overlay.setAttribute('aria-hidden', 'true');
      overlay.innerHTML = `
        <span class="gallery__item-badge">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
            <circle cx="11" cy="11" r="8"></circle>
            <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
            <line x1="11" y1="8" x2="11" y2="14"></line>
            <line x1="8" y1="11" x2="14" y2="11"></line>
          </svg>
          View Moment
        </span>
      `;

      card.appendChild(img);
      card.appendChild(overlay);

      card.addEventListener('click', () => openLightbox(i));
      card.addEventListener('keydown', e => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          openLightbox(i);
        }
      });

      grid.appendChild(card);
    });
  }

  // Render gallery using exclusively photos from the project's Images/Moments/ folder
  renderGallery();

  // Dynamic automatic discovery of any additional photos in Images/Moments/:
  const candidateNames = [];
  for (let n = 1; n <= 30; n++) {
    candidateNames.push(`Image ${n}.jpeg`, `Image ${n}.jpg`, `Image ${n}.png`);
  }

  candidateNames.forEach(name => {
    const testSrc = `Images/Moments/${name}`;
    if (momentsList.some(m => m.src === testSrc)) return;

    const probe = new Image();
    probe.onload = () => {
      if (!momentsList.some(m => m.src === testSrc)) {
        momentsList.push({
          src: testSrc,
          alt: `Linto & Femi — Moment ${momentsList.length + 1}`
        });
        renderGallery();
      }
    };
    probe.src = encodeURI(testSrc);
  });

  // Dynamic discovery from Journey Before Google Drive folder if available
  const scriptUrl = window.GOOGLE_SHEETS_SCRIPT_URL || '';
  if (scriptUrl) {
    fetch(`${scriptUrl}?action=album&folderId=13ziMMYWdSc2l0HWxbnFHi8BLvnLsi6cg&album=journey_before`)
      .then(res => res.json())
      .then(data => {
        if (data && data.status === 'success' && data.folderId === '13ziMMYWdSc2l0HWxbnFHi8BLvnLsi6cg' && Array.isArray(data.images) && data.images.length > 0) {
          data.images.forEach(img => {
            const driveThumb = img.thumbnailUrl || `https://lh3.googleusercontent.com/d/${img.id}=w800`;
            if (!momentsList.some(m => m.src === driveThumb || m.id === img.id)) {
              momentsList.push({
                id: img.id,
                src: driveThumb,
                alt: img.name || 'Linto & Femi — Journey Before'
              });
            }
          });
          renderGallery();
        }
      })
      .catch(() => {});
  }

  // Lightbox controls
  lb_prev  && lb_prev.addEventListener('click', prev);
  lb_next  && lb_next.addEventListener('click', next);
  lb_close && lb_close.addEventListener('click', closeLightbox);

  lightbox.addEventListener('click', e => {
    if (e.target === lightbox) closeLightbox();
  });

  document.addEventListener('keydown', e => {
    if (!lightbox.classList.contains('open')) return;
    if (e.key === 'Escape')      closeLightbox();
    if (e.key === 'ArrowRight')  next();
    if (e.key === 'ArrowLeft')   prev();
  });

  // Touch/swipe
  let touchStartX = 0;
  lightbox.addEventListener('touchstart', e => {
    touchStartX = e.changedTouches[0].screenX;
  }, { passive: true });
  lightbox.addEventListener('touchend', e => {
    const dx = e.changedTouches[0].screenX - touchStartX;
    if (Math.abs(dx) > 50) dx < 0 ? next() : prev();
  }, { passive: true });
}

/* ── 7. GOOGLE CALENDAR INTEGRATION (All signed-in Gmail accounts) ── */
function buildGoogleCalendarUrl(title, dateStr, startTime, endTime, location, description) {
  let startStr, endStr;

  if (startTime) {
    const [sh, sm] = startTime.split(':').map(Number);
    // Construct local Date in IST (UTC+05:30) and convert to UTC for Google Calendar
    const sDate = new Date(`${dateStr}T${String(sh).padStart(2, '0')}:${String(sm).padStart(2, '0')}:00+05:30`);
    startStr = sDate.toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';

    if (endTime) {
      const [eh, em] = endTime.split(':').map(Number);
      const eDate = new Date(`${dateStr}T${String(eh).padStart(2, '0')}:${String(em).padStart(2, '0')}:00+05:30`);
      endStr = eDate.toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
    } else {
      const eDate = new Date(sDate.getTime() + 2 * 3600000);
      endStr = eDate.toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
    }
  } else {
    const cleanDate = dateStr.replace(/-/g, '');
    const d = new Date(dateStr);
    d.setDate(d.getDate() + 1);
    const nextDate = d.toISOString().slice(0, 10).replace(/-/g, '');
    startStr = cleanDate;
    endStr = nextDate;
  }

  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: title,
    dates: `${startStr}/${endStr}`,
    details: description,
    location: location
  });

  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

function initCalendarButtons() {
  const btnCeremony  = $('#btn-cal-ceremony');
  const btnReception = $('#btn-cal-reception');

  const ceremonyUrl = buildGoogleCalendarUrl(
    `Holy Matrimony — ${weddingConfig.groom} & ${weddingConfig.bride}`,
    weddingConfig.weddingDate,
    weddingConfig.ceremonyTime,
    weddingConfig.ceremonyEndTime,
    weddingConfig.weddingVenue,
    `Wedding Ceremony of ${weddingConfig.groom} & ${weddingConfig.bride}.\n\nDate: ${weddingConfig.weddingDateDisplay}\nTime: 11:00 AM IST\nVenue: ${weddingConfig.weddingVenue}\nLocation map: https://maps.google.com/?q=St+Mary's+Church+Chittissery+Thrissur\n\nReception to follow at Jubilee Memorial Parish Hall, Chittissery.`
  );

  const receptionUrl = buildGoogleCalendarUrl(
    `Wedding Reception — ${weddingConfig.groom} & ${weddingConfig.bride}`,
    weddingConfig.weddingDate,
    weddingConfig.receptionTime,
    weddingConfig.receptionEndTime,
    weddingConfig.receptionVenue,
    `Wedding Reception (Lunch & Celebration) of ${weddingConfig.groom} & ${weddingConfig.bride}.\n\nDate: ${weddingConfig.weddingDateDisplay}\nTime: 12:30 PM IST onwards\nVenue: ${weddingConfig.receptionVenue}\nLocation map: https://maps.google.com/?q=Jubilee+Memorial+Parish+Hall+Chittissery+Thrissur`
  );

  if (btnCeremony) {
    btnCeremony.href = ceremonyUrl;
    btnCeremony.target = '_blank';
    btnCeremony.rel = 'noopener noreferrer';
  }

  if (btnReception) {
    btnReception.href = receptionUrl;
    btnReception.target = '_blank';
    btnReception.rel = 'noopener noreferrer';
  }
}

/* ── 8. FLOATING PARTICLES (subtle, in footer) ───────────────── */
function initParticles() {
  const wrap = $('#particles');
  if (!wrap) return;

  const count = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 12;

  for (let i = 0; i < count; i++) {
    const p = document.createElement('div');
    p.className = 'particle';

    const size     = Math.random() * 3 + 1.5;
    const left     = Math.random() * 100;
    const delay    = Math.random() * 8;
    const duration = Math.random() * 8 + 6;
    const bottom   = Math.random() * 60;

    p.style.cssText = `
      width: ${size}px;
      height: ${size}px;
      left: ${left}%;
      bottom: ${bottom}%;
      animation-delay: ${delay}s;
      animation-duration: ${duration}s;
      opacity: 0;
    `;

    wrap.appendChild(p);
  }
}

/* ── 9. LAZY IMAGES ─────────────────────────────────────────── */
function initLazyImages() {
  const imgs = $$('img[loading="lazy"]');
  if (!imgs.length) return;

  if ('IntersectionObserver' in window) {
    const obs = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          const img = entry.target;
          if (img.dataset.src) {
            img.src = img.dataset.src;
            img.removeAttribute('data-src');
          }
          obs.unobserve(img);
        }
      });
    }, { rootMargin: '200px' });

    imgs.forEach(img => obs.observe(img));
  }
}

/* ── 10. CELEBRATION MODALS (Physical Cards & Greetings) ─────── */
function initModals() {
  const invModal   = $('#invitation-modal');
  const openInvBtn = $('#btn-open-card-modal');
  const closeInvBtn= $('#close-card-modal');

  const starModal = $('#light-star-modal') || $('#greetings-modal');
  const openStarBtn = $('#btn-open-sky-form');
  const openGreetBtn = $('#btn-open-greetings-modal');
  const closeStarBtn= $('#close-star-modal') || $('#close-greetings-modal');

  function openModal(modal) {
    if (!modal) return;
    modal.classList.add('open');
    modal.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
  }

  function closeModal(modal) {
    if (!modal) return;
    modal.classList.remove('open');
    modal.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
  }

  // Invitation Modal
  if (openInvBtn && invModal) {
    openInvBtn.addEventListener('click', () => {
      openModal(invModal);
      scanFormalInvitationCards();
    });
  }
  if (closeInvBtn && invModal) {
    closeInvBtn.addEventListener('click', () => closeModal(invModal));
  }
  if (invModal) {
    invModal.addEventListener('click', e => {
      if (e.target === invModal) closeModal(invModal);
    });
  }

  // Initial card scan
  scanFormalInvitationCards();

  // Tabs inside Invitation Modal
  const modalTabs = $$('.modal-tab', invModal);
  modalTabs.forEach(tab => {
    tab.addEventListener('click', () => {
      modalTabs.forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      const targetId = `tab-${tab.dataset.tab}`;
      $$('.modal-tab-pane', invModal).forEach(pane => {
        pane.classList.toggle('active', pane.id === targetId);
      });
    });
  });

  // Light Star / Blessing Modal Open
  if (openStarBtn && starModal) {
    openStarBtn.addEventListener('click', () => openModal(starModal));
  }
  if (openGreetBtn && starModal) {
    openGreetBtn.addEventListener('click', () => openModal(starModal));
  }
  if (closeStarBtn && starModal) {
    closeStarBtn.addEventListener('click', () => closeModal(starModal));
  }
  if (starModal) {
    starModal.addEventListener('click', e => {
      if (e.target === starModal) closeModal(starModal);
    });
  }

  // View in Sky button from success state
  const viewSkyBtn = $('#btn-view-star-sky') || $('#btn-view-on-wall');
  if (viewSkyBtn && starModal) {
    viewSkyBtn.addEventListener('click', () => {
      closeModal(starModal);
      const skySec = $('#sky-of-blessings');
      if (skySec) skySec.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  }

  // Global Escape key
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
      closeModal(invModal);
      closeModal(starModal);
      if (typeof closeSkyStarPopover === 'function') closeSkyStarPopover();
    }
  });
}

/* ── 10.5 DYNAMIC FORMAL INVITATION CARDS SCANNER ──────────────── */
async function scanFormalInvitationCards() {
  const weddingUploadedContainer = document.getElementById('uploaded-card-wedding');
  const weddingDigitalCard = document.getElementById('digital-card-wedding');
  const weddingHint = document.getElementById('hint-card-wedding');

  const engagementUploadedContainer = document.getElementById('uploaded-card-engagement');
  const engagementDigitalCard = document.getElementById('digital-card-engagement');
  const engagementHint = document.getElementById('hint-card-engagement');

  if (!weddingUploadedContainer || !engagementUploadedContainer) return;

  const folders = ['Images/Formal Invitation Cards/', 'Formal Invitation Cards/'];
  let scannedImages = [];

  // 1. Try directory listing via fetch
  for (const folder of folders) {
    try {
      const res = await fetch(folder);
      if (res.ok) {
        const text = await res.text();
        const parser = new DOMParser();
        const doc = parser.parseFromString(text, 'text/html');
        const links = Array.from(doc.querySelectorAll('a'));
        for (const a of links) {
          const href = a.getAttribute('href');
          if (href && /\.(jpg|jpeg|png|webp|gif|svg)$/i.test(href)) {
            const cleanName = href.split('/').pop();
            const fullPath = folder + cleanName;
            if (!scannedImages.includes(fullPath)) {
              scannedImages.push(fullPath);
            }
          }
        }
      }
    } catch (e) {
      // Fallback to file candidates
    }
  }

  // 2. Candidate filenames if directory listing is not available
  if (scannedImages.length === 0) {
    const candidateFiles = [
      'wedding.jpg', 'wedding.jpeg', 'wedding.png', 'wedding.webp',
      'engagement.jpg', 'engagement.jpeg', 'engagement.png', 'engagement.webp',
      'card1.jpg', 'card1.jpeg', 'card1.png', 'card1.webp',
      'card2.jpg', 'card2.jpeg', 'card2.png', 'card2.webp',
      'card.jpg', 'card.jpeg', 'card.png', 'card.webp',
      'invitation.jpg', 'invitation.jpeg', 'invitation.png',
      'Image 1.jpeg', 'Image 1.jpg', 'Image 1.png',
      'Image 2.jpeg', 'Image 2.jpg', 'Image 2.png',
      '1.jpg', '1.jpeg', '1.png', '2.jpg', '2.jpeg', '2.png'
    ];

    const probeImage = (url) => new Promise(resolve => {
      const img = new Image();
      img.onload = () => resolve(url);
      img.onerror = () => resolve(null);
      img.src = url;
    });

    const probePromises = [];
    for (const folder of folders) {
      for (const file of candidateFiles) {
        probePromises.push(probeImage(folder + file));
      }
    }
    const results = await Promise.all(probePromises);
    scannedImages = [...new Set(results.filter(Boolean))];
  }

  // Determine images for Wedding & Engagement
  let weddingImg = null;
  let engagementImg = null;

  if (scannedImages.length > 0) {
    for (const imgUrl of scannedImages) {
      const lower = imgUrl.toLowerCase();
      if ((lower.includes('wedding') || lower.includes('marriage') || lower.includes('card1') || lower.includes('1.')) && !weddingImg) {
        weddingImg = imgUrl;
      } else if ((lower.includes('engagement') || lower.includes('betrothal') || lower.includes('card2') || lower.includes('2.')) && !engagementImg) {
        engagementImg = imgUrl;
      }
    }
    if (!weddingImg && scannedImages[0]) weddingImg = scannedImages[0];
    if (!engagementImg && scannedImages[1]) engagementImg = scannedImages[1];
  }

  // Render Wedding Tab
  if (weddingImg) {
    weddingUploadedContainer.innerHTML = `<img src="${weddingImg}" alt="Physical Wedding Invitation Card" class="uploaded-card-img" />`;
    weddingUploadedContainer.style.display = 'flex';
    if (weddingDigitalCard) weddingDigitalCard.style.display = 'none';
    if (weddingHint) weddingHint.textContent = 'Physical wedding invitation card from uploaded folder.';
  } else {
    weddingUploadedContainer.style.display = 'none';
    if (weddingDigitalCard) weddingDigitalCard.style.display = 'block';
    if (weddingHint) weddingHint.textContent = 'Physical printed card keepsake preview.';
  }

  // Render Engagement Tab
  if (engagementImg) {
    engagementUploadedContainer.innerHTML = `<img src="${engagementImg}" alt="Physical Engagement Invitation Card" class="uploaded-card-img" />`;
    engagementUploadedContainer.style.display = 'flex';
    if (engagementDigitalCard) engagementDigitalCard.style.display = 'none';
    if (engagementHint) engagementHint.textContent = 'Physical engagement invitation card from uploaded folder.';
  } else {
    engagementUploadedContainer.style.display = 'none';
    if (engagementDigitalCard) engagementDigitalCard.style.display = 'block';
    if (engagementHint) engagementHint.textContent = 'Physical printed card keepsake preview.';
  }
}

/* ── 11. SKY OF BLESSINGS (CELESTIAL STARLIT GUESTBOOK) ─────── */

let allBlessings = [];
let activeStarPopover = null;

function initSkyOfBlessings() {
  const skyViewport = $('#sky-viewport');
  if (!skyViewport) return;

  initSkyAmbientCanvas();
  loadSkyBlessingsData();
  setupSkyForm();
  setupSkyPopover();
  setupSkyDownload();
  initSkyCounterObserver();
}

/**
 * Ambient background starlight canvas (decorative non-blessing stars)
 */
/**
 * Ambient background starlight canvas (decorative non-blessing stars)
 * Features:
 * - High-DPI (Retina) crystal-clear rendering
 * - Multi-frequency realistic atmospheric twinkling (scintillation)
 * - Ultra-slow cinematic celestial drift across the sky vault
 * - Delicate stardust micro-motes floating gracefully
 * - Viewport visibility observer to pause animation when offscreen
 * - Respects prefers-reduced-motion
 */
function initSkyAmbientCanvas() {
  const canvas = $('#sky-ambient-canvas');
  const skySection = $('#sky-of-blessings');
  if (!canvas) return;

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  let animationId = null;
  let isVisible = true;
  let width = 0;
  let height = 0;
  let lastTime = 0;

  const prefersReducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function resize() {
    const parent = canvas.parentElement || skySection;
    width = parent ? parent.clientWidth : window.innerWidth;
    height = parent ? parent.clientHeight : 600;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  resize();
  window.addEventListener('resize', resize);

  // Generate realistic celestial star population (140 stars across upper sky)
  const ambientStars = [];
  const starCount = 140;

  for (let i = 0; i < starCount; i++) {
    // 70% micro-stars, 25% small stars, 5% prominent stars
    const rTier = Math.random();
    let radius = 0.5;
    if (rTier < 0.70) {
      radius = Math.random() * 0.35 + 0.35; // 0.35 - 0.70px (tiny realistic pinpricks)
    } else if (rTier < 0.95) {
      radius = Math.random() * 0.35 + 0.70; // 0.70 - 1.05px
    } else {
      radius = Math.random() * 0.30 + 1.10; // 1.10 - 1.40px (soft prominent starlight)
    }

    // Stellar spectral colors
    const cTier = Math.random();
    let baseColor = '255, 255, 255'; // Diamond white
    if (cTier < 0.25) {
      baseColor = '232, 244, 255'; // Stellar blue-white
    } else if (cTier < 0.50) {
      baseColor = '255, 248, 230'; // Stellar warm ivory
    } else if (cTier < 0.75) {
      baseColor = '255, 228, 160'; // Soft starlight gold
    }

    const baseAlpha = Math.random() * 0.45 + 0.25;
    const speed = Math.random() * 0.014 + 0.005;

    ambientStars.push({
      x: Math.random(),
      // Strictly in upper sky (2% – 32%), never in lake, couple, or church
      y: Math.random() * 0.30 + 0.02,
      radius: radius,
      baseAlpha: baseAlpha,
      twinkleAmp: Math.random() * 0.32 + 0.16,
      speed: speed,
      harmonicSpeed: speed * (1.618 + Math.random() * 0.5),
      phase: Math.random() * Math.PI * 2,
      phase2: Math.random() * Math.PI * 2,
      baseColor: baseColor,
      hasDiffraction: radius > 1.15,
      // Slow majestic celestial drift: fraction of screen per second
      driftX: prefersReducedMotion ? 0 : (Math.random() * 0.000007 + 0.000003)
    });
  }

  // Ethereal stardust micro-particles (18 tiny dust motes floating gently)
  const stardustMotes = [];
  if (!prefersReducedMotion) {
    for (let j = 0; j < 18; j++) {
      stardustMotes.push({
        x: Math.random(),
        y: Math.random() * 0.28 + 0.03,
        radius: Math.random() * 0.4 + 0.25,
        alpha: Math.random() * 0.35 + 0.15,
        driftSpeedX: (Math.random() - 0.5) * 0.000012,
        floatFreq: Math.random() * 0.0015 + 0.0008,
        floatAmp: Math.random() * 0.00025 + 0.0001,
        phase: Math.random() * Math.PI * 2
      });
    }
  }

  function render(time) {
    if (!isVisible) return;

    if (!lastTime) lastTime = time;
    const dt = Math.min((time - lastTime), 100);
    lastTime = time;

    ctx.clearRect(0, 0, width, height);
    const t = time * 0.001;

    // 1. Render ambient stars with non-linear multi-frequency scintillation
    for (let i = 0; i < ambientStars.length; i++) {
      const s = ambientStars[i];

      // Subtle celestial drift
      if (!prefersReducedMotion) {
        s.x = (s.x + s.driftX * (dt / 16.6)) % 1;
      }

      const wave1 = Math.sin(t * s.speed * 60 + s.phase);
      const wave2 = Math.sin(t * s.harmonicSpeed * 60 + s.phase2);
      const twinkle = wave1 * 0.7 + wave2 * 0.3;
      const alpha = prefersReducedMotion
        ? s.baseAlpha
        : Math.max(0.12, Math.min(0.96, s.baseAlpha + twinkle * s.twinkleAmp));

      const px = s.x * width;
      const py = s.y * height;

      // Soft diffraction aura for prominent stars
      if (s.hasDiffraction) {
        const glowRadius = s.radius * 2.8;
        const grad = ctx.createRadialGradient(px, py, 0, px, py, glowRadius);
        grad.addColorStop(0, `rgba(${s.baseColor}, ${alpha * 0.45})`);
        grad.addColorStop(0.5, `rgba(255, 216, 117, ${alpha * 0.15})`);
        grad.addColorStop(1, 'rgba(255, 216, 117, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(px, py, glowRadius, 0, Math.PI * 2);
        ctx.fill();
      }

      // Pinpoint star core
      ctx.beginPath();
      ctx.arc(px, py, s.radius, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(${s.baseColor}, ${alpha})`;
      ctx.fill();
    }

    // 2. Render subtle ethereal stardust motes
    for (let j = 0; j < stardustMotes.length; j++) {
      const m = stardustMotes[j];
      m.x = (m.x + m.driftSpeedX * (dt / 16.6) + 1) % 1;
      const curY = m.y + Math.sin(time * m.floatFreq + m.phase) * m.floatAmp;
      const mAlpha = Math.max(0.08, Math.min(0.5, m.alpha + Math.sin(time * 0.001 + m.phase) * 0.15));

      ctx.beginPath();
      ctx.arc(m.x * width, curY * height, m.radius, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255, 235, 175, ${mAlpha})`;
      ctx.fill();
    }

    animationId = requestAnimationFrame(render);
  }

  // IntersectionObserver to pause loop when user scrolls away
  if (skySection && 'IntersectionObserver' in window) {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          if (!isVisible) {
            isVisible = true;
            lastTime = performance.now();
            animationId = requestAnimationFrame(render);
          }
        } else {
          isVisible = false;
          if (animationId) {
            cancelAnimationFrame(animationId);
            animationId = null;
          }
        }
      });
    }, { threshold: 0.05 });
    observer.observe(skySection);
  }

  animationId = requestAnimationFrame(render);
}

/**
 * Load blessings from LocalStorage + Google Sheet CSV (1:1 Google Sheet Sync + Instant Local Cache)
 */
function loadSkyBlessingsData() {
  // 1. Immediately render local blessings on load
  try {
    const local = JSON.parse(localStorage.getItem('wedding_blessings_sky') || '[]');
    if (Array.isArray(local) && local.length > 0) {
      allBlessings = local;
      renderSkyStars(allBlessings);
      updateSkyCounter();
    }
  } catch (_) {}

  const scriptUrl = window.GOOGLE_SHEETS_SCRIPT_URL || '';
  const csvEndpoint = 'https://docs.google.com/spreadsheets/d/19TFYKdVRnqmQjT_R7n5rOukO1MdpIDj3mjsM3Plu0O0/export?format=csv&gid=0';

  if (scriptUrl) {
    fetch(`${scriptUrl}?action=wishes`)
      .then(res => res.json())
      .then(data => {
        if (data && data.wishes && Array.isArray(data.wishes)) {
          combineAndRenderSkyBlessings(data.wishes);
        } else {
          loadFromCsvAndCombine(csvEndpoint);
        }
      })
      .catch(() => {
        loadFromCsvAndCombine(csvEndpoint);
      });
  } else {
    loadFromCsvAndCombine(csvEndpoint);
  }
}

function loadFromCsvAndCombine(endpoint) {
  if (!endpoint) {
    combineAndRenderSkyBlessings([]);
    return;
  }
  fetch(endpoint)
    .then(res => res.text())
    .then(csv => {
      const remoteWishes = parseGoogleSheetSkyCSV(csv);
      combineAndRenderSkyBlessings(remoteWishes);
    })
    .catch(() => {
      combineAndRenderSkyBlessings([]);
    });
}

function parseGoogleSheetSkyCSV(csvText) {
  if (!csvText || typeof csvText !== 'string') return [];
  const lines = csvText.split(/\r?\n/).filter(line => line.trim().length > 0);
  if (lines.length <= 1) return [];

  const wishes = [];
  for (let i = 1; i < lines.length; i++) {
    const parts = parseCSVLine(lines[i]);
    if (parts.length >= 2) {
      const name = parts[0].trim();
      const message = parts[1].trim();
      const category = parts[2] ? parts[2].trim() : 'Blessing';
      const showName = parts[3] ? parts[3].trim() !== 'No' : true;
      const timestamp = parts[4] ? parts[4].trim() : 'Blessing Star';

      if (name && message) {
        wishes.push({
          id: 'sheet-' + i,
          name: name,
          message: message,
          category: category,
          showName: showName,
          date: timestamp
        });
      }
    }
  }
  return wishes;
}

function parseCSVLine(text) {
  const result = [];
  let cur = '';
  let inQuotes = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (c === '"') {
      inQuotes = !inQuotes;
    } else if (c === ',' && !inQuotes) {
      result.push(cur);
      cur = '';
    } else {
      cur += c;
    }
  }
  result.push(cur);
  return result;
}

function combineAndRenderSkyBlessings(remote) {
  const combined = [];
  const seen = new Set();

  function addWish(w) {
    if (!w || !w.name || !w.message) return;
    const key = `${w.name.trim()}___${w.message.trim()}`.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      combined.push(w);
    }
  }

  // Local additions first
  try {
    const local = JSON.parse(localStorage.getItem('wedding_blessings_sky') || '[]');
    if (Array.isArray(local)) {
      local.forEach(addWish);
    }
  } catch (_) {}

  // Remote Google Sheet records in descending order
  (remote || []).slice().reverse().forEach(addWish);

  allBlessings = combined;
  renderSkyStars(allBlessings);
  updateSkyCounter();
}

/**
 * Deterministic Organic Coordinate Generator
 * Positions stars strictly across the upper starry night sky.
 * The background image (center bottom) has sky in roughly the top 30% of the section.
 * Y is clamped to 4%–26% to stay well within the starry sky area on all screen sizes.
 */
function getDeterministicSkyPosition(seedStr, index, totalCount) {
  let hash = 0;
  for (let i = 0; i < seedStr.length; i++) {
    hash = ((hash << 5) - hash) + seedStr.charCodeAt(i);
    hash |= 0;
  }
  const absHash = Math.abs(hash);

  const phi = 0.618033988749895;
  const randX = ((absHash % 1000) / 1000 + (index + 1) * phi) % 1;
  const randY = (((absHash >> 3) % 1000) / 1000 + (index + 1) * phi * 1.618) % 1;

  // 4 celestial zones spread across the starry sky, all in the upper band
  const zone = index % 4;
  let posX = 0;
  let posY = 0;

  if (zone === 0) {
    // Upper-left: open starry night sky above the misty lake
    posX = 6 + randX * 26;    // 6% – 32%
    posY = 6 + randY * 16;    // 6% – 22%
  } else if (zone === 1) {
    // Upper-right: Milky Way band above the church steeple
    posX = 62 + randX * 26;   // 62% – 88%
    posY = 4 + randY * 18;    // 4% – 22%
  } else if (zone === 2) {
    // Celestial zenith: deep cosmic sky above the title area
    posX = 18 + randX * 64;   // 18% – 82%
    posY = 4 + randY * 10;    // 4% – 14%
  } else {
    // Mid-upper flanks beside the title
    posX = (randX > 0.5)
      ? 8 + (randX - 0.5) * 2 * 20    // 8% – 28%
      : 68 + randX * 2 * 18;          // 68% – 86%
    posY = 14 + randY * 12;           // 14% – 26%
  }

  // Hard clamp: strictly keep within the upper starry sky band
  posX = Number(Math.max(5, Math.min(93, posX)).toFixed(1));
  posY = Number(Math.max(4, Math.min(26, posY)).toFixed(1));

  return { x: posX, y: posY };
}

/**
 * Render all blessing stars in the sky in descending order (latest first)
 */
function renderSkyStars(blessings) {
  const layer = $('#sky-stars-layer');
  const emptyPrompt = $('#sky-empty-prompt');
  if (!layer) return;

  layer.innerHTML = '';

  if (blessings.length === 0) {
    if (emptyPrompt) emptyPrompt.style.display = 'block';
    return;
  } else {
    if (emptyPrompt) emptyPrompt.style.display = 'none';
  }

  blessings.forEach((wish, idx) => {
    const starEl = createSkyStarElement(wish, idx, blessings.length);
    layer.appendChild(starEl);
  });
}

function createSkyStarElement(wish, index, total) {
  const seedKey = `${wish.id || index}_${wish.name}_${wish.message}`;
  const pos = getDeterministicSkyPosition(seedKey, index, total);

  const starBtn = document.createElement('button');
  const isLatest = index === 0;
  starBtn.className = `sky-star ${isLatest ? 'sky-star--latest' : ''}`;
  starBtn.style.left = `${pos.x}%`;
  starBtn.style.top = `${pos.y}%`;
  starBtn.setAttribute('type', 'button');
  
  const displayName = wish.showName !== false && wish.showName !== 'No' ? wish.name : 'Well-Wisher';
  starBtn.setAttribute('aria-label', `Star blessing from ${displayName}${isLatest ? ' (Latest Wish)' : ''}`);
  starBtn.setAttribute('title', `Blessing from ${displayName} — Click to read`);

  // Refined, delicate star sizes: realistic yet clickable
  const starSize = isLatest ? 10.5 : (7.5 + (index % 3) * 0.9);
  
  // Staggered organic breathing durations & phase offsets so no stars pulse in lockstep
  const breatheDur = (3.6 + ((index * 7) % 20) * 0.12).toFixed(2); // 3.6s to 5.9s
  const animDelay = ((index * 0.618) % 4.2).toFixed(2); // Golden ratio staggered offset

  starBtn.innerHTML = `
    <div class="star-glow-aura" style="animation-duration: ${breatheDur}s; animation-delay: -${animDelay}s;"></div>
    <svg class="star-svg-shape" viewBox="0 0 24 24" style="width: ${starSize}px; height: ${starSize}px; animation-duration: ${breatheDur}s; animation-delay: -${animDelay}s;">
      <!-- 8-Pointed Radiant Celestial Star -->
      <path d="M12,0 L13.8,9.2 L23,11 L13.8,12.8 L12,22 L10.2,12.8 L1,11 L10.2,9.2 Z" fill="url(#starGoldGrad)"/>
      <path d="M12,3.2 L13.2,9.6 L19.8,11 L13.2,12.4 L12,18.8 L10.8,12.4 L4.2,11 L10.8,9.6 Z" fill="#ffffff" opacity="0.95"/>
      <circle cx="12" cy="11" r="2.2" fill="#ffffff"/>
    </svg>
    <div class="star-core-dot"></div>
  `;

  starBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    openSkyStarPopover(wish, starBtn, pos);
  });

  return starBtn;
}

/**
 * Open Floating Popover Card for a selected star
 */
function openSkyStarPopover(wish, starEl, pos) {
  const popover = $('#sky-star-popover');
  const viewport = $('#sky-viewport');
  const starsLayer = $('#sky-stars-layer');
  if (!popover || !viewport) return;

  // Dim surrounding stars
  if (starsLayer) starsLayer.classList.add('sky-stars-dimmed');
  $$('.sky-star').forEach(s => s.classList.remove('active'));
  starEl.classList.add('active');

  const displayName = wish.showName !== false && wish.showName !== 'No' ? wish.name : 'A Well-Wisher';
  const nameEl = $('#sky-popover-name');
  const msgEl = $('#sky-popover-msg');
  const dateEl = $('#sky-popover-date');

  if (nameEl) nameEl.textContent = displayName;
  if (msgEl) msgEl.textContent = `“${wish.message}”`;
  if (dateEl) dateEl.textContent = wish.date || 'Blessing in Sky';

  popover.style.display = 'block';
  popover.setAttribute('aria-hidden', 'false');

  // Calculate popover positioning within the full panoramic sky section
  const vWidth = viewport.clientWidth;
  const vHeight = viewport.clientHeight;
  const popoverWidth = Math.min(340, vWidth - 32);

  let leftPx = (pos.x / 100) * vWidth;
  let topPx = (pos.y / 100) * vHeight;

  // On desktop/tablet: stars are always in the upper 26%, so always anchor popover BELOW the star
  if (vWidth > 600) {
    topPx = topPx + 32;
    leftPx = Math.max(popoverWidth / 2 + 16, Math.min(vWidth - popoverWidth / 2 - 16, leftPx));
    popover.style.left = `${leftPx}px`;
    popover.style.top = `${topPx}px`;
    popover.style.transform = 'translateX(-50%)';
  } else {
    // On mobile: center cleanly inside the sky viewport
    popover.style.left = '50%';
    popover.style.top = '50%';
    popover.style.bottom = 'auto';
    popover.style.transform = 'translate(-50%, -50%)';
  }

  activeStarPopover = starEl;
}

function closeSkyStarPopover() {
  const popover = $('#sky-star-popover');
  const starsLayer = $('#sky-stars-layer');
  if (popover) {
    popover.style.display = 'none';
    popover.setAttribute('aria-hidden', 'true');
  }
  if (starsLayer) {
    starsLayer.classList.remove('sky-stars-dimmed');
  }
  $$('.sky-star').forEach(s => s.classList.remove('active'));
  activeStarPopover = null;
}

function setupSkyPopover() {
  const closeBtn = $('#sky-popover-close');
  if (closeBtn) {
    closeBtn.addEventListener('click', closeSkyStarPopover);
  }

  // Click outside to close popover
  document.addEventListener('click', (e) => {
    const popover = $('#sky-star-popover');
    if (popover && popover.style.display !== 'none') {
      if (!popover.contains(e.target) && !e.target.closest('.sky-star')) {
        closeSkyStarPopover();
      }
    }
  });
}

/**
 * Setup Sky of Blessings Frame Download Handler (for Framing)
 * Uses high-fidelity Canvas 2D engine to guarantee 100% reliable capture of
 * the backdrop, glowing celestial stars, title, blessings pill, and CTA button.
 */
function setupSkyDownload() {
  const downloadBtn = $('#btn-download-sky-frame');
  if (!downloadBtn) return;

  downloadBtn.addEventListener('click', async () => {
    const skySection = $('#sky-of-blessings');
    if (!skySection) return;

    const origContent = downloadBtn.innerHTML;
    downloadBtn.disabled = true;
    downloadBtn.style.opacity = '0.75';
    downloadBtn.innerHTML = `
      <span style="display:inline-block; width:14px; height:14px; border:2px solid currentColor; border-right-color:transparent; border-radius:50%; animation:skySpin 0.75s linear infinite;"></span>
      <span>Capturing Frame...</span>
    `;

    showSkyToast('Preparing your high-resolution frame image... ✨');

    try {
      if (typeof closeSkyStarPopover === 'function') {
        closeSkyStarPopover();
      }

      if (document.fonts && document.fonts.ready) {
        try { await document.fonts.ready; } catch(e) {}
      }

      // 1. Create Ultra-HD Canvas (1920x1072 matching section / photo aspect ratio 1.79)
      const canvas = document.createElement('canvas');
      const W = 1920;
      const H = 1072;
      canvas.width = W;
      canvas.height = H;
      const ctx = canvas.getContext('2d');

      // 2. Load and draw backdrop image
      const bgImg = new Image();
      bgImg.crossOrigin = 'anonymous';
      bgImg.src = 'Images/sky-couple-left.jpg';
      await new Promise((resolve, reject) => {
        bgImg.onload = resolve;
        bgImg.onerror = reject;
      });
      ctx.drawImage(bgImg, 0, 0, W, H);

      // 3. Collect active stars from DOM or global data
      const starElements = document.querySelectorAll('#sky-stars-layer .sky-star');
      let starsData = [];
      if (starElements.length > 0) {
        starElements.forEach((el, idx) => {
          starsData.push({
            x: parseFloat(el.style.left || '0'),
            y: parseFloat(el.style.top || '0'),
            isLatest: idx === 0
          });
        });
      } else if (typeof skyBlessings !== 'undefined' && Array.isArray(skyBlessings) && skyBlessings.length > 0) {
        skyBlessings.forEach((wish, idx) => {
          const seedKey = `${wish.id || idx}_${wish.name}_${wish.message}`;
          const pos = getDeterministicSkyPosition(seedKey, idx, skyBlessings.length);
          starsData.push({
            x: pos.x,
            y: pos.y,
            isLatest: idx === 0
          });
        });
      } else {
        // Fallback default coordinates for 4 blessing stars
        starsData = [
          { x: 18.5, y: 7.2, isLatest: true },
          { x: 49.8, y: 12.0, isLatest: false },
          { x: 60.8, y: 14.6, isLatest: false },
          { x: 78.4, y: 21.0, isLatest: false }
        ];
      }

      // Draw all blessing stars
      starsData.forEach((st, idx) => {
        const sx = (st.x / 100) * W;
        const sy = (st.y / 100) * H;
        const isLatest = st.isLatest;
        const outerR = isLatest ? 16 : (11 + (idx % 3) * 1.5);
        const innerR = outerR * 0.26;

        // Radiant star aura glow
        const radGlow = ctx.createRadialGradient(sx, sy, 0, sx, sy, outerR * 2.2);
        radGlow.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
        radGlow.addColorStop(0.25, 'rgba(255, 235, 150, 0.65)');
        radGlow.addColorStop(0.55, 'rgba(255, 216, 117, 0.28)');
        radGlow.addColorStop(1, 'rgba(255, 216, 117, 0)');
        ctx.fillStyle = radGlow;
        ctx.beginPath();
        ctx.arc(sx, sy, outerR * 2.2, 0, Math.PI * 2);
        ctx.fill();

        // 8-Pointed Celestial Radiant Star
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(sx, sy - outerR);
        ctx.lineTo(sx + innerR * 0.5, sy - innerR * 0.5);
        ctx.lineTo(sx + outerR, sy);
        ctx.lineTo(sx + innerR * 0.5, sy + innerR * 0.5);
        ctx.lineTo(sx, sy + outerR);
        ctx.lineTo(sx - innerR * 0.5, sy + innerR * 0.5);
        ctx.lineTo(sx - outerR, sy);
        ctx.lineTo(sx - innerR * 0.5, sy - innerR * 0.5);
        ctx.closePath();

        const starGrad = ctx.createLinearGradient(sx - outerR, sy - outerR, sx + outerR, sy + outerR);
        starGrad.addColorStop(0, '#ffffff');
        starGrad.addColorStop(0.35, '#fff2bd');
        starGrad.addColorStop(0.7, '#ffd875');
        starGrad.addColorStop(1, '#caa359');
        ctx.fillStyle = starGrad;
        ctx.shadowColor = 'rgba(255, 216, 117, 0.9)';
        ctx.shadowBlur = 10;
        ctx.fill();

        // Diagonal secondary rays (45 deg)
        const diagR = outerR * 0.54;
        const diagInner = innerR * 0.42;
        ctx.beginPath();
        for (let i = 0; i < 4; i++) {
          const ang = (Math.PI / 4) + (i * Math.PI / 2);
          const tipX = sx + Math.cos(ang) * diagR;
          const tipY = sy + Math.sin(ang) * diagR;
          const leftA = ang - Math.PI / 4;
          const rightA = ang + Math.PI / 4;
          ctx.moveTo(sx + Math.cos(leftA) * diagInner, sy + Math.sin(leftA) * diagInner);
          ctx.lineTo(tipX, tipY);
          ctx.lineTo(sx + Math.cos(rightA) * diagInner, sy + Math.sin(rightA) * diagInner);
        }
        ctx.fillStyle = '#fff6d4';
        ctx.fill();

        // Bright white center core
        ctx.beginPath();
        ctx.arc(sx, sy, innerR * 0.65, 0, Math.PI * 2);
        ctx.fillStyle = '#ffffff';
        ctx.shadowColor = '#ffffff';
        ctx.shadowBlur = 6;
        ctx.fill();
        ctx.restore();
      });

      // 4. Central Floating Header & Title
      const centerX = W / 2;

      // Top glowing star crest
      ctx.save();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '36px "Playfair Display", Georgia, serif';
      ctx.fillStyle = '#ffd875';
      ctx.shadowColor = 'rgba(255, 216, 117, 0.95)';
      ctx.shadowBlur = 18;
      ctx.fillText('✦', centerX, 150);
      ctx.restore();

      // Title: "Sky of Blessings"
      ctx.save();
      ctx.textBaseline = 'middle';
      ctx.shadowColor = 'rgba(0, 0, 0, 0.95)';
      ctx.shadowBlur = 16;

      const fontTitleSerif = '58px "Playfair Display", "Cinzel", Georgia, serif';
      const fontTitleCursive = 'italic 70px "Great Vibes", "Sacramento", cursive, serif';

      ctx.font = fontTitleSerif;
      const widthSky = ctx.measureText('Sky ').width;
      ctx.font = fontTitleCursive;
      const widthOf = ctx.measureText(' of ').width;
      ctx.font = fontTitleSerif;
      const widthBlessings = ctx.measureText(' Blessings').width;
      const totalTitleWidth = widthSky + widthOf + widthBlessings;

      let currentX = centerX - (totalTitleWidth / 2);
      const titleY = 225;

      ctx.font = fontTitleSerif;
      ctx.fillStyle = '#ffffff';
      ctx.fillText('Sky', currentX, titleY);
      currentX += widthSky;

      ctx.font = fontTitleCursive;
      ctx.fillStyle = '#ffd875';
      ctx.shadowColor = 'rgba(255, 216, 117, 0.8)';
      ctx.shadowBlur = 22;
      ctx.fillText('of', currentX, titleY);
      currentX += widthOf;

      ctx.font = fontTitleSerif;
      ctx.fillStyle = '#ffffff';
      ctx.shadowColor = 'rgba(0, 0, 0, 0.95)';
      ctx.shadowBlur = 16;
      ctx.fillText('Blessings', currentX, titleY);
      ctx.restore();

      // Golden Flourish with Center Illuminated Bead
      ctx.save();
      const flourishY = 275;
      ctx.strokeStyle = '#ffd875';
      ctx.lineWidth = 1.8;
      ctx.shadowColor = 'rgba(255, 216, 117, 0.85)';
      ctx.shadowBlur = 10;
      ctx.lineCap = 'round';

      ctx.beginPath();
      ctx.moveTo(centerX - 130, flourishY);
      ctx.bezierCurveTo(centerX - 85, flourishY - 8, centerX - 40, flourishY + 4, centerX - 10, flourishY);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(centerX + 10, flourishY);
      ctx.bezierCurveTo(centerX + 40, flourishY + 4, centerX + 85, flourishY - 8, centerX + 130, flourishY);
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(centerX, flourishY, 3.5, 0, Math.PI * 2);
      ctx.fillStyle = '#ffffff';
      ctx.shadowColor = '#ffd875';
      ctx.shadowBlur = 12;
      ctx.fill();
      ctx.restore();

      // 5. Central Glowing Blessings Count Pill
      const countEl = document.getElementById('sky-blessings-num');
      const count = countEl ? (countEl.textContent.trim() || '4') : '4';

      const pillW = 270;
      const pillH = 58;
      const pillX = centerX - pillW / 2;
      const pillY = 320;
      const pillR = pillH / 2;

      ctx.save();
      ctx.beginPath();
      ctx.roundRect(pillX, pillY, pillW, pillH, pillR);
      ctx.fillStyle = 'rgba(10, 16, 28, 0.82)';
      ctx.shadowColor = 'rgba(0, 0, 0, 0.8)';
      ctx.shadowBlur = 20;
      ctx.fill();

      ctx.lineWidth = 1.8;
      ctx.strokeStyle = 'rgba(255, 216, 117, 0.72)';
      ctx.stroke();

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const pillCenterY = pillY + pillH / 2;

      ctx.font = 'bold 22px "Plus Jakarta Sans", sans-serif';
      ctx.fillStyle = '#ffd875';
      ctx.shadowColor = 'rgba(255, 216, 117, 0.7)';
      ctx.shadowBlur = 12;
      ctx.fillText(`✦   ${count}   Blessings   ✦`, centerX, pillCenterY);
      ctx.restore();

      // 6. Bottom Center Area: "✦ Light Your Star →" Button
      const btnW = 270;
      const btnH = 58;
      const btnX = centerX - btnW / 2;
      const btnY = 880;
      const btnR = btnH / 2;

      ctx.save();
      ctx.shadowColor = 'rgba(0, 0, 0, 0.75)';
      ctx.shadowBlur = 24;
      ctx.shadowOffsetY = 6;

      const btnGrad = ctx.createLinearGradient(btnX, btnY, btnX + btnW, btnY + btnH);
      btnGrad.addColorStop(0, '#fff0ba');
      btnGrad.addColorStop(0.4, '#ffd875');
      btnGrad.addColorStop(1, '#caa359');

      ctx.beginPath();
      ctx.roundRect(btnX, btnY, btnW, btnH, btnR);
      ctx.fillStyle = btnGrad;
      ctx.fill();

      ctx.shadowColor = 'transparent';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '600 19px "Plus Jakarta Sans", -apple-system, sans-serif';
      ctx.fillStyle = '#0b1320';
      ctx.fillText('✦   Light Your Star  →', centerX, btnY + btnH / 2);
      ctx.restore();

      // 7. Hint Caption Text below button
      ctx.save();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '400 15px "Plus Jakarta Sans", -apple-system, sans-serif';
      ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
      ctx.shadowColor = 'rgba(0, 0, 0, 0.95)';
      ctx.shadowBlur = 10;
      ctx.fillText('Tap any star to read a blessing • Showing latest wishes first', centerX, btnY + btnH + 34);
      ctx.restore();

      // 8. Download directly as a high-quality PNG image file
      const imageURI = canvas.toDataURL('image/png');
      const downloadLink = document.createElement('a');
      downloadLink.style.display = 'none';
      downloadLink.setAttribute('download', 'Sky_of_Blessings_Linto_and_Femi_Frame.png');
      downloadLink.href = imageURI;
      document.body.appendChild(downloadLink);
      downloadLink.click();
      setTimeout(() => {
        if (downloadLink.parentNode) {
          downloadLink.parentNode.removeChild(downloadLink);
        }
      }, 500);

      showSkyToast('Sky of Blessings frame downloaded! 🖼️✨');
    } catch (err) {
      console.error('Error generating frame image:', err);

      const fallbackLink = document.createElement('a');
      fallbackLink.download = 'Sky_of_Blessings_Backdrop.jpg';
      fallbackLink.href = 'Images/sky-couple-left.jpg';
      document.body.appendChild(fallbackLink);
      fallbackLink.click();
      document.body.removeChild(fallbackLink);

      showSkyToast('Downloaded backdrop image! Ready for framing. 🖼️✨');
    } finally {
      downloadBtn.disabled = false;
      downloadBtn.style.opacity = '1';
      downloadBtn.innerHTML = origContent;
    }
  });
}

/**
 * Fast Animated Count-Up for Sky Blessings Pill
 */
function animateSkyBlessingCounter(targetNum) {
  const countNum = $('#sky-blessings-num');
  const countLabel = $('#sky-counter-badge .sky-stat-label');
  if (!countNum) return;
  const target = Math.max(0, parseInt(targetNum, 10) || 0);

  if (countLabel) {
    countLabel.textContent = target === 1 ? 'Blessing' : 'Blessings';
  }

  let current = 0;
  const duration = 1200; // fast 1.2s
  const startTime = performance.now();

  function step(now) {
    const elapsed = now - startTime;
    const progress = Math.min(elapsed / duration, 1);
    // Ease out quad
    const easeOut = 1 - (1 - progress) * (1 - progress);
    current = Math.round(target * easeOut);
    countNum.textContent = current;

    if (progress < 1) {
      requestAnimationFrame(step);
    } else {
      countNum.textContent = target;
      const pill = $('#sky-counter-badge');
      if (pill) {
        pill.classList.add('pulse-highlight');
        setTimeout(() => pill.classList.remove('pulse-highlight'), 700);
      }
    }
  }

  requestAnimationFrame(step);
}

function updateSkyCounter() {
  const targetCount = allBlessings.length;
  animateSkyBlessingCounter(targetCount);
}

function initSkyCounterObserver() {
  const skySection = $('#sky-of-blessings');
  if (!skySection) return;

  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          updateSkyCounter();
        }
      });
    }, { threshold: 0.15 });
    observer.observe(skySection);
  }
}

/**
 * Setup "Light Your Star" Modal & Rising Particle Shooting Animation
 */
function setupSkyForm() {
  const form = $('#star-blessing-form');
  const nameInput = $('#star-input-name');
  const msgInput = $('#star-input-message');
  const charCounter = $('#star-char-counter');
  const showNameCheck = $('#star-input-show-name');
  const errorBox = $('#star-form-error');
  const modal = $('#light-star-modal') || $('#greetings-modal');

  // Character counter
  if (msgInput && charCounter) {
    msgInput.addEventListener('input', () => {
      const len = msgInput.value.length;
      charCounter.textContent = `${len} / 300`;
      if (len >= 300) {
        charCounter.style.color = '#ffd875';
      } else {
        charCounter.style.color = '#9cbda3';
      }
    });
  }

  // Modal Open Buttons
  const openSkyBtn = $('#btn-open-sky-form');
  const openGreetBtn = $('#btn-open-greetings-modal');
  const openBlessingBtn = $('#btn-open-blessing-form');
  const closeStarBtn = $('#close-star-modal') || $('#close-greetings-modal');

  function openModal() {
    if (!modal) return;
    modal.classList.add('open');
    modal.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    if (errorBox) errorBox.style.display = 'none';
  }

  function closeModal() {
    if (!modal) return;
    modal.classList.remove('open');
    modal.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
  }

  if (openSkyBtn) openSkyBtn.addEventListener('click', openModal);
  if (openGreetBtn) openGreetBtn.addEventListener('click', openModal);
  if (openBlessingBtn) openBlessingBtn.addEventListener('click', openModal);
  if (closeStarBtn) closeStarBtn.addEventListener('click', closeModal);

  if (modal) {
    modal.addEventListener('click', e => {
      if (e.target === modal) closeModal();
    });
  }

  // Form Submit Handler
  if (form) {
    form.addEventListener('submit', (e) => {
      e.preventDefault();

      const rawName = nameInput ? nameInput.value.trim() : '';
      const rawMsg = msgInput ? msgInput.value.trim() : '';
      const showName = showNameCheck ? showNameCheck.checked : true;

      // Validation
      if (!rawName || !rawMsg) {
        if (errorBox) {
          errorBox.textContent = 'Please fill in both your name and blessing.';
          errorBox.style.display = 'block';
        }
        return;
      }

      if (rawMsg.length > 300) {
        if (errorBox) {
          errorBox.textContent = 'Your blessing must be 300 characters or less.';
          errorBox.style.display = 'block';
        }
        return;
      }

      const newWish = {
        id: 'wish-' + Date.now(),
        name: rawName,
        message: rawMsg,
        showName: showName,
        date: 'Just now',
        isNew: true
      };

      // 1. Close form modal immediately
      closeModal();
      form.reset();
      if (charCounter) charCounter.textContent = '0 / 300';

      // 2. Smoothly scroll into view of the Sky of Blessings
      const skySection = $('#sky-of-blessings');
      if (skySection) {
        const rect = skySection.getBoundingClientRect();
        if (rect.top < -50 || rect.bottom > window.innerHeight + 100) {
          skySection.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      }

      // 3. Save locally in localStorage
      try {
        const localSaved = JSON.parse(localStorage.getItem('wedding_blessings_sky') || '[]');
        localSaved.unshift(newWish);
        localStorage.setItem('wedding_blessings_sky', JSON.stringify(localSaved));
      } catch (_) {}

      // 4. Calculate target deterministic position for the new star
      const seedKey = `${newWish.id}_${newWish.name}_${newWish.message}`;
      const targetPos = getDeterministicSkyPosition(seedKey, allBlessings.length, allBlessings.length + 1);

      // 5. Trigger Shooting Particle Ascent Animation
      launchRisingStarParticle(targetPos, () => {
        // Star bloom & add to sky permanently
        allBlessings.unshift(newWish);
        renderSkyStars(allBlessings);
        updateSkyCounter();

        // Show Starlight Toast Banner
        showSkyToast(`Thank you ${showName ? rawName : 'dear friend'}! Your blessing now permanently shines in their sky. ✨`);

        // Confetti celebration
        launchConfetti();
      });

      // 6. Asynchronously sync to Google Sheet via Google Apps Script
      syncWishToGoogleSheet(newWish);
    });
  }
}

/**
 * Step 2 to Step 7 of New Star Animation:
 * Particle rises upwards from bottom of sky to assigned position, expands with bloom pulse, and settles into twinkle.
 */
function launchRisingStarParticle(targetPos, onComplete) {
  const particleLayer = $('#sky-particle-layer');
  const viewport = $('#sky-viewport');
  if (!particleLayer || !viewport) {
    if (onComplete) onComplete();
    return;
  }

  const vWidth = viewport.clientWidth;
  const vHeight = viewport.clientHeight;

  const startX = vWidth * 0.5;
  const startY = vHeight - 30;
  const targetX = (targetPos.x / 100) * vWidth;
  const targetY = (targetPos.y / 100) * vHeight;

  const particle = document.createElement('div');
  particle.className = 'rising-star-particle';
  particle.innerHTML = '<div class="rising-star-trail"></div>';
  particle.style.left = `${startX}px`;
  particle.style.top = `${startY}px`;
  particleLayer.appendChild(particle);

  const duration = 1600; // 1.6 seconds smooth upward travel
  const startTime = performance.now();

  function animate(currentTime) {
    const elapsed = currentTime - startTime;
    const progress = Math.min(1, elapsed / duration);

    // Ease-out cubic curve
    const ease = 1 - Math.pow(1 - progress, 3);

    const currentX = startX + (targetX - startX) * ease;
    const currentY = startY + (targetY - startY) * ease;

    particle.style.left = `${currentX}px`;
    particle.style.top = `${currentY}px`;

    if (progress < 1) {
      requestAnimationFrame(animate);
    } else {
      // Arrived at destination: remove particle and trigger bloom
      particle.remove();

      const burst = document.createElement('div');
      burst.className = 'star-bloom-burst';
      burst.style.left = `${targetX}px`;
      burst.style.top = `${targetY}px`;
      particleLayer.appendChild(burst);

      setTimeout(() => {
        burst.remove();
        if (onComplete) onComplete();
      }, 600);
    }
  }

  requestAnimationFrame(animate);
}

/**
 * Toast notification for Sky of Blessings
 */
function showSkyToast(msg) {
  const toast = $('#sky-toast');
  const titleEl = $('#sky-toast-title');
  if (!toast) return;

  if (titleEl) titleEl.textContent = msg || 'Your blessing is now a light in their sky. ✨';
  toast.style.display = 'flex';

  setTimeout(() => {
    toast.style.display = 'none';
  }, 5000);
}

function syncWishToGoogleSheet(wish) {
  if (!wish || !wish.name || !wish.message) return;

  const scriptUrl = window.GOOGLE_SHEETS_SCRIPT_URL || '';
  if (!scriptUrl) {
    console.log('📌 Blessing saved locally. Set window.GOOGLE_SHEETS_SCRIPT_URL to post to Google Sheets.');
    return;
  }

  const payload = {
    name: wish.name,
    message: wish.message,
    category: wish.category || 'prayer',
    showName: wish.showName !== false ? 'Yes' : 'No',
    timestamp: wish.date || new Date().toLocaleString()
  };

  try {
    fetch(scriptUrl, {
      method: 'POST',
      mode: 'no-cors',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    }).then(() => {
      console.log('✅ Blessing successfully synced to Google Sheet!');
    }).catch(err => {
      const queryParams = new URLSearchParams(payload).toString();
      fetch(`${scriptUrl}?${queryParams}`, { mode: 'no-cors' }).catch(() => {});
    });
  } catch (err) {
    console.error('Error syncing to Google Sheet:', err);
  }
}

function escapeHTML(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/* ── 12. CELEBRATION PHOTO ALBUMS CONTROLLER ────────────────── */
function initPhotoAlbumsCarousel() {
  const section   = $('#photo-albums');
  const viewport  = $('#photo-albums-viewport');
  const track     = $('#photo-albums-track');
  const prevBtn   = $('#album-nav-prev');
  const nextBtn   = $('#album-nav-next');
  if (!section || !viewport || !track) return;

  // Curated fallback photo collections for each of the 4 Google Drive folders
  const folderPhotos = {
    'save_the_date': [
      'Images/Moments/Image 3.jpeg',
      'Images/Moments/Image 1.jpeg',
      'Images/Moments/Image 4.jpeg',
      'Images/Moments/Image 2.jpeg'
    ],
    'betrothal': [
      'Images/Hero.jpg',
      'Images/Moments/Image 2.jpeg',
      'Images/Moments/Image 5.jpeg',
      'Images/Moments/Image 1.jpeg'
    ],
    'engagement': [
      'Images/Moments/Image 5.jpeg',
      'Images/Moments/Image 3.jpeg',
      'Images/Moments/Image 2.jpeg',
      'Images/Hero.jpg'
    ],
    'wedding': [
      'Images/Church.jpg',
      'Images/Hero.jpg',
      'Images/Moments/Image 1.jpeg',
      'Images/Moments/Image 5.jpeg'
    ]
  };

  const photoPointers = {
    'save_the_date': 0,
    'betrothal': 0,
    'engagement': 0,
    'wedding': 0
  };

  // 1. Scroll Entrance Intersection Observer
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          section.classList.add('in-view');
          observer.unobserve(section);
        }
      });
    }, { threshold: 0.15, rootMargin: '0px 0px -50px 0px' });
    observer.observe(section);
  } else {
    section.classList.add('in-view');
  }

  // 2. Clone the 4 original cards to create a continuous infinite conveyor loop
  const originalCards = Array.from(track.querySelectorAll('.album-card'));
  const originalCount = originalCards.length; // 4
  if (originalCount === 0) return;

  // Clone original 4 cards and append
  originalCards.forEach(card => {
    const clone = card.cloneNode(true);
    clone.classList.add('album-card--clone');
    track.appendChild(clone);
  });

  let currentIndex = 0;
  let isTransitioning = false;
  let autoScrollTimer = null;

  function getCardsPerView() {
    const w = window.innerWidth;
    if (w > 980) return 3;
    if (w > 640) return 2;
    return 1;
  }

  function getCardWidthAndGap() {
    const allCards = track.querySelectorAll('.album-card');
    const firstCard = allCards[0];
    if (!firstCard) return { width: 340, gap: 24 };
    const width = firstCard.getBoundingClientRect().width;
    const gap = parseFloat(window.getComputedStyle(track).gap) || 24;
    return { width, gap };
  }

  // Function to advance image for a card's folder with smooth cross-fade
  function cycleCardPhoto(folderKey) {
    const photos = folderPhotos[folderKey];
    if (!photos || photos.length <= 1) return;

    photoPointers[folderKey] = (photoPointers[folderKey] + 1) % photos.length;
    const nextSrc = photos[photoPointers[folderKey]];

    // Update all card instances (both original and clone) for this folder
    const matchingCards = track.querySelectorAll(`[data-album-key="${folderKey}"]`);
    matchingCards.forEach(cardEl => {
      const imgEl = cardEl.querySelector('.album-card__photo');
      if (imgEl && imgEl.src !== nextSrc) {
        imgEl.style.opacity = '0.35';
        setTimeout(() => {
          imgEl.src = nextSrc;
          imgEl.onload = () => { imgEl.style.opacity = '1'; };
        }, 180);
      }
    });
  }

  function moveTo(index, withTransition = true) {
    const { width, gap } = getCardWidthAndGap();
    const offset = index * (width + gap);

    if (withTransition) {
      isTransitioning = true;
      track.style.transition = 'transform 0.65s cubic-bezier(0.25, 1, 0.5, 1)';
    } else {
      track.style.transition = 'none';
    }

    track.style.transform = `translateX(-${offset}px)`;
  }

  function nextSlide() {
    if (isTransitioning) return;
    currentIndex++;

    // "each time Scrolling the Card, show the next image from that Folder, Do not keep same image every time"
    const keys = ['save_the_date', 'betrothal', 'engagement', 'wedding'];
    const activeKey = keys[currentIndex % originalCount];
    cycleCardPhoto(activeKey);

    moveTo(currentIndex, true);
  }

  function prevSlide() {
    if (isTransitioning) return;

    if (currentIndex <= 0) {
      // Jump to cloned equivalent without transition first
      currentIndex = originalCount;
      moveTo(currentIndex, false);
      void track.offsetWidth; // Force repaint
    }

    currentIndex--;
    const keys = ['save_the_date', 'betrothal', 'engagement', 'wedding'];
    const activeKey = keys[(currentIndex + originalCount) % originalCount];
    cycleCardPhoto(activeKey);

    moveTo(currentIndex, true);
  }

  // Handle transition end for seamless infinite loop
  track.addEventListener('transitionend', () => {
    isTransitioning = false;
    // When we've scrolled past the first set of 4 cards, silently reset to index 0
    if (currentIndex >= originalCount) {
      currentIndex = 0;
      moveTo(0, false);
    }
  });

  function startAutoScroll() {
    stopAutoScroll();
    autoScrollTimer = setInterval(nextSlide, 4200); // smooth automatic left animation
  }

  function stopAutoScroll() {
    if (autoScrollTimer) {
      clearInterval(autoScrollTimer);
      autoScrollTimer = null;
    }
  }

  // Auto-scroll loop
  startAutoScroll();

  if (viewport) {
    viewport.addEventListener('mouseenter', stopAutoScroll);
    viewport.addEventListener('mouseleave', startAutoScroll);
  }

  if (prevBtn) {
    prevBtn.addEventListener('click', () => {
      prevSlide();
      startAutoScroll();
    });
  }

  if (nextBtn) {
    nextBtn.addEventListener('click', () => {
      nextSlide();
      startAutoScroll();
    });
  }

  window.addEventListener('resize', () => {
    moveTo(currentIndex, false);
  });

  // Mobile Touch Swiping
  let startX = 0;
  let currentX = 0;
  let isSwiping = false;

  viewport.addEventListener('touchstart', (e) => {
    if (e.touches.length === 1) {
      startX = e.touches[0].clientX;
      isSwiping = true;
      stopAutoScroll();
    }
  }, { passive: true });

  viewport.addEventListener('touchmove', (e) => {
    if (!isSwiping || e.touches.length !== 1) return;
    currentX = e.touches[0].clientX;
  }, { passive: true });

  viewport.addEventListener('touchend', () => {
    if (!isSwiping) return;
    isSwiping = false;
    const diff = startX - currentX;
    if (Math.abs(diff) > 40) {
      if (diff > 0) {
        nextSlide();
      } else {
        prevSlide();
      }
    }
    startAutoScroll();
  });

  // 4. Query Google Drive Albums metadata to enrich celebration cards with real photos
  const scriptUrl = window.GOOGLE_SHEETS_SCRIPT_URL || '';
  if (scriptUrl) {
    fetch(`${scriptUrl}?action=albums&_t=${Date.now()}`)
      .then(res => res.json())
      .then(data => {
        if (data && data.status === 'success' && data.albums) {
          const keys = ['save_the_date', 'betrothal', 'engagement', 'wedding'];
          keys.forEach(key => {
            const albumInfo = data.albums[key];
            if (albumInfo) {
              // Update with live images from Google Drive folder
              if (Array.isArray(albumInfo.images) && albumInfo.images.length > 0) {
                folderPhotos[key] = albumInfo.images;
              }

              // Update all card instances (original + clone)
              const cardEls = track.querySelectorAll(`[data-album-key="${key}"]`);
              cardEls.forEach(cardEl => {
                // Photo count
                if (typeof albumInfo.totalImages === 'number' && albumInfo.totalImages > 0) {
                  const count = albumInfo.totalImages;
                  const metaEl = cardEl.querySelector('.album-card__meta');
                  if (metaEl) {
                    const baseMeta = metaEl.getAttribute('data-base-meta') || metaEl.textContent.replace(/^[0-9]+\s+Photos?\s*•\s*/i, '');
                    metaEl.setAttribute('data-base-meta', baseMeta);
                    metaEl.textContent = `${count} ${count === 1 ? 'Photo' : 'Photos'} • ${baseMeta}`;
                  }
                }

                // Initial cover image
                if (albumInfo.coverUrl) {
                  const imgEl = cardEl.querySelector('.album-card__photo');
                  if (imgEl && !imgEl.getAttribute('data-loaded')) {
                    imgEl.src = albumInfo.coverUrl;
                    imgEl.setAttribute('data-loaded', 'true');
                  }
                }

                // Subfolder Drive folder link
                if (albumInfo.folderId) {
                  const currentHref = cardEl.getAttribute('href');
                  if (currentHref && !currentHref.includes('folderId=')) {
                    cardEl.setAttribute('href', `${currentHref}&folderId=${encodeURIComponent(albumInfo.folderId)}`);
                  }
                }
              });
            }
          });
        }
      })
      .catch(() => {});
  }

  // Initial position
  setTimeout(() => moveTo(0, false), 100);
}

/* ── 13. ROYAL FLORAL BURST & FLOATING ROSE PETALS ENGINE ─────── */
function launchConfetti() {
  const canvas = $('#confetti-canvas');
  if (!canvas) return;

  const ctx = canvas.getContext('2d');
  canvas.width  = window.innerWidth;
  canvas.height = window.innerHeight;

  // Rich wedding palette: Velvet Red, Deep Rose, Blush Pink, Champagne Rose, Warm Gold & Ivory
  const petalPalettes = [
    { fill1: '#9b1b30', fill2: '#e63946', type: 'petal' }, // Velvet Crimson Rose
    { fill1: '#c44569', fill2: '#f8a5c2', type: 'petal' }, // Romantic Blush Rose
    { fill1: '#d63031', fill2: '#ff7675', type: 'petal' }, // Classic Scarlet Rose
    { fill1: '#f8d7da', fill2: '#ffffff', type: 'petal' }, // Champagne / White Jasmine
    { fill1: '#b9975b', fill2: '#f3e5ab', type: 'sparkle' }, // Shimmering Gold Dust
    { fill1: '#d4af37', fill2: '#fff2a1', type: 'sparkle' }, // Radiant Gold Sparkle
    { fill1: '#e17055', fill2: '#fab1a0', type: 'petal' }  // Warm Peach Rose
  ];

  const particles = [];
  const petalCount = 85;
  const sparkleCount = 45;

  // Origin point near the center of the viewport (or button location)
  const originX = canvas.width / 2;
  const originY = canvas.height * 0.45;

  // Helper to draw realistic curved rose petal
  function drawRosePetal(ctx, w, h, fill1, fill2) {
    ctx.beginPath();
    ctx.moveTo(0, -h / 2);
    // Top right curve of petal
    ctx.bezierCurveTo(w * 0.55, -h * 0.45, w * 0.65, h * 0.1, 0, h / 2);
    // Top left curve of petal
    ctx.bezierCurveTo(-w * 0.65, h * 0.1, -w * 0.55, -h * 0.45, 0, -h / 2);
    ctx.closePath();

    const grad = ctx.createLinearGradient(0, -h / 2, 0, h / 2);
    grad.addColorStop(0, fill1);
    grad.addColorStop(1, fill2);
    ctx.fillStyle = grad;
    ctx.fill();

    // Delicate inner petal highlight / vein
    ctx.beginPath();
    ctx.moveTo(0, -h * 0.35);
    ctx.quadraticCurveTo(w * 0.05, 0, 0, h * 0.35);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  // Helper to draw 4-pointed golden sparkle
  function drawSparkle(ctx, size, fill) {
    ctx.beginPath();
    for (let i = 0; i < 4; i++) {
      const angle = (i * Math.PI) / 2;
      const x1 = Math.cos(angle) * size;
      const y1 = Math.sin(angle) * size;
      const x2 = Math.cos(angle + Math.PI / 4) * (size * 0.3);
      const y2 = Math.sin(angle + Math.PI / 4) * (size * 0.3);
      if (i === 0) ctx.moveTo(x1, y1);
      else ctx.lineTo(x1, y1);
      ctx.lineTo(x2, y2);
    }
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.shadowColor = fill;
    ctx.shadowBlur = 8;
    ctx.fill();
    ctx.shadowBlur = 0;
  }

  // Generate Petals (Burst + Floating)
  for (let i = 0; i < petalCount; i++) {
    const palette = petalPalettes[Math.floor(Math.random() * petalPalettes.length)];
    const angle = (Math.random() * Math.PI * 2);
    const speed = Math.random() * 9 + 3;

    particles.push({
      type: palette.type,
      fill1: palette.fill1,
      fill2: palette.fill2,
      x: originX + (Math.random() - 0.5) * 120,
      y: originY + (Math.random() - 0.5) * 60,
      w: Math.random() * 14 + 10,
      h: Math.random() * 18 + 14,
      vx: Math.cos(angle) * speed * (Math.random() * 0.7 + 0.6),
      vy: Math.sin(angle) * speed * 0.8 - Math.random() * 6 - 2,
      gravity: 0.12 + Math.random() * 0.08,
      drag: 0.965,
      rotation: Math.random() * Math.PI * 2,
      vRot: (Math.random() - 0.5) * 0.06,
      flutterSpeed: Math.random() * 0.05 + 0.02,
      flutterPhase: Math.random() * Math.PI * 2,
      swayFreq: Math.random() * 0.03 + 0.015,
      swayAmp: Math.random() * 1.8 + 0.8,
      opacity: 1,
      life: 0
    });
  }

  // Generate Golden Sparkles
  for (let i = 0; i < sparkleCount; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = Math.random() * 12 + 4;
    particles.push({
      type: 'sparkle',
      fill1: '#ffd700',
      fill2: '#fff',
      x: originX,
      y: originY,
      size: Math.random() * 5 + 3,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - Math.random() * 4,
      gravity: 0.06,
      drag: 0.94,
      rotation: Math.random() * Math.PI,
      vRot: (Math.random() - 0.5) * 0.1,
      opacity: 1,
      life: 0
    });
  }

  let animationFrame;
  const startTime = Date.now();

  function render() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const elapsed = Date.now() - startTime;
    let activeParticles = 0;

    particles.forEach(p => {
      p.life++;
      p.vx *= p.drag;
      p.vy *= p.drag;
      p.vy += p.gravity;

      // Add gentle horizontal floral breeze sway
      const sway = Math.sin(p.life * p.swayFreq + p.flutterPhase) * p.swayAmp;
      p.x += p.vx + sway;
      p.y += p.vy;

      p.rotation += p.vRot;

      // Smooth gradual fade out after burst
      if (elapsed > 2200) {
        p.opacity -= 0.015;
      }

      if (p.opacity > 0 && p.y < canvas.height + 80) {
        activeParticles++;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation);
        ctx.globalAlpha = Math.max(0, p.opacity);

        if (p.type === 'petal') {
          // 3D tumbling effect with cosine scaling
          const flutterScale = Math.cos(p.life * p.flutterSpeed + p.flutterPhase);
          ctx.scale(flutterScale, 1);
          drawRosePetal(ctx, p.w, p.h, p.fill1, p.fill2);
        } else {
          drawSparkle(ctx, p.size || 5, p.fill1);
        }

        ctx.restore();
      }
    });

    if (activeParticles > 0 && elapsed < 5500) {
      animationFrame = requestAnimationFrame(render);
    } else {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      cancelAnimationFrame(animationFrame);
    }
  }

  render();
}

/* ── 14. INTERACTIVE 3D PERSPECTIVE TILT ─────────────────────── */
function initInteractive3DTilt() {
  const tiltCards = document.querySelectorAll('.couple__arch-frame, .hub-card, .event-card, .album-carousel-card');
  tiltCards.forEach(card => {
    card.addEventListener('mousemove', e => {
      const rect = card.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      const centerX = rect.width / 2;
      const centerY = rect.height / 2;
      const rotateX = (centerY - y) / 30;
      const rotateY = (x - centerX) / 30;
      card.style.transform = `perspective(1000px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) scale(1.02)`;
    });

    card.addEventListener('mouseleave', () => {
      card.style.transform = '';
    });
  });
}

/* ── INIT ───────────────────────────────────────────────────── */
document.addEventListener('DOMContentLoaded', () => {
  initFloatingNav();
  initCountdown();
  initMusic();
  initOpenInvitation();
  initHeroControls();
  initScrollReveal();
  initGallery();
  initCalendarButtons();
  initParticles();
  initLazyImages();
  initModals();
  initPhotoAlbumsCarousel();
  initSkyOfBlessings();
  initInteractive3DTilt();
});

