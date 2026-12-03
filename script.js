/* ==========================================================================
   CONFIGURACIÓN DEL LIBRO DE RECUERDOS COMPARTIDO (Google Sheets + Apps Script)
   Pega aquí la "URL de la aplicación web" que te dio Google Apps Script:
   ========================================================================== */
const TRIBUTES_API_URL = 'https://script.google.com/macros/s/AKfycbySxMzUlgMcjwP6LUFJu-JWokTYKDIfkwgqZ2EuvdM0tPSQrhhS-unyUNdLUgIBBA2AIQ/exec';

function isRemoteConfigured() {
  return (
    typeof TRIBUTES_API_URL === 'string' &&
    TRIBUTES_API_URL.startsWith('https://script.google.com/')
  );
}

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
     4. Vela simbólica y Libro de Recuerdos (Compartido vía Google Sheets)
     ------------------------------------------------------------------------ */
  const CANDLE_STORAGE_KEY = 'jose_angel_aray_candles_v1';
  const TRIBUTES_STORAGE_KEY = 'jose_angel_aray_tributes_v1';

  const candleCountEl = document.getElementById('candleCount');
  const candleWordEl = document.getElementById('candleWord');
  const lightCandleBtn = document.getElementById('lightCandleBtn');
  const candleFlame = document.getElementById('candleFlame');

  const tributeForm = document.getElementById('tributeForm');
  const tributeSubmitBtn = tributeForm ? tributeForm.querySelector('button[type="submit"]') : null;
  const tributeStatusEl = document.getElementById('tributeStatus');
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

  let candleCount = 1;
  let tributes = defaultTributes;

  function loadLocalCandles() {
    try {
      const saved = parseInt(localStorage.getItem(CANDLE_STORAGE_KEY), 10);
      if (!Number.isNaN(saved) && saved >= 1) return saved;
    } catch (_) {}
    return 1;
  }

  function saveLocalCandles(count) {
    try {
      localStorage.setItem(CANDLE_STORAGE_KEY, String(count));
    } catch (_) {}
  }

  function loadLocalTributes() {
    try {
      const raw = localStorage.getItem(TRIBUTES_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch (_) {}
    return defaultTributes;
  }

  function saveLocalTributes(entries) {
    try {
      localStorage.setItem(TRIBUTES_STORAGE_KEY, JSON.stringify(entries));
    } catch (_) {}
  }

  function renderCandleCount() {
    if (candleCountEl) candleCountEl.textContent = String(candleCount);
    if (candleWordEl) {
      candleWordEl.textContent = candleCount === 1 ? 'luz encendida' : 'luces encendidas';
    }
  }

  function setStatusMessage(text, type = '') {
    if (!tributeStatusEl) return;
    tributeStatusEl.textContent = text;
    tributeStatusEl.className = 'form-status' + (type ? ` is-${type}` : '');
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
        ? `${entry.relation}${entry.date ? ` · ${entry.date}` : ''}`
        : entry.date || '';

      meta.appendChild(author);
      meta.appendChild(sub);
      card.appendChild(msg);
      card.appendChild(meta);
      tributeList.appendChild(card);
    });
  }

  async function postToApi(payload) {
    const response = await fetch(TRIBUTES_API_URL, {
      method: 'POST',
      headers: {
        // text/plain evita el preflight CORS OPTIONS que Google Apps Script no responde
        'Content-Type': 'text/plain;charset=utf-8'
      },
      body: JSON.stringify(payload)
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    return response.json();
  }

  async function initSharedData() {
    if (!isRemoteConfigured()) {
      candleCount = loadLocalCandles();
      tributes = loadLocalTributes();
      renderCandleCount();
      renderTributes(tributes);
      return;
    }

    if (tributeList) {
      tributeList.innerHTML = '<p class="tribute-loading">Cargando recuerdos compartidos...</p>';
    }

    try {
      const response = await fetch(TRIBUTES_API_URL, { method: 'GET' });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const data = await response.json();

      if (data && data.ok) {
        if (typeof data.candles === 'number' && data.candles >= 1) {
          candleCount = data.candles;
        }
        if (Array.isArray(data.tributes) && data.tributes.length > 0) {
          tributes = data.tributes;
        }
      }
    } catch (_) {
      // Si hay fallo de red temporal, mostramos respaldo local
      candleCount = loadLocalCandles();
      tributes = loadLocalTributes();
    }

    renderCandleCount();
    renderTributes(tributes);
  }

  initSharedData();

  if (lightCandleBtn) {
    lightCandleBtn.addEventListener('click', async () => {
      const originalText = lightCandleBtn.textContent;
      lightCandleBtn.disabled = true;

      if (candleFlame) {
        candleFlame.classList.remove('pulse');
        void candleFlame.offsetWidth;
        candleFlame.classList.add('pulse');
      }

      if (isRemoteConfigured()) {
        lightCandleBtn.textContent = 'Encendiendo...';
        try {
          const data = await postToApi({ action: 'candle' });
          if (data && data.ok && typeof data.candles === 'number') {
            candleCount = data.candles;
          } else {
            candleCount += 1;
          }
        } catch (_) {
          candleCount += 1;
        }
      } else {
        candleCount += 1;
        saveLocalCandles(candleCount);
      }

      renderCandleCount();
      lightCandleBtn.textContent = 'Luz encendida ✦';

      setTimeout(() => {
        lightCandleBtn.textContent = originalText;
        lightCandleBtn.disabled = false;
      }, 1600);
    });
  }

  if (tributeForm) {
    tributeForm.addEventListener('submit', async (event) => {
      event.preventDefault();

      const authorInput = document.getElementById('authorName');
      const relationInput = document.getElementById('authorRelation');
      const messageInput = document.getElementById('tributeMessage');

      const author = authorInput.value.trim();
      const relation = relationInput.value.trim();
      const message = messageInput.value.trim();

      if (!author || !message) return;

      if (isRemoteConfigured()) {
        const originalBtnText = tributeSubmitBtn ? tributeSubmitBtn.textContent : '';
        if (tributeSubmitBtn) {
          tributeSubmitBtn.disabled = true;
          tributeSubmitBtn.textContent = 'Publicando...';
        }
        setStatusMessage('Guardando tu dedicatoria...', '');

        try {
          const data = await postToApi({
            action: 'tribute',
            author,
            relation,
            message
          });

          if (data && data.ok) {
            if (Array.isArray(data.tributes) && data.tributes.length > 0) {
              tributes = data.tributes;
            } else if (data.tribute) {
              tributes = [data.tribute, ...tributes];
            }
            renderTributes(tributes);
            tributeForm.reset();
            setStatusMessage('¡Gracias! Tu recuerdo ya está publicado para todos los visitantes.', 'success');
          } else {
            throw new Error((data && data.error) || 'No se pudo guardar el recuerdo.');
          }
        } catch (_) {
          setStatusMessage('No se pudo conectar en este momento. Intenta de nuevo en unos segundos.', 'error');
        } finally {
          if (tributeSubmitBtn) {
            tributeSubmitBtn.disabled = false;
            tributeSubmitBtn.textContent = originalBtnText;
          }
        }
      } else {
        const today = new Date().toLocaleDateString('es-VE', {
          day: 'numeric',
          month: 'long',
          year: 'numeric'
        });
        tributes = [{ author, relation, message, date: today }, ...tributes];
        saveLocalTributes(tributes);
        renderTributes(tributes);
        tributeForm.reset();
        setStatusMessage('Recuerdo guardado localmente (falta configurar la URL de Google Sheets para hacerlo público).', 'success');
      }
    });
  }

  if (printTributeBtn) {
    printTributeBtn.addEventListener('click', () => {
      window.print();
    });
  }
});
