document.addEventListener('DOMContentLoaded', () => {
  /* ------------------------------------------------------------------------
     1. Menú móvil
     ------------------------------------------------------------------------ */
  const navToggle = document.getElementById('navToggle');
  const navLinks = document.getElementById('navLinks');

  if (navToggle && navLinks) {
    navToggle.addEventListener('click', () => {
      const isOpen = navLinks.classList.toggle('open');
      navToggle.setAttribute('aria-expanded', String(isOpen));
    });

    navLinks.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => {
        navLinks.classList.remove('open');
        navToggle.setAttribute('aria-expanded', 'false');
      });
    });
  }

  /* ------------------------------------------------------------------------
     2. Animación suave al aparecer en pantalla
     ------------------------------------------------------------------------ */
  const revealElements = document.querySelectorAll('.reveal');

  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(
      (entries, obs) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            obs.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: '0px 0px -30px 0px' }
    );

    revealElements.forEach((el) => observer.observe(el));
  } else {
    revealElements.forEach((el) => el.classList.add('is-visible'));
  }

  /* ------------------------------------------------------------------------
     3. Filtro interactivo de la línea de tiempo
     ------------------------------------------------------------------------ */
  const timelineTabs = document.querySelectorAll('.timeline-tab');
  const timelineItems = document.querySelectorAll('.timeline-item');

  timelineTabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      const stage = tab.dataset.stage;

      timelineTabs.forEach((t) => {
        const isActive = t === tab;
        t.classList.toggle('active', isActive);
        t.setAttribute('aria-selected', String(isActive));
      });

      timelineItems.forEach((item) => {
        const matches = stage === 'all' || item.dataset.category === stage;
        item.classList.toggle('is-hidden', !matches);
        if (matches) {
          item.classList.add('is-visible');
        }
      });
    });
  });

  /* ------------------------------------------------------------------------
     4. Vela simbólica en memoria
     ------------------------------------------------------------------------ */
  const CANDLE_STORAGE_KEY = 'jose_angel_aray_candles_v1';
  const candleCountEl = document.getElementById('candleCount');
  const candleWordEl = document.getElementById('candleWord');
  const lightCandleBtn = document.getElementById('lightCandleBtn');
  const candleFlame = document.getElementById('candleFlame');

  let candleCount = 1;
  try {
    const saved = parseInt(localStorage.getItem(CANDLE_STORAGE_KEY), 10);
    if (!Number.isNaN(saved) && saved >= 1) {
      candleCount = saved;
    }
  } catch (_) {
    // localStorage no disponible
  }

  function renderCandleCount() {
    if (candleCountEl) candleCountEl.textContent = String(candleCount);
    if (candleWordEl) {
      candleWordEl.textContent = candleCount === 1 ? 'luz encendida' : 'luces encendidas';
    }
  }

  renderCandleCount();

  if (lightCandleBtn) {
    lightCandleBtn.addEventListener('click', () => {
      candleCount += 1;
      renderCandleCount();

      try {
        localStorage.setItem(CANDLE_STORAGE_KEY, String(candleCount));
      } catch (_) {
        // Ignorar errores de almacenamiento
      }

      if (candleFlame) {
        candleFlame.classList.remove('pulse');
        void candleFlame.offsetWidth; // Reiniciar animación
        candleFlame.classList.add('pulse');
      }

      const originalText = lightCandleBtn.textContent;
      lightCandleBtn.textContent = 'Luz encendida ✦';
      lightCandleBtn.disabled = true;
      setTimeout(() => {
        lightCandleBtn.textContent = originalText;
        lightCandleBtn.disabled = false;
      }, 1500);
    });
  }

  /* ------------------------------------------------------------------------
     5. Libro de Recuerdos (almacenamiento local)
     ------------------------------------------------------------------------ */
  const TRIBUTES_STORAGE_KEY = 'jose_angel_aray_tributes_v1';
  const tributeForm = document.getElementById('tributeForm');
  const tributeList = document.getElementById('tributeList');
  const printTributeBtn = document.getElementById('printTributeBtn');

  const defaultTributes = [
    {
      author: 'En memoria de su legado',
      relation: 'Familia y comunidad de Cumaná',
      message:
        'Recordaremos siempre su entrega como profesor durante 26 años en el IUT de Cumaná, su amor por el estado Sucre y la calidez de su palabra.',
      date: '2026'
    }
  ];

  function loadTributes() {
    try {
      const raw = localStorage.getItem(TRIBUTES_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed;
        }
      }
    } catch (_) {
      // Ignorar errores de parseo
    }
    return defaultTributes;
  }

  function saveTributes(entries) {
    try {
      localStorage.setItem(TRIBUTES_STORAGE_KEY, JSON.stringify(entries));
    } catch (_) {
      // Ignorar errores de almacenamiento
    }
  }

  function renderTributes(entries) {
    if (!tributeList) return;
    tributeList.innerHTML = '';

    entries.forEach((entry) => {
      const card = document.createElement('article');
      card.className = 'tribute-entry';

      const msg = document.createElement('p');
      msg.className = 'tribute-entry-message';
      msg.textContent = `«${entry.message}»`;

      const meta = document.createElement('div');
      meta.className = 'tribute-entry-meta';

      const author = document.createElement('span');
      author.className = 'tribute-entry-author';
      author.textContent = entry.author;

      const sub = document.createElement('span');
      sub.className = 'tribute-entry-sub';
      sub.textContent = entry.relation
        ? `${entry.relation} · ${entry.date}`
        : entry.date;

      meta.appendChild(author);
      meta.appendChild(sub);
      card.appendChild(msg);
      card.appendChild(meta);
      tributeList.appendChild(card);
    });
  }

  let tributes = loadTributes();
  renderTributes(tributes);

  if (tributeForm) {
    tributeForm.addEventListener('submit', (event) => {
      event.preventDefault();

      const authorInput = document.getElementById('authorName');
      const relationInput = document.getElementById('authorRelation');
      const messageInput = document.getElementById('tributeMessage');

      const author = authorInput.value.trim();
      const relation = relationInput.value.trim();
      const message = messageInput.value.trim();

      if (!author || !message) return;

      const today = new Date().toLocaleDateString('es-VE', {
        day: 'numeric',
        month: 'long',
        year: 'numeric'
      });

      tributes = [{ author, relation, message, date: today }, ...tributes];
      saveTributes(tributes);
      renderTributes(tributes);
      tributeForm.reset();
    });
  }

  if (printTributeBtn) {
    printTributeBtn.addEventListener('click', () => {
      window.print();
    });
  }
});
