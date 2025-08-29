const LS_KEY = 'smart_events_v1';
    const THEME_KEY = 'smart_theme';

    /**
     * Event model stored in localStorage:
     * { id, title, category, location, description, dateISO, createdAtISO }
     */
    let events = [];
    let deleteTargetId = null; // For confirmation modal

    const $ = (sel, parent=document) => parent.querySelector(sel);
    const $$ = (sel, parent=document) => Array.from(parent.querySelectorAll(sel));

    const fmtDate = (d) => new Date(d).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' });
    const isFuture = (d) => new Date(d).getTime() > Date.now();

    function loadTheme() {
      const saved = localStorage.getItem(THEME_KEY) || 'light';
      document.documentElement.setAttribute('data-theme', saved);
    }
    function toggleTheme() {
      const curr = document.documentElement.getAttribute('data-theme');
      const next = curr === 'light' ? 'dark' : 'light';
      document.documentElement.setAttribute('data-theme', next);
      localStorage.setItem(THEME_KEY, next);
    }

    function loadEvents() {
      const raw = localStorage.getItem(LS_KEY);
      if (raw) {
        try { events = JSON.parse(raw); } catch { events = []; }
      }
      if (!events || !events.length) seedEvents();
    }

    function saveEvents() {
      localStorage.setItem(LS_KEY, JSON.stringify(events));
    }

    // Seed some demo events
    function seedEvents() {
      const now = new Date();
      const mkDate = (plusDays, hour=10) => {
        const d = new Date(now);
        d.setDate(d.getDate() + plusDays);
        d.setHours(hour, 0, 0, 0);
        return d.toISOString();
      };
      events = [
        { id: crypto.randomUUID(), title: 'Product Launch', category: 'Conference', location: 'Hall A', description: 'Introducing v2.0 with live demo and Q&A.', dateISO: mkDate(2, 11), createdAtISO: now.toISOString() },
        { id: crypto.randomUUID(), title: 'Developer Meetup', category: 'Meetup', location: 'Cafe Central', description: 'Lightning talks and networking.', dateISO: mkDate(5, 18), createdAtISO: now.toISOString() },
        { id: crypto.randomUUID(), title: 'UX Workshop', category: 'Workshop', location: 'Studio B', description: 'Hands-on session on design systems.', dateISO: mkDate(8, 9), createdAtISO: now.toISOString() },
        { id: crypto.randomUUID(), title: 'Web Sprint', category: 'Workshop', location: 'Lt-2', description: 'CCSIT has organized an event to give to platform to students to showcase their skill', dateISO: mkDate(1, 16), createdAtISO: now.toISOString() },
        { id: crypto.randomUUID(), title: 'SIH Meetup', category: 'Meetup', location:'Class-Room', description: 'to discuss the about the Project', dateISO: mkDate(2,30), createdAtISO: now.toISOString()},
      ];
      saveEvents();
    }

    // Sort events by date ascending
    function sortEvents() {
      events.sort((a,b) => new Date(a.dateISO) - new Date(b.dateISO));
    }

    // Compute cards KPIs
    function updateKPIs() {
      const upcoming = events.filter(e => isFuture(e.dateISO)).length;
      $('#kpiUpcoming').textContent = upcoming;
      // This week (Mon-Sun)
      const d = new Date();
      const day = (d.getDay() + 6) % 7; // Mon=0
      const monday = new Date(d); monday.setDate(d.getDate() - day); monday.setHours(0,0,0,0);
      const sunday = new Date(monday); sunday.setDate(monday.getDate() + 6); sunday.setHours(23,59,59,999);
      const inWeek = events.filter(e => {
        const t = new Date(e.dateISO).getTime();
        return t >= monday.getTime() && t <= sunday.getTime();
      }).length;
      $('#kpiWeek').textContent = inWeek;
    }

    function renderCards() {
      sortEvents();
      const container = $('#cards');
      container.innerHTML = '';

      const query = $('#search').value.trim().toLowerCase();
      const cat = $('#filterCategory').value;
      const time = $('#filterTime').value; // all | upcoming | week | past

      const d = new Date();
      const day = (d.getDay() + 6) % 7; // Mon=0
      const monday = new Date(d); monday.setDate(d.getDate() - day); monday.setHours(0,0,0,0);
      const sunday = new Date(monday); sunday.setDate(monday.getDate() + 6); sunday.setHours(23,59,59,999);

      const filtered = events.filter(e => {
        const hay = (e.title + ' ' + e.location + ' ' + (e.description||'')).toLowerCase();
        if (query && !hay.includes(query)) return false;
        if (cat !== 'all' && e.category !== cat) return false;
        const t = new Date(e.dateISO).getTime();
        if (time === 'upcoming' && t <= Date.now()) return false;
        if (time === 'past' && t > Date.now()) return false;
        if (time === 'week' && (t < monday.getTime() || t > sunday.getTime())) return false;
        return true;
      });

      filtered.forEach(e => container.appendChild(renderCard(e)));

      // Spotlight highlight class on the nearest future event card
      const next = events.find(e => new Date(e.dateISO).getTime() > Date.now());
      if (next) {
        const el = container.querySelector(`[data-id="${next.id}"] .card-face.front`);
        if (el) el.classList.add('spotlight');
      }

      updateKPIs();
      animateOnScroll();
    }

    function renderCard(evt) {
      const grid = document.createElement('div');
      grid.className = 'card';
      grid.setAttribute('data-id', evt.id);

      const inner = document.createElement('div');
      inner.className = 'card-inner';

      // FRONT
      const front = document.createElement('article');
      front.className = 'card-face front';
      front.innerHTML = `
        <div style="display:flex; align-items:center; justify-content:space-between; gap:.5rem;">
          <div class="badge">${evt.category}</div>
          <div class="muted countdown" data-countdown></div>
        </div>
        <div>
          <div class="title">${escapeHTML(evt.title)}</div>
          <div class="meta">
            <span>📍 ${escapeHTML(evt.location)}</span>
            <span class="dot"></span>
            <span>🗓️ ${fmtDate(evt.dateISO)}</span>
          </div>
        </div>
        <div class="card-actions">
          <button class="icon-btn" data-flip>Flip</button>
          <div style="display:flex; gap:.4rem;">
            <button class="icon-btn" data-edit>Edit</button>
            <button class="icon-btn" data-delete>Delete</button>
          </div>
        </div>
        <div class="progress" title="Progress until event time">
          <div class="bar" data-progress></div>
        </div>
      `;

      // BACK
      const back = document.createElement('article');
      back.className = 'card-face back';
      back.innerHTML = `
        <div style="display:flex; align-items:center; justify-content:space-between; gap:.5rem;">
          <div class="badge">Details</div>
          <button class="icon-btn" data-flip>↩</button>
        </div>
        <div>
          <div class="title">${escapeHTML(evt.title)}</div>
          <p class="muted" style="margin:.25rem 0 0;">${escapeHTML(evt.description || 'No description.')}</p>
        </div>
        <div class="card-actions" style="justify-content:flex-end;">
          <button class="icon-btn" data-edit>Edit</button>
          <button class="icon-btn" data-delete>Delete</button>
        </div>
      `;

      inner.appendChild(front);
      inner.appendChild(back);
      grid.appendChild(inner);

      // Interactions
      grid.addEventListener('click', (e) => {
        const tgt = e.target.closest('button');
        if (!tgt) return;
        if (tgt.hasAttribute('data-flip')) {
          grid.classList.toggle('flip');
        } else if (tgt.hasAttribute('data-delete')) {
          confirmDelete(evt.id, evt.title);
        } else if (tgt.hasAttribute('data-edit')) {
          openModal(evt);
        }
      });

      inner.addEventListener('dblclick', () => grid.classList.toggle('flip'));

      return grid;
    }

    function renderSpotlight() {
      const next = events
        .filter(e => new Date(e.dateISO).getTime() > Date.now())
        .sort((a,b) => new Date(a.dateISO) - new Date(b.dateISO))[0];

      const title = $('#spotlightTitle');
      const meta = $('#spotlightMeta');
      const bar = $('#spotlightBar');
      const wrap = $('#spotlightCountdown');

      if (!next) {
        title.textContent = 'No upcoming events yet';
        meta.textContent = '';
        bar.style.width = '0%';
        wrap.innerHTML = `<div class="box"><div class="num">--</div><div class="muted">Days</div></div>
          <div class="box"><div class="num">--</div><div class="muted">Hours</div></div>
          <div class="box"><div class="num">--</div><div class="muted">Minutes</div></div>
          <div class="box"><div class="num">--</div><div class="muted">Seconds</div></div>`;
        return;
      }
      title.textContent = next.title;
      meta.textContent = `${fmtDate(next.dateISO)} • ${next.location} • ${next.category}`;

      // Update countdown UI
      const { d, h, m, s } = diffTime(next.dateISO);
      wrap.innerHTML = `
        <div class="box"><div class="num">${d}</div><div class="muted">Days</div></div>
        <div class="box"><div class="num">${h}</div><div class="muted">Hours</div></div>
        <div class="box"><div class="num">${m}</div><div class="muted">Minutes</div></div>
        <div class="box"><div class="num">${s}</div><div class="muted">Seconds</div></div>`;

      // Progress from createdAt -> event date
      const start = new Date(next.createdAtISO).getTime();
      const end = new Date(next.dateISO).getTime();
      const now = Date.now();
      const pct = Math.min(100, Math.max(0, ((now - start) / (end - start)) * 100));
      bar.style.width = pct + '%';
    }

    // Countdown helper
    function pad(n){ return String(n).padStart(2, '0'); }
    function diffTime(dateISO) {
      const t = new Date(dateISO).getTime() - Date.now();
      const T = Math.max(0, t);
      const d = Math.floor(T / (1000*60*60*24));
      const h = Math.floor((T % (1000*60*60*24)) / (1000*60*60));
      const m = Math.floor((T % (1000*60*60)) / (1000*60));
      const s = Math.floor((T % (1000*60)) / 1000);
      return { d: pad(d), h: pad(h), m: pad(m), s: pad(s) };
    }

    // Update countdowns across cards every second
    function tick() {
      $$('#cards [data-countdown]').forEach(el => {
        const id = el.closest('.card').getAttribute('data-id');
        const evt = events.find(x => x.id === id);
        if (!evt) return;
        if (new Date(evt.dateISO).getTime() <= Date.now()) {
          el.textContent = 'Started';
        } else {
          const { d, h, m, s } = diffTime(evt.dateISO);
          el.textContent = `${d}d ${h}h ${m}m ${s}s`;
        }
        // Update each card progress too
        const start = new Date(evt.createdAtISO).getTime();
        const end = new Date(evt.dateISO).getTime();
        const now = Date.now();
        const pct = Math.min(100, Math.max(0, ((now - start) / (end - start)) * 100));
        const bar = el.closest('.card-face').querySelector('[data-progress]');
        if (bar) bar.style.width = pct + '%';
      });

      renderSpotlight();
    }
    function openModal(editEvent=null) {
      $('#modalTitle').textContent = editEvent ? 'Edit Event' : 'Create Event';
      $('#submitEvent').textContent = editEvent ? 'Save Changes' : 'Create Event';

      // Reset form
      $('#eventForm').reset();
      $$('.error').forEach(e => e.textContent = '');

      if (editEvent) {
        $('#title').value = editEvent.title;
        $('#category').value = editEvent.category;
        const d = new Date(editEvent.dateISO);
        $('#date').value = d.toISOString().slice(0,10);
        $('#time').value = d.toTimeString().slice(0,5);
        $('#location').value = editEvent.location;
        $('#description').value = editEvent.description || '';
        $('#eventForm').setAttribute('data-edit-id', editEvent.id);
      } else {
        $('#eventForm').removeAttribute('data-edit-id');
      }

      showBackdrop('#modalBackdrop');
    }

    function validateForm() {
      let valid = true;
      const setErr = (name, msg) => { const el = document.querySelector(`[data-error-for="${name}"]`); if (el) el.textContent = msg || ''; };
      const title = $('#title').value.trim();
      const category = $('#category').value;
      const date = $('#date').value;
      const time = $('#time').value;
      const location = $('#location').value.trim();

      setErr('title'); setErr('category'); setErr('date'); setErr('time'); setErr('location');

      if (!title) { setErr('title', 'Title is required'); valid = false; }
      if (!category) { setErr('category', 'Choose a category'); valid = false; }
      if (!date) { setErr('date', 'Select a date'); valid = false; }
      if (!time) { setErr('time', 'Select a time'); valid = false; }
      if (!location) { setErr('location', 'Location is required'); valid = false; }

      if (date && time) {
        const dt = new Date(`${date}T${time}:00`);
        if (isNaN(dt.getTime())) { setErr('date', 'Invalid date/time'); valid = false; }
        else if (dt.getTime() < Date.now() - 60000) { setErr('date', 'Date/time must be in the future'); valid = false; }
      }

      return valid;
    }

    function submitForm(e) {
      e.preventDefault();
      if (!validateForm()) return;

      const title = $('#title').value.trim();
      const category = $('#category').value;
      const date = $('#date').value;
      const time = $('#time').value;
      const location = $('#location').value.trim();
      const description = $('#description').value.trim();
      const dateISO = new Date(`${date}T${time}:00`).toISOString();

      const editId = $('#eventForm').getAttribute('data-edit-id');
      if (editId) {
        const idx = events.findIndex(e => e.id === editId);
        if (idx !== -1) {
          events[idx] = { ...events[idx], title, category, location, description, dateISO };
        }
      } else {
        events.push({ id: crypto.randomUUID(), title, category, location, description, dateISO, createdAtISO: new Date().toISOString() });
      }

      saveEvents();
      hideBackdrop('#modalBackdrop');
      renderCards();
      // Micro success toast
      toast('Event saved');
    }

    function confirmDelete(id, title) {
      deleteTargetId = id;
      $('#confirmText').textContent = `Delete "${title}"? This cannot be undone.`;
      showBackdrop('#confirmBackdrop');
    }

    function doDelete() {
      if (!deleteTargetId) return;
      events = events.filter(e => e.id !== deleteTargetId);
      saveEvents();
      renderCards();
      hideBackdrop('#confirmBackdrop');
      toast('Event deleted');
    }
    function addRipples() {
      document.body.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-ripple]');
        if (!btn) return;
        const ripple = document.createElement('span');
        ripple.className = 'ripple';
        btn.appendChild(ripple);
        setTimeout(() => ripple.remove(), 600);
      });
    }

    // Typing effect for hero title
    function typingEffect() {
      const el = $('#typed');
      const txt = 'Smart Event Management Dashboard';
      let i = 0;
      const tick = () => {
        el.textContent = txt.slice(0, i++);
        if (i <= txt.length) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    }

    // Smooth scroll active link highlight
    function navActiveOnScroll() {
      const sections = ['home','events','spotlight','about'].map(id => document.getElementById(id));
      const onScroll = () => {
        const y = window.scrollY + 90;
        let active = 'home';
        sections.forEach(sec => { if (sec && sec.offsetTop <= y) active = sec.id; });
        $$('.nav-link').forEach(a => a.classList.toggle('active', a.getAttribute('href') === '#' + active));
        // back to top
        $('#toTop').classList.toggle('show', window.scrollY > 500);
      };
      document.addEventListener('scroll', onScroll, { passive: true });
      onScroll();
    }

    // Simple intersection animation
    function animateOnScroll() {
      const els = $$('.card, .spotlight-card');
      const io = new IntersectionObserver((entries, obs) => {
        entries.forEach(en => {
          if (en.isIntersecting) {
            en.target.style.animation = 'fadeUp .5s ease both';
            obs.unobserve(en.target);
          }
        });
      }, { threshold: .1 });
      els.forEach(el => io.observe(el));
    }

    // Toast notification
    function toast(msg) {
      const t = document.createElement('div');
      t.textContent = msg;
      t.style.cssText = `position:fixed;left:50%;bottom:24px;transform:translateX(-50%);background:linear-gradient(135deg,var(--accent),var(--accent-2));color:white;padding:.6rem 1rem;border-radius:999px;box-shadow:var(--shadow);z-index:70;opacity:0;transition:opacity .2s, transform .2s;`;
      document.body.appendChild(t);
      requestAnimationFrame(() => { t.style.opacity = 1; t.style.transform = 'translateX(-50%) translateY(-6px)'; });
      setTimeout(() => { t.style.opacity = 0; t.style.transform = 'translateX(-50%) translateY(0)'; setTimeout(()=>t.remove(), 200); }, 1400);
    }

    function showBackdrop(sel) {
      const el = $(sel);
      el.classList.add('show');
      el.setAttribute('aria-hidden', 'false');
    }
    function hideBackdrop(sel) {
      const el = $(sel);
      el.classList.remove('show');
      el.setAttribute('aria-hidden', 'true');
    }


    function escapeHTML(str) {
      return String(str)
        .replaceAll('&', '&amp;')
        .replaceAll('<', '&lt;')
        .replaceAll('>', '&gt;')
        .replaceAll('"', '&quot;')
        .replaceAll("'", '&#039;');
    }

    function init() {
      loadTheme();
      loadEvents();
      renderCards();
      renderSpotlight();
      typingEffect();
      navActiveOnScroll();
      addRipples();
      animateOnScroll();

      // Theme toggle
      $('#themeToggle').addEventListener('click', toggleTheme);

      // Open modal
      $('#openCreate').addEventListener('click', () => openModal());
      $('#openCreate2').addEventListener('click', () => openModal());
      $('#closeModal').addEventListener('click', () => hideBackdrop('#modalBackdrop'));
      $('#cancelModal').addEventListener('click', () => hideBackdrop('#modalBackdrop'));

      // Form submit
      $('#eventForm').addEventListener('submit', submitForm);

      // Confirm delete
      $('#cancelDelete').addEventListener('click', () => hideBackdrop('#confirmBackdrop'));
      $('#confirmDelete').addEventListener('click', doDelete);

      // Filters
      $('#search').addEventListener('input', renderCards);
      $('#filterCategory').addEventListener('change', renderCards);
      $('#filterTime').addEventListener('change', renderCards);
      $('#clearFilters').addEventListener('click', () => {
        $('#search').value = '';
        $('#filterCategory').value = 'all';
        $('#filterTime').value = 'all';
        renderCards();
      });

      // Back to top
      $('#toTop').addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));

      // Global countdown tick
      setInterval(tick, 1000);
    }

    document.addEventListener('DOMContentLoaded', init);

    const style = document.createElement('style');
    style.textContent = `
      @keyframes fadeUp { from { opacity: 0; transform: translateY(8px);} to { opacity: 1; transform: translateY(0);} }
    `;
    document.head.appendChild(style);