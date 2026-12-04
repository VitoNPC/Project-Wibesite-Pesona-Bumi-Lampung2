/* ==========================================================================
   PESONA BUMI LAMPUNG — SCRIPT INTERAKSI & SISTEM PEMESANAN
   Vanilla JavaScript (ES6+) tanpa framework frontend
   ========================================================================== */

(function () {
  'use strict';

  const STORAGE_KEYS = {
    THEME: 'pbl_theme',
    CART: 'pbl_cart',
    LAST_BOOKING: 'pbl_last_booking_code',
    ADMIN_TOKEN: 'pbl_admin_token'
  };

  // ========================================================================
  // 1. UTILITAS UMUM
  // ========================================================================
  const formatRupiah = (amount) => {
    const num = Number(amount) || 0;
    return 'Rp ' + num.toLocaleString('id-ID');
  };

  const escapeHtml = (str) => {
    if (str === null || str === undefined) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  };

  const formatDateId = (dateStr) => {
    if (!dateStr) return '-';
    const d = new Date(dateStr);
    if (Number.isNaN(d.getTime())) return dateStr;
    return d.toLocaleDateString('id-ID', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    });
  };

  const getQueryParam = (name) => {
    const params = new URLSearchParams(window.location.search);
    return params.get(name);
  };

  const statusBadgeHtml = (status) => {
    const s = String(status || 'pending').toLowerCase();
    const map = {
      paid: { cls: 'status-paid', label: 'Pembayaran Berhasil (Paid)' },
      pending: { cls: 'status-pending', label: 'Menunggu Pembayaran (Pending)' },
      failed: { cls: 'status-failed', label: 'Pembayaran Gagal (Failed)' },
      expired: { cls: 'status-expired', label: 'Transaksi Kedaluwarsa (Expired)' },
      cancelled: { cls: 'status-cancelled', label: 'Dibatalkan (Cancelled)' }
    };
    const info = map[s] || map.pending;
    return `<span class="status-badge ${info.cls}">${info.label}</span>`;
  };

  // Toast Notification
  const ensureToastContainer = () => {
    let container = document.getElementById('toastContainer');
    if (!container) {
      container = document.createElement('div');
      container.id = 'toastContainer';
      container.className = 'toast-container';
      document.body.appendChild(container);
    }
    return container;
  };

  const showToast = (title, message = '', type = 'info') => {
    const container = ensureToastContainer();
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.innerHTML = `
      <strong style="display:block;font-size:0.94rem;margin-bottom:2px;">${escapeHtml(title)}</strong>
      ${message ? `<span style="font-size:0.85rem;color:var(--text-muted);">${escapeHtml(message)}</span>` : ''}
    `;
    container.appendChild(toast);
    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateY(10px)';
      toast.style.transition = '0.25s ease';
      setTimeout(() => toast.remove(), 260);
    }, 4200);
  };

  // API Helper — secara otomatis terhubung ke backend Node.js Express
  const apiBase = window.location.protocol === 'file:' ? 'http://localhost:3000' : '';

  const apiRequest = async (path, options = {}) => {
    const headers = Object.assign({ 'Content-Type': 'application/json' }, options.headers || {});
    const res = await fetch(`${apiBase}${path}`, Object.assign({}, options, { headers }));
    const contentType = res.headers.get('content-type') || '';
    const data = contentType.includes('application/json') ? await res.json() : await res.text();
    if (!res.ok) {
      const msg = (data && data.message) ? data.message : `Permintaan gagal (HTTP ${res.status})`;
      throw new Error(msg);
    }
    return data;
  };

  // Fetch destinasi dari backend jika tersedia, fallback ke data katalog lokal
  const loadDestinations = async () => {
    try {
      const res = await apiRequest('/api/destinations');
      if (res && Array.isArray(res.data) && res.data.length > 0) {
        return res.data;
      }
    } catch (_) {
      // Mode preview statis jika server backend belum dijalankan
    }
    return window.PBL_DATA ? window.PBL_DATA.destinations : [];
  };

  // ========================================================================
  // 2. THEME (DARK / LIGHT MODE), NAVBAR, PRELOADER & BACK TO TOP
  // ========================================================================
  const initTheme = () => {
    const saved = localStorage.getItem(STORAGE_KEYS.THEME) || 'light';
    document.documentElement.setAttribute('data-theme', saved);

    const toggleBtn = document.getElementById('themeToggle');
    if (toggleBtn) {
      const updateIcon = () => {
        const current = document.documentElement.getAttribute('data-theme');
        toggleBtn.setAttribute('aria-label', current === 'dark' ? 'Aktifkan Light Mode' : 'Aktifkan Dark Mode');
        toggleBtn.innerHTML = current === 'dark'
          ? '<i data-lucide="sun"></i>'
          : '<i data-lucide="moon"></i>';
        if (window.lucide) window.lucide.createIcons();
      };
      updateIcon();
      toggleBtn.addEventListener('click', () => {
        const next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
        document.documentElement.setAttribute('data-theme', next);
        localStorage.setItem(STORAGE_KEYS.THEME, next);
        updateIcon();
      });
    }
  };

  const initNavbar = () => {
    const navbar = document.querySelector('.navbar');
    const toggle = document.getElementById('navToggle');
    const menu = document.getElementById('navMenu');

    if (navbar) {
      window.addEventListener('scroll', () => {
        navbar.classList.toggle('scrolled', window.scrollY > 24);
      }, { passive: true });
    }

    if (toggle && menu) {
      toggle.addEventListener('click', () => {
        const isOpen = menu.classList.toggle('open');
        toggle.setAttribute('aria-expanded', String(isOpen));
      });
      menu.querySelectorAll('a').forEach((link) => {
        link.addEventListener('click', () => menu.classList.remove('open'));
      });
    }
  };

  const initPreloader = () => {
    const preloader = document.getElementById('preloader');
    if (!preloader) return;
    const hide = () => preloader.classList.add('hidden');
    window.addEventListener('load', () => setTimeout(hide, 220));
    setTimeout(hide, 1400);
  };

  const initBackToTop = () => {
    const btn = document.getElementById('backToTop');
    if (!btn) return;
    window.addEventListener('scroll', () => {
      btn.classList.toggle('visible', window.scrollY > 360);
    }, { passive: true });
    btn.addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  };

  const initScrollReveal = () => {
    const items = document.querySelectorAll('.reveal');
    if (!items.length) return;
    if (!('IntersectionObserver' in window)) {
      items.forEach((el) => el.classList.add('revealed'));
      return;
    }
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('revealed');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12 });
    items.forEach((el) => observer.observe(el));
  };

  // ========================================================================
  // 3. KERANJANG PEMESANAN (LOCAL STORAGE)
  // ========================================================================
  const getCart = () => {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.CART);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch (_) {
      return [];
    }
  };

  const saveCart = (cart) => {
    localStorage.setItem(STORAGE_KEYS.CART, JSON.stringify(cart));
    updateCartBadge();
  };

  const updateCartBadge = () => {
    const badge = document.getElementById('cartBadge');
    if (!badge) return;
    const totalQty = getCart().reduce((sum, item) => sum + (Number(item.quantity) || 0), 0);
    badge.textContent = String(totalQty);
    badge.classList.toggle('empty', totalQty === 0);
  };

  const addToCart = (newItem) => {
    const cart = getCart();
    const idx = cart.findIndex((i) =>
      i.destinationId === newItem.destinationId &&
      i.ticketType === newItem.ticketType &&
      String(i.packageId || '') === String(newItem.packageId || '')
    );
    if (idx >= 0) {
      cart[idx].quantity += newItem.quantity;
    } else {
      cart.push(newItem);
    }
    saveCart(cart);
  };

  // ========================================================================
  // 4. RENDER KARTU DESTINASI REUSABLE
  // ========================================================================
  const renderDestinationCard = (dest) => {
    const fallback = dest.fallback_url || `images/destinasi/${dest.slug}.svg`;
    return `
      <article class="card reveal">
        <div class="card-media">
          <img src="${escapeHtml(dest.image_url)}" data-fallback="${escapeHtml(fallback)}"
               alt="${escapeHtml(dest.name)}" loading="lazy"
               onerror="if(this.src!==this.dataset.fallback)this.src=this.dataset.fallback">
          <span class="card-tag">${escapeHtml(dest.category)}</span>
          <span class="card-rating">★ ${escapeHtml(dest.rating || '4.8')}</span>
        </div>
        <div class="card-body">
          <div class="card-meta">
            <i data-lucide="map-pin" style="width:15px;height:15px;"></i>
            <span>${escapeHtml(dest.location_short)}</span>
          </div>
          <h3 class="card-title">${escapeHtml(dest.name)}</h3>
          <p class="card-text">${escapeHtml(dest.short_description)}</p>
          <div class="card-price-row">
            <span style="color:var(--text-muted);">Tiket Masuk Mulai</span>
            <span class="card-price">${formatRupiah(dest.adult_price)}</span>
          </div>
          <div class="card-actions">
            <a href="detail-destinasi.html?slug=${encodeURIComponent(dest.slug)}" class="btn btn-emerald btn-sm" style="flex:1;">
              Lihat Detail
            </a>
            <a href="pemesanan.html?dest=${encodeURIComponent(dest.slug)}" class="btn btn-primary btn-sm">
              Pesan Tiket
            </a>
            <a href="${escapeHtml(dest.maps_url)}" target="_blank" rel="noopener noreferrer"
               class="btn btn-outline btn-sm" title="Buka di Google Maps">
              <i data-lucide="navigation" style="width:15px;height:15px;"></i> Maps
            </a>
          </div>
        </div>
      </article>
    `;
  };

  // ========================================================================
  // 5. HALAMAN BERANDA (HOME)
  // ========================================================================
  const initHeroCarousel = () => {
    const slides = document.querySelectorAll('.hero-slide');
    const dots = document.querySelectorAll('.hero-dot');
    const prevBtn = document.getElementById('heroPrev');
    const nextBtn = document.getElementById('heroNext');
    if (!slides.length) return;

    let current = 0;
    let timer = null;

    const showSlide = (idx) => {
      current = (idx + slides.length) % slides.length;
      slides.forEach((s, i) => s.classList.toggle('active', i === current));
      dots.forEach((d, i) => d.classList.toggle('active', i === current));
    };

    const resetTimer = () => {
      if (timer) clearInterval(timer);
      timer = setInterval(() => showSlide(current + 1), 6000);
    };

    dots.forEach((d, i) => d.addEventListener('click', () => { showSlide(i); resetTimer(); }));
    if (prevBtn) prevBtn.addEventListener('click', () => { showSlide(current - 1); resetTimer(); });
    if (nextBtn) nextBtn.addEventListener('click', () => { showSlide(current + 1); resetTimer(); });
    resetTimer();
  };

  const initHomePage = async () => {
    initHeroCarousel();
    const destGrid = document.getElementById('homeDestinationsGrid');
    const cultureGrid = document.getElementById('homeCultureGrid');
    const culinaryGrid = document.getElementById('homeCulinaryGrid');
    const galleryGrid = document.getElementById('homeGalleryGrid');

    if (destGrid) {
      const destinations = await loadDestinations();
      const featured = destinations.filter((d) => d.is_featured).slice(0, 6);
      destGrid.innerHTML = featured.map(renderDestinationCard).join('');
    }

    if (cultureGrid && window.PBL_DATA) {
      cultureGrid.innerHTML = window.PBL_DATA.culture.slice(0, 4).map((c) => `
        <article class="card reveal">
          <div class="card-media">
            <img src="${escapeHtml(c.image)}" data-fallback="${escapeHtml(c.fallback)}"
                 alt="${escapeHtml(c.title)}" loading="lazy"
                 onerror="if(this.src!==this.dataset.fallback)this.src=this.dataset.fallback">
            <span class="card-tag">${escapeHtml(c.badge)}</span>
          </div>
          <div class="card-body">
            <h3 class="card-title">${escapeHtml(c.title)}</h3>
            <p class="card-text">${escapeHtml(c.summary)}</p>
          </div>
        </article>
      `).join('');
    }

    if (culinaryGrid && window.PBL_DATA) {
      culinaryGrid.innerHTML = window.PBL_DATA.culinary.slice(0, 4).map((food) => `
        <article class="card reveal">
          <div class="card-media">
            <img src="${escapeHtml(food.image)}" data-fallback="${escapeHtml(food.fallback)}"
                 alt="${escapeHtml(food.name)}" loading="lazy"
                 onerror="if(this.src!==this.dataset.fallback)this.src=this.dataset.fallback">
            <span class="card-tag">Kuliner Khas</span>
          </div>
          <div class="card-body">
            <div class="card-meta">${escapeHtml(food.origin)}</div>
            <h3 class="card-title">${escapeHtml(food.name)}</h3>
            <p class="card-text">${escapeHtml(food.description)}</p>
          </div>
        </article>
      `).join('');
    }

    if (galleryGrid && window.PBL_DATA) {
      galleryGrid.innerHTML = window.PBL_DATA.gallery.slice(0, 8).map((g) => `
        <a href="galeri.html?cat=${encodeURIComponent(g.category)}" class="gallery-item reveal">
          <img src="${escapeHtml(g.image)}" data-fallback="${escapeHtml(g.fallback)}"
               alt="${escapeHtml(g.title)}" loading="lazy"
               onerror="if(this.src!==this.dataset.fallback)this.src=this.dataset.fallback">
          <div class="gallery-caption">
            <span style="font-size:0.76rem;color:var(--gold-bright);font-weight:700;">${escapeHtml(g.category)} • ${escapeHtml(g.location)}</span>
            <strong>${escapeHtml(g.title)}</strong>
          </div>
        </a>
      `).join('');
    }

    if (window.lucide) window.lucide.createIcons();
    initScrollReveal();
  };

  // ========================================================================
  // 6. HALAMAN DESTINASI (SEARCH & FILTER KATEGORI)
  // ========================================================================
  const initDestinationsPage = async () => {
    const grid = document.getElementById('destinationsGrid');
    const searchInput = document.getElementById('destSearch');
    const chips = document.querySelectorAll('#categoryChips .filter-chip');
    const countEl = document.getElementById('destCount');
    if (!grid) return;

    const allDestinations = await loadDestinations();
    let activeCategory = getQueryParam('kategori') || 'Semua';
    let searchQuery = '';

    chips.forEach((chip) => {
      if (chip.dataset.category === activeCategory) {
        chips.forEach((c) => c.classList.remove('active'));
        chip.classList.add('active');
      }
      chip.addEventListener('click', () => {
        chips.forEach((c) => c.classList.remove('active'));
        chip.classList.add('active');
        activeCategory = chip.dataset.category;
        render();
      });
    });

    if (searchInput) {
      searchInput.addEventListener('input', (e) => {
        searchQuery = e.target.value.trim().toLowerCase();
        render();
      });
    }

    const render = () => {
      const filtered = allDestinations.filter((d) => {
        const matchCat = activeCategory === 'Semua' || d.category === activeCategory;
        const matchText = !searchQuery ||
          d.name.toLowerCase().includes(searchQuery) ||
          d.location_short.toLowerCase().includes(searchQuery) ||
          d.short_description.toLowerCase().includes(searchQuery);
        return matchCat && matchText;
      });

      if (countEl) {
        countEl.textContent = `Menampilkan ${filtered.length} dari ${allDestinations.length} destinasi wisata`;
      }

      if (!filtered.length) {
        grid.innerHTML = `
          <div class="panel" style="grid-column:1/-1;text-align:center;padding:48px 24px;">
            <h3>Destinasi tidak ditemukan</h3>
            <p style="color:var(--text-muted);margin:8px 0 18px;">Coba ubah kata kunci pencarian atau pilih kategori lain.</p>
            <button class="btn btn-primary btn-sm" id="resetFilterBtn">Reset Filter</button>
          </div>
        `;
        const resetBtn = document.getElementById('resetFilterBtn');
        if (resetBtn) {
          resetBtn.addEventListener('click', () => {
            activeCategory = 'Semua';
            searchQuery = '';
            if (searchInput) searchInput.value = '';
            chips.forEach((c) => c.classList.toggle('active', c.dataset.category === 'Semua'));
            render();
          });
        }
        return;
      }

      grid.innerHTML = filtered.map(renderDestinationCard).join('');
      if (window.lucide) window.lucide.createIcons();
      initScrollReveal();
    };

    render();
  };

  // ========================================================================
  // 7. HALAMAN DETAIL DESTINASI
  // ========================================================================
  const initDetailPage = async () => {
    const container = document.getElementById('detailContainer');
    if (!container) return;

    const slug = getQueryParam('slug') || 'pulau-pahawang';
    const allDestinations = await loadDestinations();
    const dest = allDestinations.find((d) => d.slug === slug) || allDestinations[0];

    if (!dest) {
      container.innerHTML = '<div class="panel">Data destinasi tidak ditemukan.</div>';
      return;
    }

    const breadcrumbTitle = document.getElementById('breadcrumbTitle');
    const heroTitle = document.getElementById('detailHeroTitle');
    const heroSub = document.getElementById('detailHeroSub');
    if (breadcrumbTitle) breadcrumbTitle.textContent = dest.name;
    if (heroTitle) heroTitle.textContent = dest.name;
    if (heroSub) heroSub.textContent = dest.location_full;
    document.title = `${dest.name} — Pesona Bumi Lampung`;

    const fallback = dest.fallback_url || `images/destinasi/${dest.slug}.svg`;
    const gallery = Array.isArray(dest.gallery_urls) && dest.gallery_urls.length
      ? dest.gallery_urls
      : [dest.image_url];

    container.innerHTML = `
      <div class="booking-layout">
        <div style="display:flex;flex-direction:column;gap:24px;">
          <div class="panel" style="padding:0;overflow:hidden;">
            <div style="position:relative;aspect-ratio:16/9;background:var(--green-deep);">
              <img id="detailMainImg" src="${escapeHtml(gallery[0])}" data-fallback="${escapeHtml(fallback)}"
                   alt="${escapeHtml(dest.name)}" style="width:100%;height:100%;object-fit:cover;"
                   onerror="if(this.src!==this.dataset.fallback)this.src=this.dataset.fallback">
              <span class="card-tag">${escapeHtml(dest.category)}</span>
            </div>
            <div style="display:flex;gap:10px;padding:14px;overflow-x:auto;background:var(--bg-surface-alt);">
              ${gallery.map((imgUrl, idx) => `
                <button type="button" class="detail-thumb" data-img="${escapeHtml(imgUrl)}"
                        style="width:108px;height:68px;flex-shrink:0;border-radius:8px;overflow:hidden;border:2px solid ${idx === 0 ? 'var(--gold-primary)' : 'transparent'};cursor:pointer;padding:0;">
                  <img src="${escapeHtml(imgUrl)}" data-fallback="${escapeHtml(fallback)}" alt="Galeri ${idx + 1}"
                       style="width:100%;height:100%;object-fit:cover;"
                       onerror="if(this.src!==this.dataset.fallback)this.src=this.dataset.fallback">
                </button>
              `).join('')}
            </div>
          </div>

          <div class="panel">
            <h2 style="font-family:var(--font-display);margin-bottom:12px;">Tentang ${escapeHtml(dest.name)}</h2>
            <p style="color:var(--text-muted);margin-bottom:20px;">${escapeHtml(dest.full_description)}</p>

            <div class="grid-2" style="gap:20px;">
              <div>
                <h3 style="font-size:1.05rem;margin-bottom:10px;color:var(--green-primary);">✨ Daya Tarik Utama</h3>
                <ul style="display:flex;flex-direction:column;gap:8px;font-size:0.93rem;">
                  ${(dest.attractions || []).map((a) => `<li>• ${escapeHtml(a)}</li>`).join('')}
                </ul>
              </div>
              <div>
                <h3 style="font-size:1.05rem;margin-bottom:10px;color:var(--ocean-mid);">🧭 Aktivitas Wisata</h3>
                <ul style="display:flex;flex-direction:column;gap:8px;font-size:0.93rem;">
                  ${(dest.activities || []).map((a) => `<li>• ${escapeHtml(a)}</li>`).join('')}
                </ul>
              </div>
              <div>
                <h3 style="font-size:1.05rem;margin-bottom:10px;color:var(--green-primary);">🏕️ Fasilitas Tersedia</h3>
                <ul style="display:flex;flex-direction:column;gap:8px;font-size:0.93rem;">
                  ${(dest.facilities || []).map((f) => `<li>• ${escapeHtml(f)}</li>`).join('')}
                </ul>
              </div>
              <div>
                <h3 style="font-size:1.05rem;margin-bottom:10px;color:var(--gold-deep);">💡 Tips Berkunjung</h3>
                <ul style="display:flex;flex-direction:column;gap:8px;font-size:0.93rem;">
                  ${(dest.tips || []).map((t) => `<li>• ${escapeHtml(t)}</li>`).join('')}
                </ul>
              </div>
            </div>
          </div>

          <div class="panel">
            <h3 style="font-family:var(--font-display);margin-bottom:12px;">Peta Lokasi</h3>
            <p style="color:var(--text-muted);font-size:0.92rem;margin-bottom:14px;">${escapeHtml(dest.location_full)}</p>
            <div style="border-radius:12px;overflow:hidden;border:1px solid var(--border-subtle);aspect-ratio:16/9;">
              <iframe src="${escapeHtml(dest.maps_embed_url)}" width="100%" height="100%" style="border:0;" loading="lazy" allowfullscreen></iframe>
            </div>
          </div>
        </div>

        <aside class="sticky-summary" style="display:flex;flex-direction:column;gap:20px;">
          <div class="panel">
            <span class="section-badge">Informasi Tiket & Paket</span>
            <h3 style="font-family:var(--font-display);font-size:1.45rem;margin-bottom:14px;">Harga Tiket Masuk</h3>
            <div style="display:flex;justify-content:space-between;padding:10px 0;border-bottom:1px solid var(--border-subtle);">
              <span>Tiket Dewasa</span>
              <strong>${formatRupiah(dest.adult_price)} / orang</strong>
            </div>
            <div style="display:flex;justify-content:space-between;padding:10px 0;border-bottom:1px solid var(--border-subtle);margin-bottom:16px;">
              <span>Tiket Anak-anak</span>
              <strong>${formatRupiah(dest.child_price)} / orang</strong>
            </div>

            ${(dest.packages || []).length ? `
              <h4 style="font-size:0.95rem;margin-bottom:10px;">Paket Wisata Unggulan:</h4>
              ${dest.packages.map((pkg) => `
                <div style="background:var(--bg-surface-alt);padding:14px;border-radius:10px;margin-bottom:14px;border:1px solid var(--border-gold);">
                  <strong style="display:block;">${escapeHtml(pkg.name)}</strong>
                  <small style="color:var(--text-muted);display:block;margin:4px 0;">Durasi: ${escapeHtml(pkg.duration)}</small>
                  <strong style="color:var(--green-primary);">${formatRupiah(pkg.price_per_person)} / orang</strong>
                </div>
              `).join('')}
            ` : ''}

            <div style="display:flex;flex-direction:column;gap:10px;">
              <a href="pemesanan.html?dest=${encodeURIComponent(dest.slug)}" class="btn btn-primary" style="width:100%;">
                Pesan Tiket & Paket Sekarang
              </a>
              <a href="${escapeHtml(dest.maps_url)}" target="_blank" rel="noopener noreferrer" class="btn btn-outline" style="width:100%;">
                Buka Lokasi di Google Maps
              </a>
              <a href="destinasi.html" class="btn btn-emerald" style="width:100%;">
                ← Kembali ke Daftar Destinasi
              </a>
            </div>
          </div>
        </aside>
      </div>
    `;

    // Thumbnail click switcher
    const mainImg = document.getElementById('detailMainImg');
    const thumbs = container.querySelectorAll('.detail-thumb');
    thumbs.forEach((btn) => {
      btn.addEventListener('click', () => {
        if (mainImg) mainImg.src = btn.dataset.img;
        thumbs.forEach((b) => { b.style.borderColor = 'transparent'; });
        btn.style.borderColor = 'var(--gold-primary)';
      });
    });

    if (window.lucide) window.lucide.createIcons();
  };

  // ========================================================================
  // 8. HALAMAN BUDAYA & KULINER
  // ========================================================================
  const initCulturePage = () => {
    const grid = document.getElementById('cultureGrid');
    if (!grid || !window.PBL_DATA) return;
    grid.innerHTML = window.PBL_DATA.culture.map((c) => `
      <article class="card reveal">
        <div class="card-media">
          <img src="${escapeHtml(c.image)}" data-fallback="${escapeHtml(c.fallback)}"
               alt="${escapeHtml(c.title)}" loading="lazy"
               onerror="if(this.src!==this.dataset.fallback)this.src=this.dataset.fallback">
          <span class="card-tag">${escapeHtml(c.badge)}</span>
        </div>
        <div class="card-body">
          <h3 class="card-title">${escapeHtml(c.title)}</h3>
          <p class="card-text">${escapeHtml(c.summary)}</p>
        </div>
      </article>
    `).join('');
    initScrollReveal();
  };

  const initCulinaryPage = () => {
    const grid = document.getElementById('culinaryGrid');
    if (!grid || !window.PBL_DATA) return;
    grid.innerHTML = window.PBL_DATA.culinary.map((item) => `
      <article class="card reveal">
        <div class="card-media">
          <img src="${escapeHtml(item.image)}" data-fallback="${escapeHtml(item.fallback)}"
               alt="${escapeHtml(item.name)}" loading="lazy"
               onerror="if(this.src!==this.dataset.fallback)this.src=this.dataset.fallback">
          <span class="card-tag">Kuliner Khas</span>
        </div>
        <div class="card-body">
          <div class="card-meta">${escapeHtml(item.origin)}</div>
          <h3 class="card-title">${escapeHtml(item.name)}</h3>
          <p class="card-text">${escapeHtml(item.description)}</p>
          <div style="background:var(--bg-surface-alt);padding:12px 14px;border-radius:10px;border-left:3px solid var(--gold-primary);font-size:0.86rem;">
            <strong>Keunikan:</strong> ${escapeHtml(item.uniqueness)}
          </div>
        </div>
      </article>
    `).join('');
    initScrollReveal();
  };

  // ========================================================================
  // 9. HALAMAN GALERI & LIGHTBOX
  // ========================================================================
  const initGalleryPage = () => {
    const grid = document.getElementById('galleryGrid');
    const chips = document.querySelectorAll('#galleryChips .filter-chip');
    const lightbox = document.getElementById('galleryLightbox');
    const lbImg = document.getElementById('lightboxImg');
    const lbTitle = document.getElementById('lightboxTitle');
    const lbMeta = document.getElementById('lightboxMeta');
    const lbClose = document.getElementById('lightboxClose');
    const lbPrev = document.getElementById('lightboxPrev');
    const lbNext = document.getElementById('lightboxNext');
    if (!grid || !window.PBL_DATA) return;

    let activeCat = getQueryParam('cat') || 'Semua';
    let currentList = window.PBL_DATA.gallery;
    let currentIndex = 0;

    const openLightbox = (idx) => {
      currentIndex = (idx + currentList.length) % currentList.length;
      const item = currentList[currentIndex];
      if (!item || !lightbox) return;
      lbImg.src = item.image;
      lbImg.onerror = () => { lbImg.src = item.fallback; };
      lbTitle.textContent = item.title;
      lbMeta.textContent = `${item.category} • ${item.location}, Lampung`;
      lightbox.classList.add('open');
    };

    const closeLightbox = () => lightbox && lightbox.classList.remove('open');

    if (lbClose) lbClose.addEventListener('click', closeLightbox);
    if (lbPrev) lbPrev.addEventListener('click', () => openLightbox(currentIndex - 1));
    if (lbNext) lbNext.addEventListener('click', () => openLightbox(currentIndex + 1));
    if (lightbox) {
      lightbox.addEventListener('click', (e) => { if (e.target === lightbox) closeLightbox(); });
    }
    document.addEventListener('keydown', (e) => {
      if (!lightbox || !lightbox.classList.contains('open')) return;
      if (e.key === 'Escape') closeLightbox();
      if (e.key === 'ArrowLeft') openLightbox(currentIndex - 1);
      if (e.key === 'ArrowRight') openLightbox(currentIndex + 1);
    });

    const render = () => {
      currentList = window.PBL_DATA.gallery.filter((g) => activeCat === 'Semua' || g.category === activeCat);
      grid.innerHTML = currentList.map((g, idx) => `
        <div class="gallery-item reveal" data-idx="${idx}">
          <img src="${escapeHtml(g.image)}" data-fallback="${escapeHtml(g.fallback)}"
               alt="${escapeHtml(g.title)}" loading="lazy"
               onerror="if(this.src!==this.dataset.fallback)this.src=this.dataset.fallback">
          <div class="gallery-caption">
            <span style="font-size:0.78rem;color:var(--gold-bright);font-weight:700;">${escapeHtml(g.category)} • ${escapeHtml(g.location)}</span>
            <strong>${escapeHtml(g.title)}</strong>
          </div>
        </div>
      `).join('');

      grid.querySelectorAll('.gallery-item').forEach((el) => {
        el.addEventListener('click', () => openLightbox(Number(el.dataset.idx)));
      });
      initScrollReveal();
    };

    chips.forEach((chip) => {
      if (chip.dataset.category === activeCat) {
        chips.forEach((c) => c.classList.remove('active'));
        chip.classList.add('active');
      }
      chip.addEventListener('click', () => {
        chips.forEach((c) => c.classList.remove('active'));
        chip.classList.add('active');
        activeCat = chip.dataset.category;
        render();
      });
    });

    render();
  };

  // ========================================================================
  // 10. HALAMAN KONTAK (VALIDASI FORM JS + BACKEND)
  // ========================================================================
  const initContactPage = () => {
    const form = document.getElementById('contactForm');
    if (!form) return;

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const name = document.getElementById('contactName').value.trim();
      const email = document.getElementById('contactEmail').value.trim();
      const subject = document.getElementById('contactSubject').value.trim();
      const message = document.getElementById('contactMessage').value.trim();

      let valid = true;
      const setErr = (id, msg) => {
        const el = document.getElementById(id);
        if (el) el.textContent = msg;
        if (msg) valid = false;
      };

      setErr('errName', name.length < 3 ? 'Nama lengkap minimal 3 karakter.' : '');
      setErr('errEmail', !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? 'Masukkan alamat email yang valid.' : '');
      setErr('errSubject', subject.length < 4 ? 'Subjek pesan minimal 4 karakter.' : '');
      setErr('errMessage', message.length < 10 ? 'Isi pesan minimal 10 karakter.' : '');

      if (!valid) {
        showToast('Periksa Formulir', 'Mohon lengkapi seluruh kolom dengan benar.', 'error');
        return;
      }

      try {
        await apiRequest('/api/contact', {
          method: 'POST',
          body: JSON.stringify({ name, email, subject, message })
        });
        showToast('Pesan Terkirim!', 'Terima kasih, pesan Anda telah tersimpan dan akan segera kami balas.', 'success');
        form.reset();
      } catch (err) {
        // Jika dibuka tanpa server backend, tampilkan konfirmasi validasi frontend
        if (err.message.includes('Failed to fetch') || window.location.protocol === 'file:') {
          showToast('Formulir Tervalidasi', 'Data valid! Jalankan server Node.js untuk menyimpan pesan ke database MySQL.', 'success');
          form.reset();
        } else {
          showToast('Gagal Mengirim', err.message, 'error');
        }
      }
    });
  };

  // ========================================================================
  // 11. HALAMAN PEMESANAN & KERANJANG TIKET
  // ========================================================================
  const initBookingPage = async () => {
    const destSelect = document.getElementById('bookingDestination');
    if (!destSelect) return;

    const destinations = await loadDestinations();
    const preSlug = getQueryParam('dest');
    const SERVICE_FEE = 5000;

    destSelect.innerHTML = destinations.map((d) =>
      `<option value="${d.id}" data-slug="${escapeHtml(d.slug)}">${escapeHtml(d.name)} — ${escapeHtml(d.location_short)}</option>`
    ).join('');

    if (preSlug) {
      const match = destinations.find((d) => d.slug === preSlug);
      if (match) destSelect.value = String(match.id);
    }

    // Set min visit date = hari ini
    const dateInput = document.getElementById('visitDate');
    if (dateInput) {
      const today = new Date().toISOString().split('T')[0];
      dateInput.min = today;
      if (!dateInput.value) dateInput.value = today;
    }

    const previewImg = document.getElementById('bookingDestImg');
    const previewTitle = document.getElementById('bookingDestName');
    const previewLoc = document.getElementById('bookingDestLoc');
    const adultPriceEl = document.getElementById('adultPriceDisplay');
    const childPriceEl = document.getElementById('childPriceDisplay');
    const packageSelect = document.getElementById('bookingPackage');
    const packageQtyInput = document.getElementById('qtyPackage');

    const getSelectedDest = () => destinations.find((d) => String(d.id) === String(destSelect.value)) || destinations[0];

    const syncDestinationUI = () => {
      const dest = getSelectedDest();
      if (!dest) return;
      const fallback = dest.fallback_url || `images/destinasi/${dest.slug}.svg`;
      if (previewImg) {
        previewImg.src = dest.image_url;
        previewImg.onerror = () => { previewImg.src = fallback; };
      }
      if (previewTitle) previewTitle.textContent = dest.name;
      if (previewLoc) previewLoc.textContent = dest.location_full;
      if (adultPriceEl) adultPriceEl.textContent = formatRupiah(dest.adult_price);
      if (childPriceEl) childPriceEl.textContent = formatRupiah(dest.child_price);

      if (packageSelect) {
        const pkgs = Array.isArray(dest.packages) ? dest.packages : [];
        packageSelect.innerHTML = `<option value="">-- Tanpa Paket Tambahan --</option>` +
          pkgs.map((p) => `<option value="${p.id}">${escapeHtml(p.name)} (${formatRupiah(p.price_per_person)}/org)</option>`).join('');
      }
    };

    destSelect.addEventListener('change', syncDestinationUI);
    syncDestinationUI();

    const renderCart = () => {
      const cartList = document.getElementById('cartItemsContainer');
      const subtotalEl = document.getElementById('cartSubtotal');
      const feeEl = document.getElementById('cartFee');
      const totalEl = document.getElementById('cartTotal');
      const cart = getCart();

      if (!cart.length) {
        cartList.innerHTML = `<p style="color:var(--text-muted);text-align:center;padding:24px 0;">Keranjang masih kosong. Pilih jumlah tiket atau paket lalu klik <strong>Tambah ke Keranjang</strong>.</p>`;
        subtotalEl.textContent = formatRupiah(0);
        feeEl.textContent = formatRupiah(0);
        totalEl.textContent = formatRupiah(0);
        return;
      }

      let subtotal = 0;
      cartList.innerHTML = cart.map((item, idx) => {
        const itemSub = item.unitPrice * item.quantity;
        subtotal += itemSub;
        return `
          <div class="cart-item">
            <div style="flex:1;">
              <strong style="display:block;font-size:0.94rem;">${escapeHtml(item.destinationName)}</strong>
              <span style="font-size:0.82rem;color:var(--text-muted);">${escapeHtml(item.label)} • ${formatRupiah(item.unitPrice)}</span>
            </div>
            <div class="qty-control">
              <button type="button" class="qty-btn" data-action="dec" data-idx="${idx}">-</button>
              <strong style="min-width:20px;text-align:center;">${item.quantity}</strong>
              <button type="button" class="qty-btn" data-action="inc" data-idx="${idx}">+</button>
            </div>
            <div style="text-align:right;min-width:96px;">
              <strong style="display:block;font-size:0.92rem;">${formatRupiah(itemSub)}</strong>
              <button type="button" data-action="del" data-idx="${idx}" style="border:none;background:none;color:var(--status-danger);font-size:0.78rem;cursor:pointer;">Hapus</button>
            </div>
          </div>
        `;
      }).join('');

      const total = subtotal + SERVICE_FEE;
      subtotalEl.textContent = formatRupiah(subtotal);
      feeEl.textContent = formatRupiah(SERVICE_FEE);
      totalEl.textContent = formatRupiah(total);

      cartList.querySelectorAll('button[data-action]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const i = Number(btn.dataset.idx);
          const act = btn.dataset.action;
          const updated = getCart();
          if (act === 'inc') updated[i].quantity += 1;
          if (act === 'dec') {
            updated[i].quantity -= 1;
            if (updated[i].quantity <= 0) updated.splice(i, 1);
          }
          if (act === 'del') updated.splice(i, 1);
          saveCart(updated);
          renderCart();
        });
      });
    };

    const addBtn = document.getElementById('addToCartBtn');
    if (addBtn) {
      addBtn.addEventListener('click', () => {
        const dest = getSelectedDest();
        const qtyAdult = Number(document.getElementById('qtyAdult').value) || 0;
        const qtyChild = Number(document.getElementById('qtyChild').value) || 0;
        const pkgId = packageSelect ? packageSelect.value : '';
        const qtyPkg = packageQtyInput ? (Number(packageQtyInput.value) || 0) : 0;

        if (qtyAdult <= 0 && qtyChild <= 0 && (!pkgId || qtyPkg <= 0)) {
          showToast('Pilih Tiket', 'Masukkan minimal 1 tiket dewasa, anak-anak, atau paket wisata.', 'error');
          return;
        }

        if (qtyAdult > 0) {
          addToCart({
            destinationId: dest.id,
            destinationName: dest.name,
            ticketType: 'dewasa',
            packageId: null,
            label: 'Tiket Masuk Dewasa',
            unitPrice: dest.adult_price,
            quantity: qtyAdult
          });
        }
        if (qtyChild > 0) {
          addToCart({
            destinationId: dest.id,
            destinationName: dest.name,
            ticketType: 'anak',
            packageId: null,
            label: 'Tiket Masuk Anak-anak',
            unitPrice: dest.child_price,
            quantity: qtyChild
          });
        }
        if (pkgId && qtyPkg > 0) {
          const pkg = (dest.packages || []).find((p) => String(p.id) === String(pkgId));
          if (pkg) {
            addToCart({
              destinationId: dest.id,
              destinationName: dest.name,
              ticketType: 'paket',
              packageId: pkg.id,
              label: pkg.name,
              unitPrice: pkg.price_per_person,
              quantity: qtyPkg
            });
          }
        }

        renderCart();
        showToast('Ditambahkan ke Keranjang', `Tiket ${dest.name} siap untuk checkout.`, 'success');
      });
    }

    const form = document.getElementById('bookingForm');
    if (form) {
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        const cart = getCart();
        if (!cart.length) {
          showToast('Keranjang Kosong', 'Tambahkan tiket ke keranjang terlebih dahulu sebelum lanjut ke pembayaran.', 'error');
          return;
        }

        const customerName = document.getElementById('customerName').value.trim();
        const customerEmail = document.getElementById('customerEmail').value.trim();
        const customerWhatsapp = document.getElementById('customerWhatsapp').value.trim();
        const visitDate = document.getElementById('visitDate').value;

        if (customerName.length < 3 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customerEmail) || customerWhatsapp.length < 9 || !visitDate) {
          showToast('Data Pemesan Belum Lengkap', 'Pastikan nama lengkap, email valid, nomor WhatsApp, dan tanggal kunjungan terisi benar.', 'error');
          return;
        }

        sessionStorage.setItem('pbl_checkout_customer', JSON.stringify({
          customerName,
          customerEmail,
          customerWhatsapp,
          visitDate
        }));

        window.location.href = 'checkout.html';
      });
    }

    renderCart();
  };

  // ========================================================================
  // 12. HALAMAN CHECKOUT & PEMBAYARAN NYATA MIDTRANS SNAP
  // ========================================================================
  const initCheckoutPage = async () => {
    const summaryEl = document.getElementById('checkoutSummary');
    if (!summaryEl) return;

    const cart = getCart();
    const customerRaw = sessionStorage.getItem('pbl_checkout_customer');
    const customer = customerRaw ? JSON.parse(customerRaw) : null;
    const SERVICE_FEE = 5000;

    if (!cart.length || !customer) {
      summaryEl.innerHTML = `
        <div class="alert alert-warning">
          Belum ada item pemesanan aktif. Silakan pilih destinasi dan isi data pemesan terlebih dahulu.
        </div>
        <a href="pemesanan.html" class="btn btn-primary">Kembali ke Halaman Pemesanan</a>
      `;
      const payBtn = document.getElementById('confirmPaymentBtn');
      if (payBtn) payBtn.disabled = true;
      return;
    }

    let subtotal = 0;
    const rowsHtml = cart.map((i) => {
      const sub = i.unitPrice * i.quantity;
      subtotal += sub;
      return `
        <div style="display:flex;justify-content:space-between;padding:10px 0;border-bottom:1px solid var(--border-subtle);">
          <div>
            <strong>${escapeHtml(i.destinationName)}</strong>
            <div style="font-size:0.84rem;color:var(--text-muted);">${escapeHtml(i.label)} × ${i.quantity}</div>
          </div>
          <strong>${formatRupiah(sub)}</strong>
        </div>
      `;
    }).join('');

    const total = subtotal + SERVICE_FEE;
    summaryEl.innerHTML = `
      <div style="margin-bottom:16px;padding:14px;background:var(--bg-surface-alt);border-radius:10px;">
        <div><strong>Pemesan:</strong> ${escapeHtml(customer.customerName)}</div>
        <div><strong>Email:</strong> ${escapeHtml(customer.customerEmail)}</div>
        <div><strong>WhatsApp:</strong> ${escapeHtml(customer.customerWhatsapp)}</div>
        <div><strong>Tanggal Kunjungan:</strong> ${escapeHtml(formatDateId(customer.visitDate))}</div>
      </div>
      ${rowsHtml}
      <div style="display:flex;justify-content:space-between;padding:10px 0;color:var(--text-muted);">
        <span>Biaya Layanan Sistem</span><span>${formatRupiah(SERVICE_FEE)}</span>
      </div>
      <div style="display:flex;justify-content:space-between;padding:12px 0;font-size:1.2rem;border-top:2px solid var(--border-gold);">
        <strong>Total Pembayaran</strong>
        <strong style="color:var(--green-primary);">${formatRupiah(total)}</strong>
      </div>
    `;

    // Pilihan Metode Pembayaran
    let selectedMethod = 'qris';
    const methodEls = document.querySelectorAll('.payment-option');
    methodEls.forEach((opt) => {
      opt.addEventListener('click', () => {
        methodEls.forEach((o) => o.classList.remove('selected'));
        opt.classList.add('selected');
        selectedMethod = opt.dataset.method;
      });
    });

    // Muat Midtrans Snap.js secara dinamis sesuai config clientKey dari backend
    const loadMidtransSnap = async () => {
      const cfg = await apiRequest('/api/config/payment');
      if (!cfg.clientKey || cfg.clientKey.includes('XXXX')) {
        throw new Error('MIDTRANS_CLIENT_KEY belum dikonfigurasi di file .env server.');
      }
      if (!window.snap) {
        await new Promise((resolve, reject) => {
          const s = document.createElement('script');
          s.src = cfg.snapUrl;
          s.setAttribute('data-client-key', cfg.clientKey);
          s.onload = resolve;
          s.onerror = () => reject(new Error('Gagal memuat library Midtrans Snap.js'));
          document.head.appendChild(s);
        });
      }
      return cfg;
    };

    const payBtn = document.getElementById('confirmPaymentBtn');
    const resultBox = document.getElementById('paymentResultBox');

    if (payBtn) {
      payBtn.addEventListener('click', async () => {
        payBtn.disabled = true;
        payBtn.textContent = 'Membuat Transaksi di Server...';

        try {
          // 1. Buat transaksi resmi di backend (nominal dihitung ulang di server!)
          const res = await apiRequest('/api/bookings', {
            method: 'POST',
            body: JSON.stringify({
              customerName: customer.customerName,
              customerEmail: customer.customerEmail,
              customerWhatsapp: customer.customerWhatsapp,
              visitDate: customer.visitDate,
              preferredPayment: selectedMethod,
              items: cart.map((item) => ({
                destinationId: item.destinationId,
                ticketType: item.ticketType,
                packageId: item.packageId || null,
                quantity: item.quantity
              }))
            })
          });

          const { bookingCode, snapToken, snapRedirectUrl } = res.data;
          localStorage.setItem(STORAGE_KEYS.LAST_BOOKING, bookingCode);
          saveCart([]); // Kosongkan keranjang setelah transaksi resmi dibuat

          const verifyAndRedirect = async () => {
            // Selalu verifikasi status langsung ke backend (yang mengecek ke Midtrans API / Webhook)
            const statusRes = await apiRequest(`/api/bookings/${encodeURIComponent(bookingCode)}/sync-status`, {
              method: 'POST'
            });
            const status = statusRes.data.status;
            if (status === 'paid') {
              showToast('Pembayaran Terverifikasi!', `Kode booking ${bookingCode} telah lunas.`, 'success');
              window.location.href = `tiket.html?code=${encodeURIComponent(bookingCode)}`;
            } else {
              resultBox.innerHTML = `
                <div class="alert alert-info">
                  <div>
                    <strong>Transaksi Tercatat (${bookingCode})</strong><br>
                    Status saat ini: ${statusBadgeHtml(status)}<br>
                    <small>Status akan diperbarui otomatis setelah notifikasi resmi (webhook) Midtrans diterima.</small>
                  </div>
                </div>
                <div style="display:flex;gap:10px;flex-wrap:wrap;">
                  <a href="riwayat.html?code=${encodeURIComponent(bookingCode)}" class="btn btn-emerald btn-sm">Cek Riwayat & Status</a>
                  <button type="button" class="btn btn-primary btn-sm" id="recheckBtn">Periksa Status Lagi</button>
                </div>
              `;
              const recheck = document.getElementById('recheckBtn');
              if (recheck) recheck.addEventListener('click', verifyAndRedirect);
            }
          };

          // 2. Buka popup Midtrans Snap resmi jika clientKey tersedia
          try {
            await loadMidtransSnap();
            window.snap.pay(snapToken, {
              onSuccess: async () => {
                await verifyAndRedirect();
              },
              onPending: async () => {
                await verifyAndRedirect();
              },
              onError: () => {
                showToast('Pembayaran Gagal', 'Transaksi ditolak atau terjadi kendala pada payment gateway.', 'error');
              },
              onClose: async () => {
                await verifyAndRedirect();
              }
            });
          } catch (snapErr) {
            // Jika Snap popup tidak termuat namun snapRedirectUrl ada, tawarkan link resmi Midtrans
            resultBox.innerHTML = `
              <div class="alert alert-warning">
                <div>
                  <strong>Transaksi Dibuat: ${escapeHtml(bookingCode)}</strong><br>
                  ${escapeHtml(snapErr.message)}<br>
                  ${snapRedirectUrl ? `<a href="${escapeHtml(snapRedirectUrl)}" target="_blank" rel="noopener" class="btn btn-primary btn-sm" style="margin-top:10px;">Buka Halaman Pembayaran Midtrans</a>` : ''}
                </div>
              </div>
            `;
          }
        } catch (err) {
          showToast('Gagal Membuat Transaksi', err.message, 'error');
          if (resultBox) {
            resultBox.innerHTML = `
              <div class="alert alert-danger">
                <div>
                  <strong>Backend Pembayaran Tidak Terhubung / Belum Dikonfigurasi:</strong><br>
                  ${escapeHtml(err.message)}<br>
                  <small>Pastikan server Express (` + '`npm start`' + `), database MySQL, dan key Midtrans Sandbox pada `.env` sudah aktif.</small>
                </div>
              </div>
            `;
          }
        } finally {
          payBtn.disabled = false;
          payBtn.textContent = 'Konfirmasi & Bayar Sekarang';
        }
      });
    }
  };

  // ========================================================================
  // 13. HALAMAN TIKET DIGITAL (E-TICKET) & UNDUH PDF
  // ========================================================================
  const initTicketPage = async () => {
    const box = document.getElementById('ticketContainer');
    if (!box) return;

    const code = getQueryParam('code') || localStorage.getItem(STORAGE_KEYS.LAST_BOOKING);
    if (!code) {
      box.innerHTML = `
        <div class="panel" style="text-align:center;">
          <h3>Belum Ada Kode Booking Dipilih</h3>
          <p style="color:var(--text-muted);margin:10px 0 18px;">Cari transaksi Anda melalui halaman Riwayat Pemesanan untuk membuka E-Ticket.</p>
          <a href="riwayat.html" class="btn btn-primary">Buka Riwayat Pemesanan</a>
        </div>
      `;
      return;
    }

    try {
      const res = await apiRequest(`/api/bookings/${encodeURIComponent(code)}`);
      const b = res.data;
      const destNames = [...new Set((b.items || []).map((i) => i.destination_name))].join(', ');

      box.innerHTML = `
        <div id="eticketPrintable" class="eticket-card">
          <div class="eticket-header">
            <div>
              <span style="font-size:0.78rem;letter-spacing:0.12em;color:var(--gold-bright);text-transform:uppercase;">E-Ticket Resmi Pariwisata</span>
              <h2 style="font-family:var(--font-display);margin-top:4px;">Pesona Bumi Lampung</h2>
            </div>
            <div style="text-align:right;">
              <div style="font-size:0.78rem;opacity:0.8;">Kode Booking</div>
              <strong style="font-size:1.35rem;color:var(--gold-bright);letter-spacing:0.05em;">${escapeHtml(b.booking_code)}</strong>
            </div>
          </div>

          <div class="tapis-divider"></div>

          <div class="eticket-body">
            <div style="display:flex;flex-direction:column;gap:12px;">
              <div>${statusBadgeHtml(b.status)}</div>
              <div class="grid-2" style="gap:14px;margin-top:6px;">
                <div>
                  <small style="color:var(--text-muted);display:block;">Nama Pemesan</small>
                  <strong>${escapeHtml(b.customer_name)}</strong>
                </div>
                <div>
                  <small style="color:var(--text-muted);display:block;">Tanggal Kunjungan</small>
                  <strong>${escapeHtml(formatDateId(b.visit_date))}</strong>
                </div>
                <div>
                  <small style="color:var(--text-muted);display:block;">Destinasi Wisata</small>
                  <strong>${escapeHtml(destNames || '-')}</strong>
                </div>
                <div>
                  <small style="color:var(--text-muted);display:block;">Jumlah Pengunjung / Tiket</small>
                  <strong>${escapeHtml(b.total_tickets)} Tiket</strong>
                </div>
              </div>

              <div style="margin-top:8px;padding-top:12px;border-top:1px dashed var(--border-subtle);">
                <small style="color:var(--text-muted);display:block;margin-bottom:6px;">Rincian Tiket & Paket:</small>
                ${(b.items || []).map((i) => `
                  <div style="display:flex;justify-content:space-between;font-size:0.9rem;margin-bottom:4px;">
                    <span>${escapeHtml(i.destination_name)} — ${escapeHtml(i.ticket_label)} (×${i.quantity})</span>
                    <strong>${formatRupiah(i.subtotal)}</strong>
                  </div>
                `).join('')}
                <div style="display:flex;justify-content:space-between;font-size:1rem;margin-top:8px;padding-top:8px;border-top:1px solid var(--border-subtle);">
                  <strong>Total Dibayar</strong>
                  <strong style="color:var(--green-primary);">${formatRupiah(b.total_amount)}</strong>
                </div>
              </div>
            </div>

            <div class="eticket-qr-box">
              ${b.status === 'paid'
                ? `<img src="${escapeHtml(b.qrDataUrl)}" alt="QR Code Tiket ${escapeHtml(b.booking_code)}">
                   <strong style="display:block;font-size:0.86rem;">Scan di Pintu Masuk</strong>
                   <small style="color:#555;">${escapeHtml(b.booking_code)}</small>`
                : `<div style="padding:28px 12px;">
                     <strong>QR Tiket Belum Aktif</strong>
                     <p style="font-size:0.82rem;color:#555;margin-top:6px;">QR Code terbit otomatis setelah pembayaran berstatus PAID.</p>
                   </div>`
              }
            </div>
          </div>
        </div>

        <div class="no-print" style="display:flex;justify-content:center;gap:12px;flex-wrap:wrap;margin-top:24px;">
          ${b.status === 'paid' ? `<button type="button" id="downloadPdfBtn" class="btn btn-primary">Unduh E-Ticket (PDF)</button>` : ''}
          <button type="button" id="syncTicketBtn" class="btn btn-outline">Perbarui Status Pembayaran</button>
          <a href="riwayat.html" class="btn btn-emerald">Lihat Riwayat Pemesanan</a>
        </div>
      `;

      const pdfBtn = document.getElementById('downloadPdfBtn');
      if (pdfBtn) {
        pdfBtn.addEventListener('click', () => {
          if (window.html2pdf) {
            const el = document.getElementById('eticketPrintable');
            window.html2pdf().set({
              margin: 10,
              filename: `E-Ticket-${b.booking_code}.pdf`,
              image: { type: 'jpeg', quality: 0.98 },
              html2canvas: { scale: 2 },
              jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' }
            }).from(el).save();
          } else {
            window.print();
          }
        });
      }

      const syncBtn = document.getElementById('syncTicketBtn');
      if (syncBtn) {
        syncBtn.addEventListener('click', async () => {
          try {
            await apiRequest(`/api/bookings/${encodeURIComponent(code)}/sync-status`, { method: 'POST' });
            initTicketPage();
            showToast('Status Diperbarui', 'Status terbaru telah disinkronkan dari payment gateway.', 'success');
          } catch (err) {
            showToast('Gagal Sinkronisasi', err.message, 'error');
          }
        });
      }
    } catch (err) {
      box.innerHTML = `<div class="alert alert-danger">${escapeHtml(err.message)}</div>`;
    }
  };

  // ========================================================================
  // 14. HALAMAN RIWAYAT PEMESANAN
  // ========================================================================
  const initHistoryPage = () => {
    const form = document.getElementById('historySearchForm');
    const resultsEl = document.getElementById('historyResults');
    const queryInput = document.getElementById('historyQuery');
    if (!form || !resultsEl) return;

    const searchBookings = async (q) => {
      if (!q) return;
      resultsEl.innerHTML = '<div class="panel">Mencari data transaksi...</div>';
      try {
        const res = await apiRequest(`/api/bookings?q=${encodeURIComponent(q)}`);
        const list = res.data || [];
        if (!list.length) {
          resultsEl.innerHTML = '<div class="panel">Tidak ditemukan transaksi untuk kode booking atau email tersebut.</div>';
          return;
        }
        resultsEl.innerHTML = list.map((b) => `
          <div class="panel" style="margin-bottom:16px;">
            <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px;margin-bottom:12px;">
              <div>
                <span style="font-size:0.8rem;color:var(--text-muted);">Kode Booking</span>
                <h3 style="font-family:var(--font-display);">${escapeHtml(b.booking_code)}</h3>
              </div>
              <div>${statusBadgeHtml(b.status)}</div>
            </div>
            <div class="grid-3" style="gap:12px;font-size:0.9rem;margin-bottom:16px;">
              <div><strong>Pemesan:</strong> ${escapeHtml(b.customer_name)}</div>
              <div><strong>Tanggal Kunjungan:</strong> ${escapeHtml(formatDateId(b.visit_date))}</div>
              <div><strong>Total:</strong> ${formatRupiah(b.total_amount)} (${b.total_tickets} tiket)</div>
            </div>
            <div style="display:flex;gap:10px;flex-wrap:wrap;">
              <a href="tiket.html?code=${encodeURIComponent(b.booking_code)}" class="btn btn-primary btn-sm">
                ${b.status === 'paid' ? 'Lihat & Unduh E-Ticket' : 'Lihat Detail Pesanan'}
              </a>
              ${b.status === 'pending' && b.snap_redirect_url ? `
                <a href="${escapeHtml(b.snap_redirect_url)}" target="_blank" rel="noopener" class="btn btn-emerald btn-sm">Lanjutkan Pembayaran</a>
              ` : ''}
              <button type="button" class="btn btn-outline btn-sm sync-row-btn" data-code="${escapeHtml(b.booking_code)}">Cek Status Pembayaran</button>
            </div>
          </div>
        `).join('');

        resultsEl.querySelectorAll('.sync-row-btn').forEach((btn) => {
          btn.addEventListener('click', async () => {
            try {
              await apiRequest(`/api/bookings/${encodeURIComponent(btn.dataset.code)}/sync-status`, { method: 'POST' });
              searchBookings(q);
              showToast('Status Diperbarui', 'Status transaksi telah disinkronkan.', 'success');
            } catch (err) {
              showToast('Gagal Cek Status', err.message, 'error');
            }
          });
        });
      } catch (err) {
        resultsEl.innerHTML = `<div class="alert alert-danger">${escapeHtml(err.message)}</div>`;
      }
    };

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      searchBookings(queryInput.value.trim());
    });

    const initialCode = getQueryParam('code') || localStorage.getItem(STORAGE_KEYS.LAST_BOOKING);
    if (initialCode && queryInput) {
      queryInput.value = initialCode;
      searchBookings(initialCode);
    }
  };

  // ========================================================================
  // 15. HALAMAN DASHBOARD ADMIN (DILINDUNGI JWT AUTH)
  // ========================================================================
  const initAdminPage = () => {
    const loginPanel = document.getElementById('adminLoginPanel');
    const dashboardPanel = document.getElementById('adminDashboardPanel');
    const loginForm = document.getElementById('adminLoginForm');
    if (!loginPanel || !dashboardPanel) return;

    const getToken = () => sessionStorage.getItem(STORAGE_KEYS.ADMIN_TOKEN);

    const adminFetch = (path, options = {}) => {
      return apiRequest(path, Object.assign({}, options, {
        headers: Object.assign({ Authorization: `Bearer ${getToken()}` }, options.headers || {})
      }));
    };

    const loadDashboard = async () => {
      try {
        const [summaryRes, bookingsRes, destRes] = await Promise.all([
          adminFetch('/api/admin/summary'),
          adminFetch('/api/admin/bookings'),
          loadDestinations()
        ]);

        loginPanel.style.display = 'none';
        dashboardPanel.style.display = 'block';

        const s = summaryRes.data;
        document.getElementById('kpiTransactions').textContent = s.totalTransactions;
        document.getElementById('kpiRevenue').textContent = formatRupiah(s.totalRevenue);
        document.getElementById('kpiTickets').textContent = s.totalTicketsSold;
        document.getElementById('kpiPending').textContent = s.pendingTransactions;

        const tbody = document.getElementById('adminBookingsBody');
        tbody.innerHTML = (bookingsRes.data || []).map((b) => `
          <tr>
            <td><strong>${escapeHtml(b.booking_code)}</strong><br><small style="color:var(--text-muted);">${escapeHtml(b.payment_method || '-')}</small></td>
            <td>${escapeHtml(b.customer_name)}<br><small style="color:var(--text-muted);">${escapeHtml(b.customer_email)}</small></td>
            <td>${escapeHtml(formatDateId(b.visit_date))}</td>
            <td>${escapeHtml(b.total_tickets)}</td>
            <td><strong>${formatRupiah(b.total_amount)}</strong></td>
            <td>${statusBadgeHtml(b.status)}</td>
            <td>
              <select class="form-control admin-status-select" data-code="${escapeHtml(b.booking_code)}" style="padding:6px 10px;font-size:0.82rem;min-width:130px;">
                <option value="pending" ${b.status === 'pending' ? 'selected' : ''}>Pending</option>
                <option value="paid" ${b.status === 'paid' ? 'selected' : ''}>Paid</option>
                <option value="failed" ${b.status === 'failed' ? 'selected' : ''}>Failed</option>
                <option value="expired" ${b.status === 'expired' ? 'selected' : ''}>Expired</option>
                <option value="cancelled" ${b.status === 'cancelled' ? 'selected' : ''}>Cancelled</option>
              </select>
            </td>
          </tr>
        `).join('');

        tbody.querySelectorAll('.admin-status-select').forEach((sel) => {
          sel.addEventListener('change', async () => {
            try {
              await adminFetch(`/api/admin/bookings/${encodeURIComponent(sel.dataset.code)}/status`, {
                method: 'PATCH',
                body: JSON.stringify({ status: sel.value })
              });
              showToast('Status Diperbarui', `Booking ${sel.dataset.code} diubah menjadi ${sel.value}.`, 'success');
              loadDashboard();
            } catch (err) {
              showToast('Gagal Ubah Status', err.message, 'error');
            }
          });
        });

        // Tabel pengelolaan harga tiket & destinasi
        const destBody = document.getElementById('adminDestBody');
        destBody.innerHTML = destRes.map((d) => `
          <tr>
            <td><strong>${escapeHtml(d.name)}</strong><br><small style="color:var(--text-muted);">${escapeHtml(d.category)}</small></td>
            <td><input type="number" class="form-control admin-adult-price" data-id="${d.id}" value="${d.adult_price}" style="width:120px;padding:6px 10px;"></td>
            <td><input type="number" class="form-control admin-child-price" data-id="${d.id}" value="${d.child_price}" style="width:120px;padding:6px 10px;"></td>
            <td>
              <button type="button" class="btn btn-emerald btn-sm save-price-btn" data-id="${d.id}">Simpan Harga</button>
            </td>
          </tr>
        `).join('');

        destBody.querySelectorAll('.save-price-btn').forEach((btn) => {
          btn.addEventListener('click', async () => {
            const id = btn.dataset.id;
            const adultPrice = Number(destBody.querySelector(`.admin-adult-price[data-id="${id}"]`).value);
            const childPrice = Number(destBody.querySelector(`.admin-child-price[data-id="${id}"]`).value);
            try {
              await adminFetch(`/api/admin/destinations/${id}`, {
                method: 'PUT',
                body: JSON.stringify({ adult_price: adultPrice, child_price: childPrice })
              });
              showToast('Harga Diperbarui', 'Tarif tiket destinasi berhasil disimpan ke database.', 'success');
            } catch (err) {
              showToast('Gagal Simpan', err.message, 'error');
            }
          });
        });
      } catch (err) {
        sessionStorage.removeItem(STORAGE_KEYS.ADMIN_TOKEN);
        loginPanel.style.display = 'block';
        dashboardPanel.style.display = 'none';
      }
    };

    if (loginForm) {
      loginForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const username = document.getElementById('adminUser').value.trim();
        const password = document.getElementById('adminPass').value;
        try {
          const res = await apiRequest('/api/admin/login', {
            method: 'POST',
            body: JSON.stringify({ username, password })
          });
          sessionStorage.setItem(STORAGE_KEYS.ADMIN_TOKEN, res.token);
          showToast('Login Berhasil', 'Selamat datang di Dashboard Admin.', 'success');
          loadDashboard();
        } catch (err) {
          showToast('Login Gagal', err.message, 'error');
        }
      });
    }

    const logoutBtn = document.getElementById('adminLogoutBtn');
    if (logoutBtn) {
      logoutBtn.addEventListener('click', () => {
        sessionStorage.removeItem(STORAGE_KEYS.ADMIN_TOKEN);
        loginPanel.style.display = 'block';
        dashboardPanel.style.display = 'none';
      });
    }

    const exportBtn = document.getElementById('exportCsvBtn');
    if (exportBtn) {
      exportBtn.addEventListener('click', async () => {
        try {
          const res = await fetch(`${apiBase}/api/admin/report/csv`, {
            headers: { Authorization: `Bearer ${getToken()}` }
          });
          if (!res.ok) throw new Error('Gagal mengunduh laporan CSV');
          const blob = await res.blob();
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = `laporan-transaksi-lampung-${new Date().toISOString().slice(0, 10)}.csv`;
          a.click();
          URL.revokeObjectURL(url);
        } catch (err) {
          showToast('Gagal Export', err.message, 'error');
        }
      });
    }

    // Tambah paket wisata dari admin
    const pkgForm = document.getElementById('adminPackageForm');
    if (pkgForm) {
      loadDestinations().then((dests) => {
        const sel = document.getElementById('pkgDestId');
        if (sel) {
          sel.innerHTML = dests.map((d) => `<option value="${d.id}">${escapeHtml(d.name)}</option>`).join('');
        }
      });
      pkgForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        try {
          await adminFetch('/api/admin/packages', {
            method: 'POST',
            body: JSON.stringify({
              destination_id: Number(document.getElementById('pkgDestId').value),
              name: document.getElementById('pkgName').value.trim(),
              duration: document.getElementById('pkgDuration').value.trim(),
              price_per_person: Number(document.getElementById('pkgPrice').value),
              description: document.getElementById('pkgDesc').value.trim(),
              includes: document.getElementById('pkgIncludes').value.split(',').map((s) => s.trim()).filter(Boolean)
            })
          });
          showToast('Paket Ditambahkan', 'Paket wisata baru berhasil disimpan.', 'success');
          pkgForm.reset();
        } catch (err) {
          showToast('Gagal Tambah Paket', err.message, 'error');
        }
      });
    }

    if (getToken()) {
      loadDashboard();
    }
  };

  // ========================================================================
  // 16. INISIALISASI GLOBAL SAAT DOM SIAP
  // ========================================================================
  document.addEventListener('DOMContentLoaded', () => {
    initTheme();
    initNavbar();
    initPreloader();
    initBackToTop();
    updateCartBadge();

    const page = document.body.dataset.page;
    if (page === 'home') initHomePage();
    if (page === 'destinasi') initDestinationsPage();
    if (page === 'detail') initDetailPage();
    if (page === 'budaya') initCulturePage();
    if (page === 'kuliner') initCulinaryPage();
    if (page === 'galeri') initGalleryPage();
    if (page === 'kontak') initContactPage();
    if (page === 'pemesanan') initBookingPage();
    if (page === 'checkout') initCheckoutPage();
    if (page === 'tiket') initTicketPage();
    if (page === 'riwayat') initHistoryPage();
    if (page === 'admin') initAdminPage();

    if (window.lucide) window.lucide.createIcons();
    initScrollReveal();
  });
})();
