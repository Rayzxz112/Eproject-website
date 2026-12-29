
'use strict';

(function () {
  document.documentElement.classList.add('js');

  const $ = sel => document.querySelector(sel);
  const $$ = sel => Array.from(document.querySelectorAll(sel));
  const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, ch => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[ch]));
  }

  const menuToggle = $('#menuToggle');
  const navLinks = $('#navLinks');
  const header = $('header');
  const topBtn = $('#topBtn');

  
  function closeMenu() {
    if (!navLinks || !menuToggle) return;
    navLinks.classList.remove('open');
    menuToggle.setAttribute('aria-expanded', 'false');
  }
  if (menuToggle && navLinks) {
    menuToggle.addEventListener('click', () => {
      const open = navLinks.classList.toggle('open');
      menuToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    navLinks.querySelectorAll('a[href^="#"]').forEach(a => {
      a.addEventListener('click', closeMenu);
    });
  }

  
  const toast = $('#toast');
  let toastTimer;
  function showToast(msg) {
    if (!toast) return;
    toast.textContent = msg;
    toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('show'), 2000);
  }

  
  const CART_KEY = 'bakersBitesCart';
  const cartCountEl = $('#cartCount');
  const cartBody = $('#cartBody');
  const cartTotalEl = $('#cartTotal');
  const cartDrawer = $('#cartDrawer');
  const cartOverlay = $('#cartOverlay');
  const cartToggle = $('#cartToggle');
  const cartClose = $('#cartClose');
  const checkoutBtn = $('#checkoutBtn');

  
  function loadCart() {
    try {
      const data = JSON.parse(localStorage.getItem(CART_KEY) || '[]');
      if (!Array.isArray(data)) return [];
      return data
        .filter(i => i && typeof i.name === 'string' && i.name.trim())
        .map(i => ({
          name: i.name.trim().slice(0, 120),
          price: Math.max(0, Number(i.price) || 0),
          img: typeof i.img === 'string' && /^https?:\/\//.test(i.img) ? i.img : '',
          qty: Math.max(1, Math.min(99, Math.floor(Number(i.qty) || 1)))
        }));
    } catch (_) {
      return [];
    }
  }
  let cart = loadCart();
  const money = n => 'Rs. ' + Number(n).toLocaleString('en-PK');
  const parsePrice = el => Number((el ? el.textContent : '').replace(/[^0-9.]/g, '')) || 0;

  function saveCart() {
    try { localStorage.setItem(CART_KEY, JSON.stringify(cart)); } catch (_) {}
  }

  function renderCart() {
    if (!cartCountEl || !cartTotalEl || !cartBody || !checkoutBtn) return;
    const count = cart.reduce((sum, i) => sum + i.qty, 0);
    const total = cart.reduce((sum, i) => sum + i.price * i.qty, 0);
    cartCountEl.textContent = count;
    cartTotalEl.textContent = money(total);
    checkoutBtn.disabled = cart.length === 0;

    if (!cart.length) {
      cartBody.innerHTML = '<div class="cart-empty"><span class="icon">🛒</span><p>Your cart is empty.</p><p>Browse the menu and add your favourites!</p></div>';
      return;
    }
    cartBody.innerHTML = cart.map((item, idx) => `
      <div class="cart-item">
        ${item.img ? `<img src="${escapeHtml(item.img)}" alt="">` : ''}
        <div class="cart-item-info">
          <h4>${escapeHtml(item.name)}</h4>
          <div class="unit-price">${money(item.price)} each</div>
          <div class="qty">
            <button type="button" data-cart-act="dec" data-idx="${idx}" aria-label="Decrease quantity">&minus;</button>
            <span>${item.qty}</span>
            <button type="button" data-cart-act="inc" data-idx="${idx}" aria-label="Increase quantity">+</button>
            <button type="button" class="remove-btn" data-cart-act="remove" data-idx="${idx}">Remove</button>
          </div>
        </div>
        <div class="line-total">${money(item.price * item.qty)}</div>
      </div>`).join('');
  }

  function openCart() {
    closeMenu();
    renderCart();
    if (cartDrawer) {
      cartDrawer.classList.add('open');
      cartDrawer.setAttribute('aria-hidden', 'false');
    }
    if (cartOverlay) cartOverlay.classList.add('show');
    if (cartClose) cartClose.focus();
  }
  function closeCart() {
    if (!cartDrawer || !cartDrawer.classList.contains('open')) return;
    cartDrawer.classList.remove('open');
    cartDrawer.setAttribute('aria-hidden', 'true');
    if (cartOverlay) cartOverlay.classList.remove('show');
  }

  if (cartToggle) cartToggle.addEventListener('click', openCart);
  if (cartClose) cartClose.addEventListener('click', closeCart);
  if (cartOverlay) cartOverlay.addEventListener('click', closeCart);

  document.addEventListener('click', e => {
    const btn = e.target.closest('.add-btn');
    if (!btn) return;
    const itemEl = btn.closest('.menu-item');
    if (!itemEl) return;
    const name = itemEl.dataset.name || (itemEl.querySelector('h3') || {}).textContent || 'Item';
    const cleanName = name.trim();
    const price = parsePrice(itemEl.querySelector('.price'));
    const imgEl = itemEl.querySelector('.card-img img');
    const img = imgEl ? imgEl.getAttribute('src') || '' : '';

    const existing = cart.find(i => i.name === cleanName);
    if (existing) existing.qty = Math.min(99, existing.qty + 1);
    else cart.push({ name: cleanName, price, img, qty: 1 });
    saveCart();
    renderCart();

    const original = btn.dataset.originalLabel || btn.textContent;
    btn.dataset.originalLabel = original;
    btn.textContent = 'Added!';
    btn.disabled = true;
    showToast(cleanName + ' added to cart.');
    setTimeout(() => { btn.textContent = original; btn.disabled = false; }, 700);
  });

  if (cartBody) {
    cartBody.addEventListener('click', e => {
      const btn = e.target.closest('[data-cart-act]');
      if (!btn) return;
      const idx = Number(btn.dataset.idx);
      const item = cart[idx];
      if (!item) return;
      if (btn.dataset.cartAct === 'inc') item.qty = Math.min(99, item.qty + 1);
      else if (btn.dataset.cartAct === 'dec') {
        item.qty--;
        if (item.qty <= 0) cart.splice(idx, 1);
      } else if (btn.dataset.cartAct === 'remove') cart.splice(idx, 1);
      saveCart();
      renderCart();
    });
  }

  if (checkoutBtn) {
    checkoutBtn.addEventListener('click', () => {
      if (!cart.length) return;
      const total = cart.reduce((sum, i) => sum + i.price * i.qty, 0);
      const summary = 'Order:\n' + cart.map(i => `${i.qty} x ${i.name} (${money(i.price * i.qty)})`).join('\n') + `\nTotal: ${money(total)}`;
      const messageField = $('#message');
      
      if (messageField) {
        const existing = messageField.value.trim();
        messageField.value = existing ? existing + '\n\n' + summary : summary;
      }
      cart = [];
      saveCart();
      renderCart();
      closeCart();
      showToast('Cart added to the contact form. Total ' + money(total) + '.');
      const contact = $('#contact');
      if (contact) contact.scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth' });
    });
  }
  renderCart();

  
  const filterBtns = $$('.filter-btn');
  const menuItems = $$('#menuGrid .menu-item');
  const searchBox = $('#searchBox');
  const noResult = $('#noResult');
  let activeFilter = 'all';

  function applyMenuFilters() {
    const q = (searchBox ? searchBox.value : '').trim().toLowerCase();
    let visible = 0;
    menuItems.forEach(item => {
      const cat = (item.dataset.category || '').toLowerCase();
      const name = (item.dataset.name || (item.querySelector('h3') || {}).textContent || '').toLowerCase();
      const show = (activeFilter === 'all' || cat === activeFilter) && (!q || name.includes(q));
      item.style.display = show ? '' : 'none';
      if (show) visible++;
    });
    if (noResult) noResult.classList.toggle('show', visible === 0);
  }
  filterBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      filterBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      activeFilter = btn.dataset.filter || 'all';
      applyMenuFilters();
    });
  });
  if (searchBox) searchBox.addEventListener('input', applyMenuFilters);

  
  const lightbox = $('#lightbox');
  const lbImg = $('#lbImg');
  const lbClose = $('#lbClose');
  const gallery = $('#gallery');

  function closeLightbox() {
    if (!lightbox || !lightbox.classList.contains('show')) return;
    lightbox.classList.remove('show');
    lightbox.setAttribute('aria-hidden', 'true');
    if (lbImg) lbImg.src = '';
  }
  if (gallery && lightbox && lbImg) {
    gallery.addEventListener('click', e => {
      const item = e.target.closest('.gallery-item');
      if (!item) return;
      const img = item.querySelector('img');
      if (!img || !img.getAttribute('src')) return;
      lbImg.src = img.src;
      lbImg.alt = img.alt || 'Gallery image';
      lightbox.classList.add('show');
      lightbox.setAttribute('aria-hidden', 'false');
    });
    if (lbClose) lbClose.addEventListener('click', closeLightbox);
    lightbox.addEventListener('click', e => { if (e.target === lightbox) closeLightbox(); });
  }

 
  const counters = $$('.num[data-target]');
  const stats = $('#stats');
  let statsDone = false;
  function runCounters() {
    if (statsDone || !stats || !counters.length) return;
    if (stats.getBoundingClientRect().top > window.innerHeight - 80) return;
    statsDone = true;
    counters.forEach(counter => {
      const target = Number(counter.dataset.target) || 0;
      if (reducedMotion()) {
        counter.textContent = target.toLocaleString('en-PK');
        return;
      }
      const duration = 1600;
      const start = performance.now();
      function tick(now) {
        const progress = Math.min((now - start) / duration, 1);
        counter.textContent = Math.floor(target * progress).toLocaleString('en-PK');
        if (progress < 1) requestAnimationFrame(tick);
        else counter.textContent = target.toLocaleString('en-PK');
      }
      requestAnimationFrame(tick);
    });
  }

  
  const sections = ['home', 'menu', 'about', 'contact'];
  const navAnchors = $$('.nav-link');
  function setActiveLink() {
    let current = 'home';
    sections.forEach(id => {
      const el = document.getElementById(id);
      if (el && el.getBoundingClientRect().top <= 140) current = id;
    });
    navAnchors.forEach(a => a.classList.toggle('active', a.getAttribute('href') === '#' + current));
  }
  function onScroll() {
    const y = window.scrollY || window.pageYOffset;
    if (header) header.classList.toggle('scrolled', y > 20);
    if (topBtn) topBtn.classList.toggle('show', y > 500);
    setActiveLink();
    runCounters();
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
  if (topBtn) topBtn.addEventListener('click', () => window.scrollTo({ top: 0, behavior: reducedMotion() ? 'auto' : 'smooth' }));

  
  const form = $('#contactForm');
  const successMsg = $('#successMsg');
  const isValidEmail = email => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  let successTimer;
  function showError(id, show) {
    const el = document.getElementById(id);
    if (el) el.classList.toggle('show', !!show);
  }
  if (form) {
    form.addEventListener('submit', e => {
      e.preventDefault();
      const name = ($('#name') || {}).value || '';
      const email = (($('#email') || {}).value || '').trim();
      const phone = (($('#phone') || {}).value || '').trim();
      const message = (($('#message') || {}).value || '').trim();

      const nameOk = name.trim().length >= 3;
      const emailOk = isValidEmail(email);
      const phoneOk = /^\d{11}$/.test(phone);
      const messageOk = message.length >= 10;

      showError('nameError', !nameOk);
      showError('emailError', !emailOk);
      showError('phoneError', !phoneOk);
      showError('messageError', !messageOk);

      if (nameOk && emailOk && phoneOk && messageOk) {
        if (successMsg) {
          successMsg.classList.add('show');
          clearTimeout(successTimer);
          successTimer = setTimeout(() => successMsg.classList.remove('show'), 5000);
        }
        form.reset();
        showToast('Message sent successfully!');
      }
    });
  }

  
  $$('.card-img img, .gallery-item img, .split-img img').forEach(img => {
    const fallback = () => { if (img.parentElement) img.parentElement.classList.add('img-fallback'); };
    img.addEventListener('error', fallback);
    if (img.complete && img.naturalWidth === 0) fallback();
  });
  const heroVideo = $('video.hero-bg');
  if (heroVideo) {
    heroVideo.addEventListener('error', () => { heroVideo.style.display = 'none'; }, true);
  }

  const revealTargets = $$('.section-title, .feature, .testimonial, .split-img, .info-card, .form-box, .gallery-item');
  if ('IntersectionObserver' in window && !reducedMotion()) {
    revealTargets.forEach(el => el.classList.add('reveal'));
    const observer = new IntersectionObserver((entries, obs) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('visible');
          obs.unobserve(entry.target);
        }
      });
    }, { threshold: 0.1, rootMargin: '0px 0px -30px 0px' });
    revealTargets.forEach(el => observer.observe(el));
  }

  
  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape') return;
    closeCart();
    closeLightbox();
    closeMenu();
  });
  const yearEl = $('#year');
  if (yearEl) yearEl.textContent = new Date().getFullYear();
})();
