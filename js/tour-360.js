/**
 * RentDirect 360° Virtual PG Tour Engine (js/tour-360.js)
 * Shared Pannellum 2.5.6 viewer used by:
 *  - Owner Step 5 Preview (owner-register.html)
 *  - Listing-card Quick 360° Tour Modal (index.html & listings.html)
 *  - Property Details 360° Virtual Room Tour Tab (property-details.html)
 */
(() => {
  const SHORTLIST_KEY = 'rentdirect_shortlisted_ids';
  const ROOM_KEYS = ['bedroom', 'washroom', 'dining', 'common'];
  const ROOM_LABELS = {
    bedroom: 'Bedroom',
    washroom: 'Washroom',
    dining: 'Dining',
    common: 'Common Area'
  };

  function isHttpsUrl(value) {
    if (typeof value !== 'string') return false;
    const trimmed = value.trim();
    if (!trimmed) return false;
    try {
      const parsed = new URL(trimmed);
      return parsed.protocol === 'https:';
    } catch {
      return false;
    }
  }

  function sanitizeTour360(rawTour) {
    if (!rawTour || typeof rawTour !== 'object') return null;
    const cleaned = {};
    ROOM_KEYS.forEach(key => {
      const val = rawTour[key];
      if (isHttpsUrl(val)) {
        cleaned[key] = val.trim();
      }
    });
    return Object.keys(cleaned).length > 0 ? cleaned : null;
  }

  function has360Tour(property) {
    return Boolean(sanitizeTour360(property?.tour360));
  }

  function getTourLabel(property) {
    return property?.isDemoTour
      ? 'Demo tour: sample panoramas, not photos of this PG'
      : '360° photos supplied by the owner';
  }

  function getShortlistIds() {
    try {
      return JSON.parse(localStorage.getItem(SHORTLIST_KEY) || '[]').map(String);
    } catch {
      return [];
    }
  }

  function isShortlisted(propertyId) {
    if (window.RentDirectUI?.isShortlisted) return window.RentDirectUI.isShortlisted(propertyId);
    return getShortlistIds().includes(String(propertyId));
  }

  function toggleShortlist(propertyId, btnEl) {
    if (window.RentDirectUI?.toggleShortlist) {
      window.RentDirectUI.toggleShortlist(propertyId);
      return;
    }
    const id = String(propertyId);
    let ids = getShortlistIds();
    const added = !ids.includes(id);
    ids = added ? [...ids, id] : ids.filter(x => x !== id);
    localStorage.setItem(SHORTLIST_KEY, JSON.stringify(ids));

    document.querySelectorAll(`[data-shortlist-id="${id}"]`).forEach(btn => {
      btn.classList.toggle('active', added);
      btn.textContent = added ? '✓ Shortlisted for Visit' : '⭐ Shortlist for Final Visit';
    });

    if (btnEl) btnEl.classList.toggle('active', added);
    window.RentDirectUI?.showToast?.(
      added ? 'Added to Shortlist' : 'Removed from Shortlist',
      added ? 'success' : 'info'
    );
  }

  function getPropertyById(propertyId) {
    const list = (Array.isArray(window.currentProperties) && window.currentProperties.length)
      ? window.currentProperties
      : (window.RENTDIRECT_MOCK?.properties || []);
    return list.find(p => String(p.id) === String(propertyId)) || null;
  }

  function renderTourError(viewerEl, roomLabel, retryFn) {
    if (!viewerEl) return;
    viewerEl.innerHTML = '';
    const wrap = document.createElement('div');
    wrap.className = 'tour-error-state';

    const title = document.createElement('strong');
    title.textContent = `Unable to load 360° photo for ${roomLabel}`;

    const msg = document.createElement('p');
    msg.textContent = 'The panorama image failed to load offline or its host blocked cross-origin access. Switch rooms below or retry.';

    wrap.appendChild(title);
    wrap.appendChild(msg);

    if (typeof retryFn === 'function') {
      const retryBtn = document.createElement('button');
      retryBtn.type = 'button';
      retryBtn.className = 'btn btn-primary btn-sm';
      retryBtn.style.marginTop = '0.75rem';
      retryBtn.textContent = '🔄 Retry';
      retryBtn.addEventListener('click', retryFn);
      wrap.appendChild(retryBtn);
    }

    viewerEl.appendChild(wrap);
  }

  function mountViewer({ viewerId, pillsContainer, property, labelEl, initialRoom }) {
    const viewerEl = document.getElementById(viewerId);
    if (!viewerEl) return null;

    const tour = sanitizeTour360(property?.tour360);
    if (labelEl) {
      labelEl.textContent = getTourLabel(property);
    }

    if (pillsContainer) {
      pillsContainer.innerHTML = '';
    }

    if (!tour) {
      renderTourError(viewerEl, 'this property');
      return null;
    }

    const availableRooms = ROOM_KEYS.filter(key => Boolean(tour[key]));
    let pannellumInstance = null;

    function destroyInstance() {
      if (pannellumInstance && typeof pannellumInstance.destroy === 'function') {
        try { pannellumInstance.destroy(); } catch (_) {}
      }
      pannellumInstance = null;
    }

    function loadRoom(roomKey) {
      const key = tour[roomKey] ? roomKey : availableRooms[0];
      const url = tour[key];
      const roomLabel = ROOM_LABELS[key] || key;

      if (pillsContainer) {
        pillsContainer.querySelectorAll('.tour-room-pill').forEach(btn => {
          btn.classList.toggle('active', btn.dataset.roomKey === key);
        });
      }

      destroyInstance();
      viewerEl.innerHTML = '';

      if (!window.pannellum) {
        renderTourError(viewerEl, roomLabel, () => loadRoom(key));
        return;
      }

      try {
        pannellumInstance = window.pannellum.viewer(viewerId, {
          type: 'equirectangular',
          panorama: url,
          crossOrigin: 'anonymous',
          autoLoad: true,
          showControls: true,
          mouseZoom: true,
          compass: false
        });
        if (typeof pannellumInstance.on === 'function') {
          pannellumInstance.on('error', () => {
            destroyInstance();
            renderTourError(viewerEl, roomLabel, () => loadRoom(key));
          });
        }
      } catch {
        destroyInstance();
        renderTourError(viewerEl, roomLabel, () => loadRoom(key));
      }
    }

    if (pillsContainer) {
      availableRooms.forEach(key => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'tour-room-pill';
        btn.dataset.roomKey = key;
        btn.textContent = ROOM_LABELS[key] || key;
        btn.addEventListener('click', () => loadRoom(key));
        pillsContainer.appendChild(btn);
      });
    }

    const startRoom = (initialRoom && tour[initialRoom]) ? initialRoom : availableRooms[0];
    loadRoom(startRoom);

    return {
      loadRoom,
      destroy: destroyInstance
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
            <h3 id="rd-quick-tour-title" style="margin:0; font-size:1.15rem; font-weight:800;"></h3>
            <p id="rd-quick-tour-sub" style="margin:0.2rem 0 0; font-size:0.82rem; color:var(--text-secondary);"></p>
          </div>
          <button type="button" id="rd-quick-tour-close" class="btn btn-ghost btn-sm" aria-label="Close 360 tour">✕</button>
        </div>

        <div class="tour-value-banner">
          <span id="rd-quick-tour-source-label"></span>
          <div style="display:flex; gap:0.5rem; flex-wrap:wrap;">
            <button type="button" id="rd-quick-shortlist-btn" class="btn btn-secondary btn-sm">⭐ Shortlist for Final Visit</button>
            <a id="rd-quick-full-link" href="property-details.html" class="btn btn-primary btn-sm">Full Details →</a>
          </div>
        </div>

        <div class="rd-safety-notice" style="border-radius:0; border-left:none; border-right:none;">
          👨‍👩‍👧 <strong>Parental / Guardian Safety Notice:</strong> Under-18 students should share shortlisted PGs with their parents or legal guardian before scheduling a physical visit.
        </div>

        <div class="panorama-container" style="margin-bottom:0; border-radius:0 0 16px 16px; height:420px;">
          <div class="tour-tip-banner">
            Drag or swipe to look 360° around the room
          </div>
          <div id="rd-quick-panorama-viewer" style="width:100%; height:100%;"></div>
          <div class="tour-room-pills" id="rd-quick-room-pills" role="group" aria-label="Switch 360 room view"></div>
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
    if (!property || !has360Tour(property)) {
      window.location.href = `property-details.html?id=${encodeURIComponent(propertyId)}`;
      return;
    }

    ensureQuickTourModal();
    const modal = document.getElementById('rd-quick-tour-modal');
    const titleEl = document.getElementById('rd-quick-tour-title');
    const subEl = document.getElementById('rd-quick-tour-sub');
    const sourceLabelEl = document.getElementById('rd-quick-tour-source-label');
    const fullLink = document.getElementById('rd-quick-full-link');
    const shortlistBtn = document.getElementById('rd-quick-shortlist-btn');

    titleEl.textContent = `${property.title} — 360° Virtual Tour`;
    subEl.textContent = [property.address, property.distanceToCollege].filter(Boolean).join(' • ');
    fullLink.href = `property-details.html?id=${encodeURIComponent(property.id)}&tour=360`;

    shortlistBtn.dataset.shortlistId = property.id;
    const shortlisted = isShortlisted(property.id);
    shortlistBtn.classList.toggle('active', shortlisted);
    shortlistBtn.textContent = shortlisted ? '✓ Shortlisted for Visit' : '⭐ Shortlist for Final Visit';
    shortlistBtn.onclick = () => toggleShortlist(property.id, shortlistBtn);

    modal.classList.add('open');
    modal.setAttribute('aria-hidden', 'false');

    window._rdQuickTourHandle?.destroy?.();
    window._rdQuickTourHandle = mountViewer({
      viewerId: 'rd-quick-panorama-viewer',
      pillsContainer: document.getElementById('rd-quick-room-pills'),
      labelEl: sourceLabelEl,
      property
    });
  }

  window.RentDirect360 = {
    ROOM_KEYS,
    ROOM_LABELS,
    isHttpsUrl,
    sanitizeTour360,
    has360Tour,
    getTourLabel,
    mountViewer,
    openQuickTourModal,
    toggleShortlist,
    isShortlisted
  };
})();
