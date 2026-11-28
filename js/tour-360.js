/**
 * RentDirect 360° Virtual PG Tour Engine (js/tour-360.js)
 * Powers both the Quick 360° Tour Modal (index.html & listings.html)
 * and the inline 360° Room Explorer tab (property-details.html).
 */
(() => {
  const SHORTLIST_KEY = 'rentdirect_shortlisted_ids';
  const TOUR_360_IDS = new Set([
    'rd-kcc-01',
    'rd-kcc-02',
    'rd-kcc-03',
    'rd-kcc-07',
    'rd-fbd-01',
    'rd-fbd-02'
  ]);

  function has360Tour(property) {
    return Boolean(property?.has360Tour || TOUR_360_IDS.has(String(property?.id || '')));
  }

  function getShortlistIds() {
    try {
      return JSON.parse(localStorage.getItem(SHORTLIST_KEY) || '[]').map(String);
    } catch {
      return [];
    }
  }

  function isShortlisted(propertyId) {
    return getShortlistIds().includes(String(propertyId));
  }

  function toggleShortlist(propertyId, btnEl) {
    const id = String(propertyId);
    let ids = getShortlistIds();
    const added = !ids.includes(id);
    ids = added ? [...ids, id] : ids.filter(x => x !== id);
    localStorage.setItem(SHORTLIST_KEY, JSON.stringify(ids));

    document.querySelectorAll(`[data-shortlist-id="${id}"]`).forEach(btn => {
      btn.classList.toggle('active', added);
      btn.innerHTML = added ? '✓ Shortlisted for Visit' : '⭐ Shortlist for Final Visit';
    });

    if (btnEl) {
      btnEl.classList.toggle('active', added);
    }
    window.RentDirectUI?.showToast?.(
      added ? 'Added to your Final Visit Shortlist!' : 'Removed from Final Visit Shortlist.',
      added ? 'success' : 'info'
    );
  }

  function getPropertyById(propertyId) {
    const list = (Array.isArray(window.currentProperties) && window.currentProperties.length)
      ? window.currentProperties
      : (window.RENTDIRECT_MOCK?.properties || []);
    return list.find(p => String(p.id) === String(propertyId)) || null;
  }

  function buildScenes(property) {
    const imgs = property?.images || [];
    const mainImg = imgs[0] || 'https://images.unsplash.com/photo-1555854877-bab0e564b8d5?auto=format&fit=crop&w=800&q=80';
    const thumb1 = imgs[1] || mainImg;
    const thumb2 = imgs[2] || mainImg;

    return {
      bedroom: {
        title: '1. Bedroom & Study Setup',
        panorama: property?.panoramaImage || 'https://pannellum.org/images/alma.jpg',
        fallbackImg: mainImg,
        hotSpots: [
          {
            pitch: 12,
            yaw: -25,
            type: 'info',
            text: 'Split AC & Sub-Meter (₹10/unit — transparent billing)'
          },
          {
            pitch: 6,
            yaw: 35,
            type: 'info',
            text: 'Study Desk, Ergonomic Chair & 100 Mbps Wi-Fi Router'
          },
          {
            pitch: -8,
            yaw: -65,
            type: 'info',
            text: 'Ventilation, Wardrobe & Natural Sunlight Check'
          }
        ]
      },
      washroom: {
        title: '2. Attached Washroom & Balcony',
        panorama: 'https://pannellum.org/images/bma-0.jpg',
        fallbackImg: thumb1,
        hotSpots: [
          {
            pitch: 6,
            yaw: 15,
            type: 'info',
            text: '24/7 Geyser & Fresh Water Supply (Included in maintenance)'
          },
          {
            pitch: -6,
            yaw: -35,
            type: 'info',
            text: 'Ventilation, Wardrobe & Natural Sunlight Check'
          }
        ]
      },
      dining: {
        title: '3. Common Mess / Dining Area',
        panorama: 'https://pannellum.org/images/cerro-toco-0.jpg',
        fallbackImg: thumb2,
        hotSpots: [
          {
            pitch: 5,
            yaw: 20,
            type: 'info',
            text: 'Hygienic Mess & RO Water Dispenser (Fresh daily meals)'
          },
          {
            pitch: 10,
            yaw: -30,
            type: 'info',
            text: '24/7 CCTV Monitored Common Dining & Lounge'
          }
        ]
      }
    };
  }

  function renderFallback(viewerEl, scene) {
    if (!viewerEl) return;
    viewerEl.innerHTML = `
      <div class="tour-fallback-pan" style="background-image: url('${scene.fallbackImg}');">
        <div style="background:rgba(15,23,42,0.84); color:#fff; padding:1rem 1.35rem; border-radius:14px; text-align:center; max-width:360px;">
          <strong>🌐 360° Room Preview: ${scene.title}</strong>
          <p style="font-size:0.78rem; opacity:0.9; margin:0.35rem 0 0.6rem;">Interactive panoramic drag fallback active:</p>
          <div style="display:grid; gap:0.28rem; font-size:0.75rem; text-align:left;">
            ${scene.hotSpots.map(h => `<div>• ${h.text}</div>`).join('')}
          </div>
        </div>
      </div>
    `;
  }

  function mountViewer({ viewerId, pillsContainer, property, initialRoom = 'bedroom' }) {
    const viewerEl = document.getElementById(viewerId);
    if (!viewerEl) return null;

    const scenes = buildScenes(property);
    let pannellumInstance = null;

    function loadRoom(roomKey) {
      const scene = scenes[roomKey] || scenes.bedroom;
      if (pillsContainer) {
        pillsContainer.querySelectorAll('.tour-room-pill').forEach(btn => {
          btn.classList.toggle('active', btn.dataset.roomKey === roomKey);
        });
      }

      if (pannellumInstance && typeof pannellumInstance.destroy === 'function') {
        try { pannellumInstance.destroy(); } catch (_) {}
        pannellumInstance = null;
      }

      if (window.pannellum) {
        try {
          pannellumInstance = window.pannellum.viewer(viewerId, {
            type: 'equirectangular',
            panorama: scene.panorama,
            crossOrigin: 'anonymous',
            autoLoad: true,
            showControls: true,
            mouseZoom: true,
            compass: false,
            autoRotate: -1.5,
            hotSpots: scene.hotSpots
          });
          if (typeof pannellumInstance.on === 'function') {
            pannellumInstance.on('error', () => renderFallback(viewerEl, scene));
          }
        } catch (err) {
          renderFallback(viewerEl, scene);
        }
      } else {
        renderFallback(viewerEl, scene);
      }
    }

    if (pillsContainer) {
      pillsContainer.querySelectorAll('.tour-room-pill').forEach(btn => {
        btn.onclick = () => loadRoom(btn.dataset.roomKey);
      });
    }

    loadRoom(initialRoom);
    return {
      loadRoom,
      destroy() {
        if (pannellumInstance && typeof pannellumInstance.destroy === 'function') {
          try { pannellumInstance.destroy(); } catch (_) {}
          pannellumInstance = null;
        }
      }
    };
  }

  function ensureQuickTourModal() {
    if (document.getElementById('rd-quick-tour-modal')) return;
    const modal = document.createElement('div');
    modal.id = 'rd-quick-tour-modal';
    modal.className = 'admin-modal-overlay';
    modal.setAttribute('aria-hidden', 'true');
    modal.innerHTML = `
      <div class="admin-modal-card" style="max-width: 860px; width: 96%;" role="dialog" aria-modal="true" aria-labelledby="rd-quick-tour-title">
        <div class="admin-modal-head">
          <div>
            <h3 id="rd-quick-tour-title" style="margin:0; font-size:1.15rem; font-weight:800;">🌐 360° Virtual PG Tour</h3>
            <p id="rd-quick-tour-sub" style="margin:0.2rem 0 0; font-size:0.82rem; color:var(--text-secondary);"></p>
          </div>
          <button type="button" id="rd-quick-tour-close" class="btn btn-ghost btn-sm" aria-label="Close 360 tour">✕</button>
        </div>

        <div class="tour-value-banner">
          <span>⏱️ Inspect remotely before visiting — saves ~3 hrs of travel &amp; ₹300+ in auto fares per PG shortlist</span>
          <div style="display:flex; gap:0.5rem; flex-wrap:wrap;">
            <button type="button" id="rd-quick-shortlist-btn" class="btn btn-secondary btn-sm">⭐ Shortlist for Final Visit</button>
            <a id="rd-quick-full-link" href="property-details.html" class="btn btn-primary btn-sm">Full Details →</a>
          </div>
        </div>

        <div class="panorama-container" style="margin-bottom:0; border-radius:0 0 16px 16px; height:420px;">
          <div class="tour-tip-banner">
            Drag or swipe to look 360° around the room • Click hotspots to inspect amenities
          </div>
          <div id="rd-quick-panorama-viewer" style="width:100%; height:100%;"></div>
          <div class="tour-room-pills" id="rd-quick-room-pills" role="group" aria-label="Switch 360 room view">
            <button type="button" class="tour-room-pill active" data-room-key="bedroom">1. Bedroom &amp; Study Setup</button>
            <button type="button" class="tour-room-pill" data-room-key="washroom">2. Attached Washroom &amp; Balcony</button>
            <button type="button" class="tour-room-pill" data-room-key="dining">3. Common Mess / Dining Area</button>
          </div>
        </div>
      </div>
    `;
    document.body.appendChild(modal);

    const close = () => {
      modal.classList.remove('open');
      modal.setAttribute('aria-hidden', 'true');
      window._rdQuickTourHandle?.destroy?.();
      window._rdQuickTourHandle = null;
    };

    document.getElementById('rd-quick-tour-close').addEventListener('click', close);
    modal.addEventListener('click', e => {
      if (e.target === modal) close();
    });
  }

  function openQuickTourModal(propertyId, event) {
    if (event) {
      event.preventDefault();
      event.stopPropagation();
    }
    const property = getPropertyById(propertyId);
    if (!property) {
      window.location.href = `property-details.html?id=${encodeURIComponent(propertyId)}&tour=360`;
      return;
    }

    ensureQuickTourModal();
    const modal = document.getElementById('rd-quick-tour-modal');
    const titleEl = document.getElementById('rd-quick-tour-title');
    const subEl = document.getElementById('rd-quick-tour-sub');
    const fullLink = document.getElementById('rd-quick-full-link');
    const shortlistBtn = document.getElementById('rd-quick-shortlist-btn');

    titleEl.textContent = `🌐 ${property.title} — 360° Virtual Tour`;
    subEl.textContent = `${property.address} • ${property.distanceToCollege || ''}`;
    fullLink.href = `property-details.html?id=${encodeURIComponent(property.id)}&tour=360`;

    shortlistBtn.dataset.shortlistId = property.id;
    const shortlisted = isShortlisted(property.id);
    shortlistBtn.classList.toggle('active', shortlisted);
    shortlistBtn.innerHTML = shortlisted ? '✓ Shortlisted for Visit' : '⭐ Shortlist for Final Visit';
    shortlistBtn.onclick = () => toggleShortlist(property.id, shortlistBtn);

    modal.classList.add('open');
    modal.setAttribute('aria-hidden', 'false');

    window._rdQuickTourHandle?.destroy?.();
    window._rdQuickTourHandle = mountViewer({
      viewerId: 'rd-quick-panorama-viewer',
      pillsContainer: document.getElementById('rd-quick-room-pills'),
      property,
      initialRoom: 'bedroom'
    });
  }

  window.RentDirect360 = {
    has360Tour,
    mountViewer,
    openQuickTourModal,
    toggleShortlist,
    isShortlisted
  };
})();
