/**
 * RentDirect - Main UI Controller
 * Handles:
 * - Authentication (Login / Logout panel with role-based demo accounts)
 * - Access Control (ONLY Backend Team can view & approve verification)
 * - Inspection Scheduling (Sends DATE RANGE to owner)
 * - Facility Checklist & Final Approval
 * - Property Rendering & Interactive Navigation
 */

document.addEventListener('DOMContentLoaded', () => {
  initMobileNav();
  initCollegeDropdowns();
  initAuthPanel();
  initAdminVerificationCenter();
  initCompareSystem();
});

window.addEventListener('rentdirect:database-changed', () => {
  const modal = document.getElementById('db-inspector-modal');
  if (modal?.classList.contains('open')) switchDbTab(activeDbTab);
  const ownerModal = document.getElementById('owner-inquiries-modal');
  if (ownerModal?.classList.contains('open')) renderOwnerInquiries();
});

window.addEventListener('storage', event => {
  if (!event.key || ['rentdirect_students', 'rentdirect_owners', 'rentdirect_inquiries'].includes(event.key)) {
    const modal = document.getElementById('db-inspector-modal');
    if (modal?.classList.contains('open')) switchDbTab(activeDbTab);
    const ownerModal = document.getElementById('owner-inquiries-modal');
    if (ownerModal?.classList.contains('open')) renderOwnerInquiries();
  }
});

window.addEventListener('rentdirect:property-review-updated', () => {
  refreshVisiblePropertyCards();
  const modal = document.getElementById('admin-verify-modal');
  if (modal?.classList.contains('open')) renderAdminQueue();
});

async function refreshVisiblePropertyCards() {
  if (!document.querySelector('.property-card') || !window.RentDirectAPI) return;
  try {
    const properties = await RentDirectAPI.getProperties();
    const byId = new Map(properties.map(property => [String(property.id), property]));
    const selectedCollegeId = document.getElementById('filter-college')?.value || 'all';
    document.querySelectorAll('.property-card[data-id]').forEach(card => {
      const property = byId.get(String(card.dataset.id));
      if (property) card.outerHTML = createPropertyCardHTML(property, { collegeId: selectedCollegeId });
    });
  } catch (error) {
    console.error('Unable to refresh property review badges', error);
  }
}

// -----------------------------------------------------------------------------
// 1. MOBILE MENU TOGGLE
// -----------------------------------------------------------------------------
function initMobileNav() {
  const toggleBtn = document.querySelector('.mobile-toggle');
  const navLinks = document.querySelector('.nav-links');
  if (toggleBtn && navLinks) {
    toggleBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      const isOpen = navLinks.classList.toggle('open');
      toggleBtn.textContent = isOpen ? '✕' : '☰';
      toggleBtn.setAttribute('aria-expanded', String(isOpen));
    });

    document.addEventListener('click', (e) => {
      if (navLinks.classList.contains('open') && !navLinks.contains(e.target) && !toggleBtn.contains(e.target)) {
        navLinks.classList.remove('open');
        toggleBtn.textContent = '☰';
        toggleBtn.setAttribute('aria-expanded', 'false');
      }
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && navLinks.classList.contains('open')) {
        navLinks.classList.remove('open');
        toggleBtn.textContent = '☰';
        toggleBtn.setAttribute('aria-expanded', 'false');
      }
    });

    navLinks.querySelectorAll('.nav-link').forEach(link => {
      link.addEventListener('click', () => {
        navLinks.classList.remove('open');
        toggleBtn.textContent = '☰';
        toggleBtn.setAttribute('aria-expanded', 'false');
      });
    });
  }
}

// -----------------------------------------------------------------------------
// 2. COLLEGE DROPDOWNS
// -----------------------------------------------------------------------------
function initCollegeDropdowns() {
  const dropdowns = document.querySelectorAll('.select-college');
  if (!dropdowns.length || !window.RENTDIRECT_CONFIG) return;

  dropdowns.forEach(select => {
    const initialText = select.getAttribute('data-placeholder') || 'All Nearby Colleges';
    select.innerHTML = `<option value="all">${initialText}</option>`;
    
    window.RENTDIRECT_CONFIG.COLLEGES.forEach(college => {
      const opt = document.createElement('option');
      opt.value = college.id;
      opt.textContent = `${college.name} - ${college.location.split(',')[0]}`;
      select.appendChild(opt);
    });
  });
}

// -----------------------------------------------------------------------------
// 3. PROPERTY CARD MARKUP GENERATOR
// -----------------------------------------------------------------------------
function createPropertyCardHTML(property, options = {}) {
  const genderClass = property.gender === 'boys' ? 'boys' : (property.gender === 'girls' ? 'girls' : 'unisex');
  const genderLabel = property.gender.toUpperCase() + ' PG';
  const cost = getTrueCostBreakdown(property);
  const chargesReviewed = isPropertyReviewed(property);
  const fixedChargeBadge = chargesReviewed ? 'CONFIRMED' : 'OWNER STATED';
  const fixedChargeClass = chargesReviewed ? 'confirmed' : 'owner-stated';
  const review = getPropertyReviewBadge(property);
  const commute = options.collegeId && options.collegeId !== 'all'
    ? window.RentDirectMap?.getCommuteEstimate(property, options.collegeId)
    : null;

  const amenitiesBadges = (property.amenities || [])
    .slice(0, 4)
    .map(a => `<span class="amenity-chip">${a}</span>`)
    .join('');
  const commuteMarkup = commute ? `
        <div class="property-commute" aria-label="Estimated commute to selected college">
          ${commute.approximate ? '<span class="property-commute-note">Approximate location estimate</span>' : ''}
          <div><span>Distance</span><strong>${commute.distance}</strong></div>
          <div><span>Walk</span><strong>${commute.walkingTime}</strong></div>
          <div><span>Auto / e-rickshaw</span><strong>${commute.dailyFare}<small>/day return</small></strong></div>
        </div>
  ` : '';

  const comparedIds = getCompareIds();
  const isCompared = comparedIds.includes(String(property.id));
  const isSaved = isShortlisted(property.id);
  const has360Tour = Boolean(window.RentDirect360?.has360Tour?.(property));
  const revSummary = window.RentDirectReviews?.getReviewSummary
    ? window.RentDirectReviews.getReviewSummary(property)
    : { avgRating: property.rating || 4.6, reviewCount: property.reviewsCount || 3, photoCount: (property.images || []).length };
  const aiAudit = window.RentDirectAI?.auditListingPrice
    ? window.RentDirectAI.auditListingPrice(property, window.currentProperties || window.RENTDIRECT_MOCK?.properties)
    : null;

  return `
    <article class="property-card" data-id="${property.id}">
      <div class="property-image-box">
        <img class="property-img" src="${property.images[0]}" alt="${property.title}" loading="lazy" onerror="RentDirectUI.handleImageError(this)" />
        <span class="badge-gender ${genderClass}">${genderLabel}</span>
        <span class="review-status-badge ${review.className}">${review.label}</span>
        ${has360Tour ? '<span class="badge-360-tour">🌐 360° Virtual Tour</span>' : ''}
        <button type="button" class="shortlist-heart-btn ${isSaved ? 'active' : ''}" data-shortlist-btn="${property.id}" onclick="RentDirectUI.toggleShortlist('${property.id}', event)" aria-label="Save PG to shortlist" aria-pressed="${isSaved}">
          ${isSaved ? '♥' : '♡'}
        </button>
        <button type="button" class="compare-toggle-btn ${isCompared ? 'active' : ''}" data-compare-id="${property.id}" onclick="RentDirectUI.toggleCompare('${property.id}', event)" aria-label="Compare ${property.title}">
          <span class="compare-icon">${isCompared ? '✓' : '+'}</span>
          <span class="compare-label">${isCompared ? 'Compared' : 'Compare'}</span>
        </button>
      </div>
      <div class="property-body">
        <div class="property-college-tag">${property.collegeName}</div>
        <h3 class="property-title">${property.title}</h3>
        <div style="display:flex; flex-wrap:wrap; gap:0.4rem; align-items:center; margin-bottom:0.5rem;">
          <div class="card-rating-sync-pill" style="margin-bottom:0;" aria-label="Student rating and media count">
            ★ ${revSummary.avgRating.toFixed(1)} <span>(${revSummary.reviewCount} reviews • ${revSummary.photoCount} photos)</span>
          </div>
          ${aiAudit ? `<span class="ai-audit-pill ${aiAudit.status}" title="${aiAudit.detail}">🤖 ${aiAudit.label}</span>` : ''}
        </div>
        <p class="review-note">A review is a check, not a guarantee</p>
        <p class="property-address">
          <span>📍</span> ${property.distanceToCollege || property.address}
        </p>
        ${commuteMarkup}
        <div class="amenities-pills">
          ${amenitiesBadges}
        </div>
        <div class="property-footer">
          <div class="price-container">
            <span class="price-label">True-Cost View · monthly</span>
            <span class="price-value">₹${cost.monthlyTotal.toLocaleString('en-IN')} <span>/month</span></span>
            <div class="listing-cost-breakdown">
              <div><span class="cost-label">Base Rent</span><b class="cost-badge ${fixedChargeClass}">${fixedChargeBadge}</b><span class="cost-amount">₹${cost.baseRent.toLocaleString('en-IN')}</span></div>
              <div><span class="cost-label">Mess</span><b class="cost-badge ${fixedChargeClass}">${fixedChargeBadge}</b><span class="cost-amount">₹${cost.messCharge.toLocaleString('en-IN')}</span></div>
              <div><span class="cost-label">Maintenance</span><b class="cost-badge ${fixedChargeClass}">${fixedChargeBadge}</b><span class="cost-amount">₹${cost.maintenanceCharge.toLocaleString('en-IN')}</span></div>
              <div><span class="cost-label">Utilities</span><b class="cost-badge estimated">ESTIMATED</b><span class="cost-amount">₹${cost.utilities.toLocaleString('en-IN')}</span></div>
            </div>
          </div>
          <div class="property-card-actions">
            ${has360Tour ? `<button type="button" class="btn-360-view" onclick="window.RentDirect360 ? window.RentDirect360.openQuickTourModal('${property.id}', event) : (window.location.href='property-details.html?id=${property.id}&tour=360')">🌐 Take 360° Tour</button>` : ''}
            <button type="button" class="btn-visit-quick" onclick="RentDirectUI.openScheduleVisitModal('${property.id}', event)">📅 Visit</button>
            <a href="property-details.html?id=${property.id}" class="property-details-button">View Details <span aria-hidden="true">→</span></a>
          </div>
        </div>
      </div>
    </article>
  `;
}

function handleImageError(imgEl) {
  if (!imgEl || imgEl.dataset.fallbackActive === '1') return;
  imgEl.dataset.fallbackActive = '1';
  const origSrc = imgEl.getAttribute('src') || '';
  const box = imgEl.parentElement;
  if (!box) return;
  imgEl.style.display = 'none';
  if (box.querySelector('.img-fallback-banner')) return;

  const banner = document.createElement('div');
  banner.className = 'img-fallback-banner';
  const label = document.createElement('span');
  label.textContent = '🖼️ Room photo unavailable offline';
  const retryBtn = document.createElement('button');
  retryBtn.type = 'button';
  retryBtn.className = 'btn btn-outline btn-sm';
  retryBtn.textContent = '🔄 Retry';
  retryBtn.addEventListener('click', e => {
    e.preventDefault();
    e.stopPropagation();
    banner.remove();
    imgEl.dataset.fallbackActive = '0';
    imgEl.style.display = 'block';
    const sep = origSrc.includes('?') ? '&' : '?';
    imgEl.src = origSrc ? `${origSrc}${sep}retry=${Date.now()}` : origSrc;
  });
  banner.appendChild(label);
  banner.appendChild(retryBtn);
  box.appendChild(banner);
}

function getPropertyReviewBadge(property) {
  const status = String(
    property.reviewStatus ||
    (property.verified || property.verificationStatus === 'verified'
      ? 'reviewed'
      : ['rejected', 'unverified'].includes(property.verificationStatus)
        ? 'unverified'
        : 'pending')
  ).toLowerCase();
  if (status === 'reviewed') return { label: '✓ Reviewed', className: 'reviewed' };
  if (status === 'unverified') return { label: '⚠ Unverified', className: 'unverified' };
  return { label: '⏳ Pending', className: 'pending' };
}

function computePropertyFlags(properties) {
  const normalize = value => String(value || '').trim().toLocaleLowerCase().replace(/\s+/g, ' ');
  const normalizePhone = value => String(value || '').replace(/\D/g, '');

  return properties.map(property => {
    const phone = normalizePhone(property.owner?.phone);
    const address = normalize(property.address);
    const title = normalize(property.title);
    const duplicateMatches = properties
      .filter(other => other !== property)
      .map(other => {
        const reasons = [];
        if (phone && phone === normalizePhone(other.owner?.phone)) reasons.push('owner phone');
        if (address && address === normalize(other.address)) reasons.push('address');
        if (title && title === normalize(other.title)) reasons.push('title');
        return reasons.length ? { id: other.id, title: other.title, reasons } : null;
      })
      .filter(Boolean);

    return {
      ...property,
      price_flag: Number(property.price) < 3000,
      duplicate_flag: duplicateMatches.length > 0,
      duplicate_matches: duplicateMatches
    };
  });
}

function getTrueCostBreakdown(property, options = {}) {
  const rates = window.RENTDIRECT_CONFIG?.TRUE_COST || {};
  const applianceRates = rates.applianceMonthly || {};
  const commuteRates = rates.commuteMonthly || {};
  const appliances = options.appliances || {};
  const applianceEstimate =
    (appliances.ac ? applianceRates.ac || 0 : 0) +
    (appliances.geyser ? applianceRates.geyser || 0 : 0) +
    (appliances.cooler ? applianceRates.cooler || 0 : 0);
  const utilities = (property.utilitiesEstimate ?? rates.utilitiesBase ?? 0) + applianceEstimate;
  const baseRent = Number(property.price) || 0;
  const messCharge = Number(property.messCharge ?? rates.messCharge) || 0;
  const maintenanceCharge = Number(property.maintenanceCharge ?? rates.maintenanceCharge) || 0;
  const commute = commuteRates[options.commuteMode || 'walk'] || 0;

  return {
    baseRent,
    messCharge,
    maintenanceCharge,
    utilities,
    commute,
    monthlyTotal: baseRent + messCharge + maintenanceCharge + utilities + commute,
    deposit: Number(property.securityDeposit) || baseRent
  };
}

function isPropertyReviewed(property) {
  if (property.reviewStatus) return String(property.reviewStatus).toLowerCase() === 'reviewed';
  const status = String(property.verificationStatus || property.status || '').toLowerCase();
  return property.verified === true || status === 'verified' || status === 'reviewed';
}

// -----------------------------------------------------------------------------
// 4. AUTHENTICATION PANEL (LOGIN & LOGOUT)
// -----------------------------------------------------------------------------
function initAuthPanel() {
  const navActions = document.querySelector('.nav-actions');
  if (!navActions) return;

  // Render Login/User Slot in navbar if not present
  let authSlot = document.getElementById('navbar-auth-slot');
  if (!authSlot) {
    authSlot = document.createElement('div');
    authSlot.id = 'navbar-auth-slot';
    navActions.insertBefore(authSlot, navActions.firstChild);
  }

  renderAuthSlot();

  // Create Auth Modal in document if not present
  if (!document.getElementById('auth-login-modal')) {
    const modalMarkup = `
      <div class="auth-modal-overlay" id="auth-login-modal">
        <div class="auth-modal-card">
          <div class="auth-modal-header">
            <div>
              <h3 style="font-size: 1.2rem; font-weight: 800; color: var(--brand-neutral);">Sign In to Rent Direct</h3>
              <p style="font-size: 0.8rem; color: var(--text-secondary); margin-top: 0.2rem;">
                Select your role to access your portal.
              </p>
            </div>
            <button onclick="RentDirectUI.toggleLoginModal(false)" style="background: none; border: none; font-size: 1.5rem; cursor: pointer; color: var(--text-muted);">&times;</button>
          </div>

          <div class="auth-modal-body">
            <!-- Role Selector Tabs -->
            <div class="auth-role-tabs">
              <button class="auth-role-tab active" data-role="student" onclick="RentDirectUI.switchAuthTab('student')">🎓 Student</button>
              <button class="auth-role-tab" data-role="owner" onclick="RentDirectUI.switchAuthTab('owner')">🏠 PG Owner</button>
              <button class="auth-role-tab" data-role="backend_team" onclick="RentDirectUI.switchAuthTab('backend_team')">🛡️ Backend Team</button>
            </div>

            <!-- Demo Quick Login Helper -->
            <div class="demo-account-box" id="demo-account-box">
              <div class="demo-account-header">
                <span id="demo-role-badge">Demo Account: Student</span>
                <button type="button" class="btn-demo-fill" onclick="RentDirectUI.fillDemoCredentials()">⚡ One-Click Fill</button>
              </div>
              <div style="font-size: 0.85rem; color: var(--brand-neutral);">
                Email: <strong id="demo-email-display">ananya@rentdirect.com</strong> • Pass: <strong id="demo-password-display">student123</strong>
              </div>
            </div>

            <!-- Login Form -->
            <form id="auth-login-form" onsubmit="RentDirectUI.handleLoginSubmit(event)">
              <div class="form-field" style="margin-bottom: 0.85rem;">
                <label for="login-email" style="font-size: 0.85rem;">Email Address</label>
                <input type="email" id="login-email" class="form-control" placeholder="name@example.com" required />
              </div>
              <div class="form-field" style="margin-bottom: 1.25rem;">
                <label for="login-password" style="font-size: 0.85rem;">Password</label>
                <input type="password" id="login-password" class="form-control" placeholder="••••••••" required />
              </div>
              <button type="submit" id="btn-login-submit" class="btn btn-primary btn-block btn-lg">
                Log In
              </button>
            </form>
          </div>
        </div>
      </div>
    `;
    document.body.insertAdjacentHTML('beforeend', modalMarkup);
  }

  // Listen for auth change events
  window.addEventListener('rentdirect:auth-changed', () => {
    renderAuthSlot();
    initAdminVerificationCenter(); // re-evaluate permissions (only Backend Team can view bell)
  });

  // Close dropdown when clicking outside
  document.addEventListener('click', (e) => {
    const menu = document.getElementById('user-dropdown');
    const btn = document.querySelector('.user-pill-btn');
    if (menu && btn && !btn.contains(e.target) && !menu.contains(e.target)) {
      menu.classList.remove('open');
    }
  });
}

// Render either Log In button or User Pill dropdown
function renderAuthSlot() {
  const slot = document.getElementById('navbar-auth-slot');
  if (!slot || !window.RentDirectAPI) return;

  const user = RentDirectAPI.getCurrentUser();

  if (!user) {
    slot.innerHTML = `
      <button class="btn btn-outline btn-sm" onclick="RentDirectUI.toggleLoginModal(true)">
        🔑 Log In
      </button>
    `;
  } else {
    let roleClass = 'student';
    let roleLabel = 'Student';
    let roleIcon = '🎓';

    if (user.role === 'backend_team' || user.role === 'admin') {
      roleClass = 'admin';
      roleLabel = 'Backend Team';
      roleIcon = '🛡️';
    } else if (user.role === 'owner') {
      roleClass = 'owner';
      roleLabel = 'Owner';
      roleIcon = '🏠';
    }

    slot.innerHTML = `
      <div class="user-profile-menu">
        <button class="user-pill-btn" onclick="RentDirectUI.toggleUserDropdown()">
          <span>${roleIcon}</span>
          <span>${user.name}</span>
          <span class="user-role-tag ${roleClass}">${roleLabel}</span>
          <span style="font-size: 0.7rem; color: var(--text-muted);">▼</span>
        </button>

        <div class="user-dropdown-menu" id="user-dropdown">
          <div class="user-dropdown-header">
            Signed in as<br>
            <strong style="color: var(--brand-neutral);">${user.email}</strong>
          </div>
          ${user.role === 'backend_team' ? `
            <button class="user-dropdown-link" onclick="RentDirectUI.toggleAdminModal(true)">
              ⚠️ Admin Review: Flags & Status
            </button>
            <button class="user-dropdown-link" onclick="RentDirectUI.toggleAdminModal(true)">
              🛡️ Verification Queue & Inspections
            </button>
            <button class="user-dropdown-link" onclick="RentDirectUI.openDbInspector()">
              📊 Live Database Inspector
            </button>
          ` : ''}
          ${user.role === 'owner' ? `
            <button class="user-dropdown-link" onclick="RentDirectUI.openOwnerInquiries()">
              📩 Student Inquiries
            </button>
            <a href="owner-register.html" class="user-dropdown-link">
              ➕ List a New Property
            </a>
          ` : ''}
          <button class="user-dropdown-link logout-btn" onclick="RentDirectUI.handleLogout()">
            🚪 Log Out
          </button>
        </div>
      </div>
    `;
  }
}

// -----------------------------------------------------------------------------
// PG OWNER INQUIRIES
// -----------------------------------------------------------------------------
function ensureOwnerInquiriesModal() {
  if (document.getElementById('owner-inquiries-modal')) return;

  document.body.insertAdjacentHTML('beforeend', `
    <div class="admin-modal-overlay" id="owner-inquiries-modal">
      <div class="admin-modal-card" style="max-width: 860px;">
        <div class="admin-modal-header">
          <div>
            <h3 style="font-size: 1.2rem; font-weight: 800; color: var(--brand-neutral);">📩 Student Inquiries</h3>
            <p style="font-size: 0.8rem; color: var(--text-secondary); margin-top: 0.2rem;">
              Review visit requests and confirm student move-ins.
            </p>
          </div>
          <button onclick="RentDirectUI.toggleOwnerInquiries(false)" style="background: none; border: none; font-size: 1.5rem; cursor: pointer; color: var(--text-muted);">&times;</button>
        </div>
        <div class="admin-modal-body">
          <div style="display: flex; justify-content: flex-end; margin-bottom: 0.75rem;">
            <button class="btn btn-outline btn-sm" onclick="RentDirectUI.renderOwnerInquiries()">↻ Refresh</button>
          </div>
          <div id="owner-inquiries-content" style="overflow-x: auto; min-height: 180px;"></div>
        </div>
      </div>
    </div>
  `);

  document.getElementById('owner-inquiries-content').addEventListener('click', event => {
    const button = event.target.closest('[data-inquiry-status]');
    if (button) updateOwnerInquiryStatus(button.dataset.inquiryId, button.dataset.inquiryStatus);
  });
}

function openOwnerInquiries() {
  ensureOwnerInquiriesModal();
  toggleOwnerInquiries(true);
}

function toggleOwnerInquiries(open) {
  const modal = document.getElementById('owner-inquiries-modal');
  if (modal) modal.classList.toggle('open', open);
  if (open) renderOwnerInquiries();
}

async function renderOwnerInquiries() {
  const content = document.getElementById('owner-inquiries-content');
  const owner = RentDirectAPI.getCurrentUser();
  if (!content || !owner || owner.role !== 'owner') return;

  content.innerHTML = '<p style="text-align:center; padding: 2rem;">Loading student inquiries...</p>';
  try {
    const inquiries = await RentDirectAPI.getOwnerInquiries(owner.email);
    if (!inquiries.length) {
      content.innerHTML = '<p style="text-align:center; padding: 2rem; color: var(--text-secondary);">No student inquiries yet.</p>';
      return;
    }

    const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, char => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;'
    })[char]);
    const formatDate = value => {
      const date = value ? new Date(value) : null;
      return date && !Number.isNaN(date.getTime()) ? date.toLocaleDateString() : '—';
    };

    content.innerHTML = `
      <table style="width: 100%; border-collapse: collapse; font-size: 0.85rem; text-align: left;">
        <thead>
          <tr style="background: var(--bg-surface-alt); border-bottom: 2px solid var(--border-color);">
            ${['Student', 'Phone', 'College', 'Property', 'Move-in Date', 'Requested', 'Status', 'Action'].map(label => `<th style="padding: 0.6rem;">${label}</th>`).join('')}
          </tr>
        </thead>
        <tbody>
          ${inquiries.map(inquiry => {
            const status = inquiry.status || 'pending';
            const action = status === 'pending'
              ? { label: 'Approve Visit', next: 'visit_approved' }
              : status === 'visit_approved'
                ? { label: 'Confirm Move-In', next: 'move_in_confirmed' }
                : null;
            const statusLabel = {
              pending: 'Awaiting response',
              visit_approved: 'Visit approved',
              move_in_confirmed: 'Move-in confirmed'
            }[status] || status;
            return `
              <tr style="border-bottom: 1px solid var(--border-light);">
                <td style="padding: 0.6rem;">${escapeHtml(inquiry.name)}</td>
                <td style="padding: 0.6rem;">${escapeHtml(inquiry.phone)}</td>
                <td style="padding: 0.6rem;">${escapeHtml(inquiry.college)}</td>
                <td style="padding: 0.6rem;">${escapeHtml(inquiry.propertyTitle)}</td>
                <td style="padding: 0.6rem;">${escapeHtml(inquiry.date)}</td>
                <td style="padding: 0.6rem;">${escapeHtml(formatDate(inquiry.submittedAt))}</td>
                <td style="padding: 0.6rem; white-space: nowrap;">${escapeHtml(statusLabel)}</td>
                <td style="padding: 0.6rem; white-space: nowrap;">
                  ${action ? `<button class="btn btn-primary btn-sm" data-inquiry-status="${action.next}" data-inquiry-id="${escapeHtml(inquiry.id)}">${action.label}</button>` : '<span>Complete</span>'}
                </td>
              </tr>`;
          }).join('')}
        </tbody>
      </table>
    `;
  } catch (error) {
    console.error('Unable to load owner inquiries', error);
    content.innerHTML = '<p style="text-align:center; padding: 2rem; color: var(--danger);">Unable to load student inquiries. Please refresh.</p>';
  }
}

async function updateOwnerInquiryStatus(inquiryId, status) {
  const owner = RentDirectAPI.getCurrentUser();
  if (!owner || owner.role !== 'owner') return;

  try {
    await RentDirectAPI.updateInquiryStatus(inquiryId, status, owner.email);
    showToast(status === 'visit_approved' ? 'Visit approved.' : 'Move-in confirmed.', 'success');
    await renderOwnerInquiries();
  } catch (error) {
    console.error('Unable to update inquiry status', error);
    showToast('Unable to update inquiry status. Please refresh and try again.', 'danger');
  }
}

// Auth modal role switcher helper
let selectedAuthRole = 'student';
const demoAccounts = {
  student: {
    label: 'Student Account',
    email: 'ananya@rentdirect.com',
    password: 'student123'
  },
  owner: {
    label: 'PG Owner Account',
    email: 'ramesh@rentdirect.com',
    password: 'owner123'
  },
  backend_team: {
    label: 'Backend Team (Exclusive Approval Access)',
    email: 'admin@rentdirect.com',
    password: 'admin123'
  }
};

function switchAuthTab(role) {
  selectedAuthRole = demoAccounts[role] ? role : 'student';
  document.querySelectorAll('.auth-role-tab').forEach(t => {
    t.classList.toggle('active', t.getAttribute('data-role') === selectedAuthRole);
  });

  const badgeEl = document.getElementById('demo-role-badge');
  const emailEl = document.getElementById('demo-email-display');
  const demoPasswordEl = document.getElementById('demo-password-display');
  const account = demoAccounts[selectedAuthRole];
  badgeEl.textContent = account.label;
  emailEl.textContent = account.email;
  demoPasswordEl.textContent = account.password;
  fillDemoCredentials();
}

function fillDemoCredentials() {
  const emailInput = document.getElementById('login-email');
  const passInput = document.getElementById('login-password');
  const account = demoAccounts[selectedAuthRole];
  emailInput.value = account.email;
  passInput.value = account.password;
}

async function handleLoginSubmit(e) {
  e.preventDefault();
  const email = document.getElementById('login-email').value.trim();
  const password = document.getElementById('login-password').value.trim();
  const btn = document.getElementById('btn-login-submit');

  btn.disabled = true;
  btn.textContent = 'Signing in...';

  try {
    const res = await RentDirectAPI.login(email, password, selectedAuthRole);
    showToast(`✓ Welcome ${res.user.name}! Signed in as ${res.user.role.replace('_', ' ')}.`, 'success');
    toggleLoginModal(false);
  } catch (err) {
    showToast('Login failed. Please check credentials.', 'danger');
  } finally {
    btn.disabled = false;
    btn.textContent = 'Log In';
  }
}

async function handleLogout() {
  await RentDirectAPI.logout();
  showToast('You have been logged out.', 'info');
}

function toggleUserDropdown() {
  const menu = document.getElementById('user-dropdown');
  if (menu) menu.classList.toggle('open');
}

function toggleLoginModal(open) {
  const modal = document.getElementById('auth-login-modal');
  if (!modal) return;
  modal.classList.toggle('open', open);
  if (open) {
    switchAuthTab('student');
    fillDemoCredentials();
  }
}

// -----------------------------------------------------------------------------
// 5. BACKEND TEAM VERIFICATION & DATE-RANGE INSPECTION CENTER
// STRICT ACCESS CONTROL: ONLY Backend Team can view & approve!
// -----------------------------------------------------------------------------
function initAdminVerificationCenter() {
  const navActions = document.querySelector('.nav-actions');
  if (!navActions) return;

  const isBackend = RentDirectAPI.isBackendTeam();
  let notifBtn = document.getElementById('admin-notif-btn');

  // If user is NOT backend team, hide the bell completely!
  if (!isBackend) {
    if (notifBtn) notifBtn.style.display = 'none';
    return;
  }

  // If user IS backend team, show the bell!
  if (!notifBtn) {
    notifBtn = document.createElement('button');
    notifBtn.id = 'admin-notif-btn';
    notifBtn.className = 'admin-notif-btn';
    notifBtn.title = 'Backend Team: Verification & Inspection Queue';
    notifBtn.innerHTML = `🔔<span class="notif-count-badge empty" id="admin-notif-count">0</span>`;
    notifBtn.addEventListener('click', () => toggleAdminModal(true));
    navActions.insertBefore(notifBtn, navActions.firstChild);
  } else {
    notifBtn.style.display = 'inline-flex';
  }

  // Inject Verification Modal into DOM if missing
  if (!document.getElementById('admin-verify-modal')) {
    const modalMarkup = `
      <div class="admin-modal-overlay" id="admin-verify-modal">
        <div class="admin-modal-card" style="max-width: 680px;">
          <div class="admin-modal-header">
            <div>
              <div style="display: flex; align-items: center; gap: 0.5rem;">
                <h3 style="font-size: 1.15rem; font-weight: 800; color: var(--brand-neutral);">
                  🛡️ Backend Team: Verification & Inspection Center
                </h3>
                <span class="user-role-tag admin">Authorized Only</span>
              </div>
              <p style="font-size: 0.8rem; color: var(--text-secondary); margin-top: 0.2rem;">
                Verify facilities on site. Send date ranges to owners and grant Verified Badges.
              </p>
            </div>
            <button onclick="RentDirectUI.toggleAdminModal(false)" style="background: none; border: none; font-size: 1.5rem; cursor: pointer; color: var(--text-muted);">&times;</button>
          </div>
          <div class="admin-modal-body">
            <section id="admin-review-panel" style="border: 1px solid var(--border-color); border-radius: var(--radius-md); margin-bottom: 1rem; overflow: hidden;">
              <div style="padding: 0.9rem 1rem; background: var(--bg-surface-alt);">
                <h4 style="font-size: 1rem; font-weight: 800; color: var(--brand-neutral);">⚠️ Admin Review: Automated Flags & Status</h4>
                <p style="font-size: 0.78rem; color: var(--text-secondary); margin-top: 0.25rem;">Price flag: rent below ₹3,000. Duplicate flag: matching owner phone, property address, or title.</p>
              </div>
              <div id="admin-review-properties" style="padding: 0.75rem; overflow-x: auto;"></div>
            </section>
            <div id="admin-queue-list">
            <!-- Dynamically populated -->
            </div>
          </div>
        </div>
      </div>
    `;
    document.body.insertAdjacentHTML('beforeend', modalMarkup);
    document.getElementById('admin-review-panel').addEventListener('click', event => {
      const button = event.target.closest('[data-review-save]');
      if (!button) return;
      const propertyId = button.dataset.propertyId;
      const status = Array.from(document.querySelectorAll('[data-review-status]'))
        .find(select => select.dataset.reviewStatus === propertyId)?.value;
      updatePropertyReviewStatus(propertyId, status);
    });
  }

  updateAdminNotificationCount();

  window.addEventListener('rentdirect:notification-updated', () => {
    updateAdminNotificationCount();
    renderAdminQueue();
  });
}

// Update the badge counter on the notification bell
async function updateAdminNotificationCount() {
  const countEl = document.getElementById('admin-notif-count');
  if (!countEl || !window.RentDirectAPI || !RentDirectAPI.isBackendTeam()) return;

  try {
    const notifications = await RentDirectAPI.getAdminNotifications();
    const activeQueue = notifications.filter(n => n.status === 'pending' || n.status === 'inspection_scheduled');

    countEl.textContent = activeQueue.length;
    if (activeQueue.length > 0) {
      countEl.classList.remove('empty');
    } else {
      countEl.classList.add('empty');
    }
  } catch (e) {
    console.warn('Could not update notification count', e);
  }
}

function toggleAdminModal(open) {
  // Guard: Only Backend Team can open this modal
  if (open && !RentDirectAPI.isBackendTeam()) {
    showToast('Access Denied: Only Rent Direct Backend Team can approve listings.', 'danger');
    toggleLoginModal(true);
    switchAuthTab('backend_team');
    return;
  }

  const modal = document.getElementById('admin-verify-modal');
  if (!modal) return;

  modal.classList.toggle('open', open);
  if (open) {
    renderAdminQueue();
  }
}

// Helper: Format default date range (Tomorrow to +3 days)
function getDefaultDateRange() {
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const plusThree = new Date();
  plusThree.setDate(plusThree.getDate() + 4);

  const format = (d) => d.toISOString().split('T')[0];
  return { start: format(tomorrow), end: format(plusThree) };
}

// Render queue items inside the Backend Team modal
async function renderAdminQueue() {
  const container = document.getElementById('admin-queue-list');
  if (!container || !window.RentDirectAPI) return;

  try {
    await renderAdminReviewPanel();
    const notifications = await RentDirectAPI.getAdminNotifications();
    const pendingList = notifications.filter(n => n.status === 'pending' || n.status === 'inspection_scheduled');

    if (pendingList.length === 0) {
      container.innerHTML = `
        <div style="text-align: center; padding: 2.5rem 1rem;">
          <div style="font-size: 2.8rem; margin-bottom: 0.5rem;">✅</div>
          <h4 style="font-size: 1.15rem; font-weight: 700; color: var(--brand-neutral);">Verification Queue Clear</h4>
          <p style="font-size: 0.85rem; color: var(--text-secondary); margin-top: 0.35rem;">
            All submitted owner accommodations have been inspected and reviewed.
          </p>
        </div>
      `;
      return;
    }

    const defaultDates = getDefaultDateRange();

    container.innerHTML = pendingList.map(item => {
      const isScheduled = item.status === 'inspection_scheduled';

      return `
        <div class="admin-queue-item" data-id="${item.propertyId}">
          <div class="queue-item-header">
            <div>
              <div style="font-size: 0.75rem; font-weight: 700; color: var(--brand-secondary); text-transform: uppercase;">
                🎓 ${item.collegeName}
              </div>
              <h4 style="font-size: 1.1rem; font-weight: 800; color: var(--brand-neutral); margin: 0.2rem 0;">
                ${item.propertyTitle}
              </h4>
              <div style="font-size: 0.85rem; color: var(--text-secondary);">
                Owner: <strong>${item.ownerName}</strong> (${item.ownerPhone})
              </div>
            </div>
            <div style="text-align: right;">
              <div style="font-size: 1rem; font-weight: 800; color: var(--brand-primary);">₹${item.price.toLocaleString('en-IN')}/mo</div>
              <span style="font-size: 0.75rem; background: ${isScheduled ? '#e0f2fe' : '#fef3c7'}; color: ${isScheduled ? '#0369a1' : '#92400e'}; padding: 0.2rem 0.6rem; border-radius: var(--radius-full); font-weight: 700;">
                ${isScheduled ? '📅 Inspection Dispatched' : '⏳ Pending Inspection Setup'}
              </span>
            </div>
          </div>

          <!-- Claimed Amenities -->
          <div style="font-size: 0.8rem; color: var(--text-muted);">
            Claimed Facilities: ${(item.amenities || []).join(' • ')}
          </div>

          <!-- STAGE 1: SEND DATE RANGE TO OWNER -->
          ${!isScheduled ? `
            <div class="inspection-scheduler-box">
              <div style="font-size: 0.85rem; font-weight: 700; color: var(--brand-neutral);">
                📅 Step 1: Send Campus Inspection Date Range to Owner
              </div>
              <p style="font-size: 0.8rem; color: var(--text-secondary); margin: 0;">
                Provide an approximate date range (not an exact day) when our verification agent will visit campus to physically inspect rooms and Wi-Fi.
              </p>

              <div class="date-range-row">
                <div>
                  <label style="font-size: 0.75rem; font-weight: 700; color: var(--text-muted); text-transform: uppercase;">Earliest Visit</label>
                  <input type="date" id="inspect-start-${item.propertyId}" class="form-control" value="${defaultDates.start}" style="padding: 0.4rem 0.6rem; font-size: 0.85rem;" />
                </div>
                <div>
                  <label style="font-size: 0.75rem; font-weight: 700; color: var(--text-muted); text-transform: uppercase;">Latest Visit</label>
                  <input type="date" id="inspect-end-${item.propertyId}" class="form-control" value="${defaultDates.end}" style="padding: 0.4rem 0.6rem; font-size: 0.85rem;" />
                </div>
              </div>

              <button class="btn btn-primary btn-sm" onclick="RentDirectUI.handleSendDateRange('${item.propertyId}')">
                📅 Send Inspection Date Range to Owner
              </button>
            </div>
          ` : `
            <!-- STAGE 2: PHYSICAL FACILITY CHECKLIST & APPROVAL -->
            <div class="inspection-scheduler-box" style="border-color: #7dd3fc; background: #f0f9ff;">
              <div style="display: flex; justify-content: space-between; align-items: center;">
                <div style="font-size: 0.85rem; font-weight: 700; color: #0369a1;">
                  🔍 Step 2: Physical Facility Checklist (Inspected On Site)
                </div>
                <span style="font-size: 0.75rem; color: #0284c7; font-weight: 600;">
                  Window: ${item.inspectionWindow?.startDate} to ${item.inspectionWindow?.endDate}
                </span>
              </div>
              
              <div class="facility-checklist">
                <label class="checklist-label">
                  <input type="checkbox" id="check-wifi-${item.propertyId}" checked>
                  ✓ High-speed Wi-Fi tested on site (fiber speeds confirmed)
                </label>
                <label class="checklist-label">
                  <input type="checkbox" id="check-mess-${item.propertyId}" checked>
                  ✓ 3 Times Meals / Kitchen hygiene verified
                </label>
                <label class="checklist-label">
                  <input type="checkbox" id="check-ac-${item.propertyId}" checked>
                  ✓ AC & 24x7 generator power backup operational
                </label>
                <label class="checklist-label">
                  <input type="checkbox" id="check-cctv-${item.propertyId}" checked>
                  ✓ CCTV security & campus walking distance accurate
                </label>
              </div>

              <div class="queue-item-actions">
                <button class="btn-approve" onclick="RentDirectUI.handleConfirmApproval('${item.propertyId}', true)">
                  ✓ Facilities Confirmed - Grant Verified Badge
                </button>
                <button class="btn-reject" onclick="RentDirectUI.handleConfirmApproval('${item.propertyId}', false)">
                  ✕ Reject - Facilities Did Not Match
                </button>
              </div>
            </div>
          `}
        </div>
      `;
    }).join('');

  } catch (e) {
    console.error('Error rendering admin queue', e);
  }
}

async function renderAdminReviewPanel() {
  const container = document.getElementById('admin-review-properties');
  if (!container) return;
  if (!RentDirectAPI.isBackendTeam()) return;

  container.innerHTML = '<p style="text-align:center; padding: 1.5rem;">Loading properties and automated flags...</p>';
  try {
    const properties = await RentDirectAPI.getProperties();
    const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, char => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;'
    })[char]);

    if (!properties.length) {
      container.innerHTML = '<p style="text-align:center; padding: 1.5rem; color: var(--text-secondary);">No properties found.</p>';
      return;
    }

    container.innerHTML = `
      <table style="width: 100%; border-collapse: collapse; font-size: 0.8rem; text-align: left;">
        <thead><tr style="border-bottom: 2px solid var(--border-color);">
          <th style="padding: 0.55rem;">Property / Owner</th>
          <th style="padding: 0.55rem;">Automated Flags</th>
          <th style="padding: 0.55rem;">Review Status</th>
          <th style="padding: 0.55rem;">Action</th>
        </tr></thead>
        <tbody>${properties.map(property => {
          const flags = [];
          if (property.price_flag) flags.push('<span style="color:#b91c1c;font-weight:700;">⚑ Price below ₹3,000</span>');
          if (property.duplicate_flag) {
            const matches = (property.duplicate_matches || []).map(match =>
              `${escapeHtml(match.title || match.id)} (${escapeHtml((match.reasons || []).join(', '))})`
            ).join('; ');
            flags.push(`<span style="color:#b45309;font-weight:700;">⚑ Possible duplicate${matches ? `: ${matches}` : ''}</span>`);
          }
          if (!flags.length) flags.push('<span style="color:#166534;">No automated flags</span>');
          const status = ['reviewed', 'pending', 'unverified'].includes(property.reviewStatus)
            ? property.reviewStatus
            : getPropertyReviewBadge(property).className;
          return `
            <tr style="border-bottom: 1px solid var(--border-light);">
              <td style="padding: 0.55rem; min-width: 180px;">
                <strong>${escapeHtml(property.title)}</strong><br>
                <span style="color:var(--text-muted);">${escapeHtml(property.owner?.name || 'Owner')} · ${escapeHtml(property.owner?.phone || 'No phone')}</span>
              </td>
              <td style="padding: 0.55rem; min-width: 200px;">${flags.join('<br>')}</td>
              <td style="padding: 0.55rem;">
                <select class="form-control" data-review-status="${escapeHtml(property.id)}" style="min-width: 125px; padding: 0.35rem;">
                  <option value="reviewed" ${status === 'reviewed' ? 'selected' : ''}>✓ Reviewed</option>
                  <option value="pending" ${status === 'pending' ? 'selected' : ''}>⏳ Pending</option>
                  <option value="unverified" ${status === 'unverified' ? 'selected' : ''}>⚠ Unverified</option>
                </select>
              </td>
              <td style="padding: 0.55rem; white-space: nowrap;">
                <button class="btn btn-primary btn-sm" data-review-save data-property-id="${escapeHtml(property.id)}">Save</button>
              </td>
            </tr>`;
        }).join('')}</tbody>
      </table>
    `;
  } catch (error) {
    console.error('Unable to load automated property review flags', error);
    container.innerHTML = '<p style="text-align:center; padding: 1.5rem; color: var(--danger);">Unable to load properties for review.</p>';
  }
}

async function updatePropertyReviewStatus(propertyId, status) {
  if (!RentDirectAPI.isBackendTeam()) {
    showToast('Access denied: Backend Team only.', 'danger');
    return;
  }
  try {
    await RentDirectAPI.setPropertyReviewStatus(propertyId, status);
    showToast('Property review status updated.', 'success');
    await renderAdminReviewPanel();
  } catch (error) {
    console.error('Unable to update property review status', error);
    showToast('Unable to update property review status.', 'danger');
  }
}

// Handler: Backend Team dispatches date range to owner
async function handleSendDateRange(propertyId) {
  const start = document.getElementById(`inspect-start-${propertyId}`)?.value;
  const end = document.getElementById(`inspect-end-${propertyId}`)?.value;

  if (!start || !end) {
    showToast('Please specify both start and end dates for the inspection range.', 'danger');
    return;
  }

  try {
    await RentDirectAPI.scheduleInspection(propertyId, {
      startDate: start,
      endDate: end,
      notes: 'Physical campus and facility verification window'
    });

    showToast(`✓ Inspection Date Range (${start} to ${end}) dispatched to owner!`, 'success');
    renderAdminQueue();
    updateAdminNotificationCount();

    if (typeof loadProperties === 'function') {
      loadProperties();
    }
  } catch (e) {
    showToast('Failed to schedule inspection', 'danger');
  }
}

// Handler: Backend Team confirms physical checklist and issues Verified Badge
async function handleConfirmApproval(propertyId, approve) {
  try {
    const checklist = [];
    if (document.getElementById(`check-wifi-${propertyId}`)?.checked) checklist.push('Wi-Fi Speed Verified');
    if (document.getElementById(`check-mess-${propertyId}`)?.checked) checklist.push('3 Meals Kitchen Hygiene Verified');
    if (document.getElementById(`check-ac-${propertyId}`)?.checked) checklist.push('AC & Power Backup Verified');
    if (document.getElementById(`check-cctv-${propertyId}`)?.checked) checklist.push('CCTV & Security Confirmed');

    await RentDirectAPI.verifyProperty(propertyId, {
      approved: approve,
      checklist: checklist,
      notes: approve ? 'Inspected in person. All facilities confirmed accurate.' : 'Facilities did not match claims.'
    });

    showToast(approve ? '✓ Listing Verified! Green Verified Badge granted.' : 'Listing verification rejected.', approve ? 'success' : 'danger');

    renderAdminQueue();
    updateAdminNotificationCount();

    if (typeof loadProperties === 'function') {
      loadProperties();
    }
  } catch (e) {
    showToast('Verification update failed', 'danger');
  }
}

// -----------------------------------------------------------------------------
// 6. LIVE DATABASE & STUDENT RECORDS INSPECTOR (FOR HACKATHON JUDGES)
// -----------------------------------------------------------------------------
function ensureDbInspectorModal() {
  if (document.getElementById('db-inspector-modal')) return;

  const modalHtml = `
    <div class="admin-modal-overlay" id="db-inspector-modal">
      <div class="admin-modal-card" style="max-width: 820px;">
        <div class="admin-modal-header">
          <div>
            <div style="display: flex; align-items: center; gap: 0.5rem;">
              <h3 style="font-size: 1.2rem; font-weight: 800; color: var(--brand-neutral);">
                📊 Live Database Inspector
              </h3>
              <span class="user-role-tag admin">Server & Storage View</span>
            </div>
            <p style="font-size: 0.8rem; color: var(--text-secondary); margin-top: 0.2rem;">
              Direct view of student registrations, owner records, and JSON storage.
            </p>
          </div>
          <button onclick="RentDirectUI.toggleDbModal(false)" style="background: none; border: none; font-size: 1.5rem; cursor: pointer; color: var(--text-muted);">&times;</button>
        </div>

        <div class="admin-modal-body">
          <div style="display: flex; justify-content: flex-end; gap: 0.5rem;">
            <button class="btn btn-outline btn-sm" onclick="RentDirectUI.refreshDbInspector()">↻ Refresh</button>
            <button class="btn btn-outline btn-sm" onclick="RentDirectUI.resetInspectorData()">🗑️ Reset / Clear Test Data</button>
          </div>

          <!-- DB Tabs -->
          <div style="display: flex; gap: 0.5rem; border-bottom: 1px solid var(--border-color); padding-bottom: 0.75rem;">
            <button class="btn btn-outline btn-sm active-db-tab" id="tab-btn-students" onclick="RentDirectUI.switchDbTab('students')">
              🎓 Students (<span id="db-count-students">0</span>)
            </button>
            <button class="btn btn-outline btn-sm" id="tab-btn-owners" onclick="RentDirectUI.switchDbTab('owners')">
              🏠 PG Owners (<span id="db-count-owners">0</span>)
            </button>
            <button class="btn btn-outline btn-sm" id="tab-btn-inquiries" onclick="RentDirectUI.switchDbTab('inquiries')">
              📩 Inquiries (<span id="db-count-inquiries">0</span>)
            </button>
            <button class="btn btn-outline btn-sm" id="tab-btn-raw" onclick="RentDirectUI.switchDbTab('raw')">
              💾 Raw JSON Store
            </button>
          </div>

          <!-- Tab Content Display Area -->
          <div id="db-tab-content" style="overflow-x: auto; min-height: 220px;">
            <!-- Rendered by JS -->
          </div>
        </div>
      </div>
    </div>
  `;
  document.body.insertAdjacentHTML('beforeend', modalHtml);
}

let activeDbTab = 'students';
async function openDbInspector() {
  ensureDbInspectorModal();
  toggleDbModal(true);
}

function toggleDbModal(open) {
  if (open) ensureDbInspectorModal();
  const modal = document.getElementById('db-inspector-modal');
  if (modal) modal.classList.toggle('open', open);
  if (open) switchDbTab(activeDbTab);
}

async function switchDbTab(tabName) {
  activeDbTab = tabName;
  ['students', 'owners', 'inquiries', 'raw'].forEach(t => {
    const btn = document.getElementById(`tab-btn-${t}`);
    if (btn) {
      if (t === tabName) {
        btn.classList.add('btn-primary');
        btn.classList.remove('btn-outline');
      } else {
        btn.classList.remove('btn-primary');
        btn.classList.add('btn-outline');
      }
    }
  });

  const content = document.getElementById('db-tab-content');
  if (!content) return;

  content.onclick = event => {
    const deleteButton = event.target.closest('[data-db-delete]');
    if (deleteButton) {
      deleteInspectorRecord(deleteButton.dataset.collection, deleteButton.dataset.recordId);
    }
  };

  content.innerHTML = '<p style="text-align:center; padding: 2rem;">Loading database records...</p>';
  try {
    const data = await RentDirectAPI.getInspectorData();
    const { students, owners, inquiries } = data;
    document.getElementById('db-count-students').textContent = students.length;
    document.getElementById('db-count-owners').textContent = owners.length;
    document.getElementById('db-count-inquiries').textContent = inquiries.length;

    const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, char => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;'
    })[char]);
    const formatDate = value => {
      const date = value ? new Date(value) : null;
      return date && !Number.isNaN(date.getTime()) ? date.toLocaleDateString() : '—';
    };
    const renderTable = (collection, records, columns, getValues) => {
      if (!records.length) {
        return `<p style="text-align:center; padding: 2rem; color: var(--text-secondary);">No ${collection} records found.</p>`;
      }
      return `
        <table style="width: 100%; border-collapse: collapse; font-size: 0.85rem; text-align: left;">
          <thead><tr style="background: var(--bg-surface-alt); border-bottom: 2px solid var(--border-color);">
            ${columns.map(column => `<th style="padding: 0.6rem;">${escapeHtml(column)}</th>`).join('')}
            <th style="padding: 0.6rem;">Action</th>
          </tr></thead>
          <tbody>${records.map(record => `
            <tr style="border-bottom: 1px solid var(--border-light);">
              ${getValues(record).map(value => `<td style="padding: 0.6rem;">${escapeHtml(value || '—')}</td>`).join('')}
              <td style="padding: 0.6rem; white-space: nowrap;">
                <button class="btn btn-outline btn-sm" data-db-delete
                  data-collection="${escapeHtml(collection)}"
                  data-record-id="${escapeHtml(record.id)}" aria-label="Delete ${escapeHtml(collection)} record">🗑️ Delete</button>
              </td>
            </tr>`).join('')}
          </tbody>
        </table>`;
    };

    if (tabName === 'students') {
      content.innerHTML = renderTable('students', students,
        ['Student Name', 'Email', 'Phone', 'College', 'Course & Year', 'Budget', 'Registered'],
        student => [
          student.name,
          student.email,
          student.phone,
          student.collegeName || student.collegeId,
          `${student.course || 'B.Tech'} (${student.year || '1st Year'})`,
          student.budget && `₹${student.budget}`,
          formatDate(student.registeredAt)
        ]);
    } else if (tabName === 'owners') {
      content.innerHTML = renderTable('owners', owners,
        ['Owner Name', 'Phone', 'Email', 'Registered At'],
        owner => [owner.name, owner.phone, owner.email, formatDate(owner.registeredAt)]);
    } else if (tabName === 'inquiries') {
      content.innerHTML = renderTable('inquiries', inquiries,
        ['Name', 'Phone', 'College', 'Property', 'Visit Date', 'Submitted'],
        inquiry => [
          inquiry.name,
          inquiry.phone,
          inquiry.college,
          inquiry.propertyTitle,
          inquiry.date,
          formatDate(inquiry.submittedAt)
        ]);
    } else {
      const fullStore = { students, owners, inquiries };
      content.innerHTML = `
        <div>
          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.5rem;">
            <span style="font-size: 0.75rem; color: var(--text-muted); font-family: monospace;">Backend API + localStorage records</span>
            <button class="btn btn-outline btn-sm" onclick="navigator.clipboard.writeText(document.getElementById('raw-json-box').innerText); RentDirectUI.showToast('Copied JSON to clipboard!', 'success');">📋 Copy JSON</button>
          </div>
          <pre id="raw-json-box" style="background: #0f172a; color: #38bdf8; padding: 1rem; border-radius: var(--radius-md); font-size: 0.75rem; max-height: 280px; overflow-y: auto; font-family: monospace;">${escapeHtml(JSON.stringify(fullStore, null, 2))}</pre>
        </div>
      `;
    }
  } catch (error) {
    console.error('Unable to refresh Live Database Inspector', error);
    content.innerHTML = '<p style="text-align:center; padding: 2rem; color: var(--danger);">Unable to load database records. Please refresh.</p>';
  }
}

async function deleteInspectorRecord(collection, recordId) {
  if (!window.confirm('Delete this record from the database and local storage?')) return;
  try {
    await RentDirectAPI.deleteInspectorRecord(collection, recordId);
    showToast('Record deleted.', 'success');
    await switchDbTab(activeDbTab);
  } catch (error) {
    console.error('Unable to delete database record', error);
    showToast('Record could not be deleted.', 'danger');
  }
}

async function resetInspectorData() {
  if (!window.confirm('Clear all student, PG owner, and inquiry test records from the backend and local storage? This cannot be undone.')) return;
  try {
    await RentDirectAPI.resetInspectorData();
    showToast('Student, owner, and inquiry test data cleared.', 'success');
    await switchDbTab(activeDbTab);
  } catch (error) {
    console.error('Unable to clear database test data', error);
    showToast('Test data could not be cleared.', 'danger');
  }
}

function refreshDbInspector() {
  return switchDbTab(activeDbTab);
}

// Toast Alert notification helper
function showToast(message, type = 'success') {
  let toast = document.getElementById('rd-toast');
  if (!toast) {
    toast = document.createElement('div');
    toast.id = 'rd-toast';
    toast.style.cssText = `
      position: fixed;
      bottom: 24px;
      right: 24px;
      padding: 14px 22px;
      background: #1e293b;
      color: #fff;
      border-radius: 8px;
      box-shadow: 0 10px 15px -3px rgba(0,0,0,0.2);
      font-weight: 500;
      font-size: 0.95rem;
      z-index: 10000;
      transition: all 0.3s ease;
      opacity: 0;
      transform: translateY(20px);
    `;
    document.body.appendChild(toast);
  }

  if (type === 'success') {
    toast.style.backgroundColor = '#065f46';
  } else if (type === 'danger') {
    toast.style.backgroundColor = '#991b1b';
  } else {
    toast.style.backgroundColor = '#1e293b';
  }

  toast.textContent = message;
  toast.style.opacity = '1';
  toast.style.transform = 'translateY(0)';

  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateY(20px)';
  }, 3500);
}

// -----------------------------------------------------------------------------
// 7. ACCOMMODATION COMPARISON SYSTEM
// -----------------------------------------------------------------------------
const COMPARE_STORAGE_KEY = 'rentdirect_compare_ids';

function getCompareIds() {
  try {
    const raw = sessionStorage.getItem(COMPARE_STORAGE_KEY);
    const ids = raw ? JSON.parse(raw) : [];
    return Array.isArray(ids) ? ids.map(String) : [];
  } catch (e) {
    return [];
  }
}

function saveCompareIds(ids) {
  try {
    sessionStorage.setItem(COMPARE_STORAGE_KEY, JSON.stringify(ids.slice(0, 3)));
    window.dispatchEvent(new CustomEvent('rentdirect:compare-changed', { detail: { ids } }));
  } catch (e) {
    console.error('Error saving compare IDs to sessionStorage', e);
  }
}

function toggleCompare(propertyId, event) {
  if (event) {
    event.preventDefault();
    event.stopPropagation();
  }
  const idStr = String(propertyId);
  let ids = getCompareIds();
  const index = ids.indexOf(idStr);

  if (index >= 0) {
    ids.splice(index, 1);
    saveCompareIds(ids);
    showToast('Removed from comparison', 'info');
  } else {
    if (ids.length >= 3) {
      showToast('You can compare up to 3 PGs at a time.', 'danger');
      return;
    }
    ids.push(idStr);
    saveCompareIds(ids);
    showToast(`Added to comparison (${ids.length}/3)`, 'success');
  }
  updateCompareUI();
}

function removeCompare(propertyId) {
  const idStr = String(propertyId);
  let ids = getCompareIds();
  ids = ids.filter(id => id !== idStr);
  saveCompareIds(ids);
  showToast('Removed from comparison', 'info');
  updateCompareUI();
}

function clearCompare() {
  saveCompareIds([]);
  showToast('Comparison cleared', 'info');
  updateCompareUI();
}

function ensureCompareDOM() {
  // 1. Sticky Bottom Comparison Bar
  if (!document.getElementById('compare-sticky-bar')) {
    const bar = document.createElement('div');
    bar.id = 'compare-sticky-bar';
    bar.className = 'compare-sticky-bar';
    bar.setAttribute('role', 'region');
    bar.setAttribute('aria-label', 'Accommodation Comparison Bar');
    bar.innerHTML = `
      <div class="compare-bar-content">
        <div class="compare-bar-left">
          <div class="compare-bar-badge">
            <span>⚖️</span>
            <strong id="compare-bar-count">0/3 Selected</strong>
          </div>
          <div class="compare-bar-chips" id="compare-bar-chips"></div>
        </div>
        <div class="compare-bar-actions">
          <button type="button" class="btn btn-ghost btn-sm compare-clear-btn" onclick="RentDirectUI.clearCompare()">
            Clear
          </button>
          <button type="button" class="btn btn-primary btn-sm compare-now-btn" onclick="RentDirectUI.openCompareModal()">
            Compare Now →
          </button>
        </div>
      </div>
    `;
    document.body.appendChild(bar);
  }

  // 2. Compare Modal
  if (!document.getElementById('compare-modal')) {
    const modal = document.createElement('div');
    modal.id = 'compare-modal';
    modal.className = 'admin-modal-overlay';
    modal.innerHTML = `
      <div class="admin-modal-card compare-modal-card">
        <div class="admin-modal-header" style="background: rgba(255, 255, 255, 0.95);">
          <div>
            <div style="display: flex; align-items: center; gap: 0.5rem; flex-wrap: wrap;">
              <h3 style="font-size: 1.25rem; font-weight: 800; color: var(--brand-neutral);">
                ⚖️ Accommodation Comparison
              </h3>
              <span class="active-badge-pill" id="compare-modal-count-badge">0 PGs</span>
            </div>
            <p style="font-size: 0.825rem; color: var(--text-secondary); margin-top: 0.2rem;">
              Side-by-side transparent metrics: rent, true monthly cost, security deposit, notice period, and house rules.
            </p>
          </div>
          <button type="button" onclick="RentDirectUI.closeCompareModal()" style="background: none; border: none; font-size: 1.6rem; cursor: pointer; color: var(--text-muted);">&times;</button>
        </div>

        <div class="admin-modal-body" style="padding: 1.25rem; overflow-y: auto;">
          <div class="compare-table-wrapper" id="compare-table-wrapper">
            <!-- Dynamic comparison table -->
          </div>
        </div>

        <div style="padding: 1rem 1.5rem; background: var(--bg-surface-alt); border-top: 1px solid var(--border-color); display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 0.75rem;">
          <div style="font-size: 0.825rem; color: var(--text-secondary); display: flex; align-items: center; gap: 0.4rem;">
            <span>🛡️</span> <strong>100% Zero Brokerage:</strong> Connect directly with owners. No commissions added.
          </div>
          <div style="display: flex; gap: 0.5rem; flex-wrap: wrap;">
            <button type="button" class="btn btn-outline btn-sm" onclick="RentDirectUI.clearCompare(); RentDirectUI.closeCompareModal();">
              🗑️ Clear Comparison
            </button>
            <button type="button" class="btn btn-primary btn-sm" onclick="RentDirectUI.closeCompareModal()">
              Done
            </button>
          </div>
        </div>
      </div>
    `;
    document.body.appendChild(modal);

    modal.addEventListener('click', (e) => {
      if (e.target === modal) closeCompareModal();
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && modal.classList.contains('open')) {
        closeCompareModal();
      }
    });
  }
}

async function updateCompareUI() {
  ensureCompareDOM();
  const ids = getCompareIds();

  // 1. Update all compare toggle buttons across cards on the current page
  document.querySelectorAll('[data-compare-id]').forEach(btn => {
    const propId = String(btn.dataset.compareId);
    const isSelected = ids.includes(propId);
    btn.classList.toggle('active', isSelected);
    btn.setAttribute('aria-pressed', String(isSelected));
    btn.innerHTML = `
      <span class="compare-icon">${isSelected ? '✓' : '+'}</span>
      <span class="compare-label">${isSelected ? 'Compared' : 'Compare'}</span>
    `;
  });

  // 2. Update Sticky Bar
  const bar = document.getElementById('compare-sticky-bar');
  const countEl = document.getElementById('compare-bar-count');
  const chipsContainer = document.getElementById('compare-bar-chips');

  if (!bar) return;

  if (ids.length === 0) {
    bar.classList.remove('visible');
    const modal = document.getElementById('compare-modal');
    if (modal && modal.classList.contains('open')) {
      closeCompareModal();
    }
    return;
  }

  bar.classList.add('visible');
  if (countEl) countEl.textContent = `${ids.length}/3 Selected`;

  try {
    let properties = [];
    if (window.currentProperties && window.currentProperties.length > 0) {
      properties = window.currentProperties;
    } else if (window.RentDirectAPI) {
      properties = await RentDirectAPI.getProperties();
    }
    const propMap = new Map(properties.map(p => [String(p.id), p]));

    if (chipsContainer) {
      chipsContainer.innerHTML = ids.map(id => {
        const prop = propMap.get(id);
        const title = prop ? prop.title : `PG #${id}`;
        return `
          <div class="compare-chip" title="${title}">
            <span>${title}</span>
            <button type="button" class="compare-chip-remove" onclick="RentDirectUI.removeCompare('${id}')" aria-label="Remove ${title}">&times;</button>
          </div>
        `;
      }).join('');
    }

    // If modal is open, re-render it in real-time
    const modal = document.getElementById('compare-modal');
    if (modal && modal.classList.contains('open')) {
      renderCompareTableContent(ids, propMap);
    }
  } catch (e) {
    console.error('Error updating compare bar', e);
  }
}

async function openCompareModal() {
  ensureCompareDOM();
  const ids = getCompareIds();
  if (ids.length === 0) {
    showToast('Select at least 1 PG to compare.', 'info');
    return;
  }

  const modal = document.getElementById('compare-modal');
  if (!modal) return;

  modal.classList.add('open');
  document.body.style.overflow = 'hidden';

  try {
    let properties = [];
    if (window.currentProperties && window.currentProperties.length > 0) {
      properties = window.currentProperties;
    } else if (window.RentDirectAPI) {
      properties = await RentDirectAPI.getProperties();
    }
    const propMap = new Map(properties.map(p => [String(p.id), p]));
    renderCompareTableContent(ids, propMap);
  } catch (e) {
    console.error('Error rendering comparison modal', e);
  }
}

function closeCompareModal() {
  const modal = document.getElementById('compare-modal');
  if (modal) modal.classList.remove('open');
  document.body.style.overflow = '';
}

function renderCompareTableContent(ids, propMap) {
  const wrapper = document.getElementById('compare-table-wrapper');
  const countBadge = document.getElementById('compare-modal-count-badge');
  if (!wrapper) return;

  if (countBadge) countBadge.textContent = `${ids.length} of 3 PGs Selected`;

  const selectedProps = ids.map(id => propMap.get(id)).filter(Boolean);

  if (selectedProps.length === 0) {
    wrapper.innerHTML = `
      <div style="text-align: center; padding: 3rem 1rem;">
        <div style="font-size: 2.5rem; margin-bottom: 0.5rem;">⚖️</div>
        <h4>No PGs selected for comparison</h4>
        <p style="color: var(--text-secondary); margin-top: 0.25rem;">Select up to 3 PGs from the listings to compare metrics.</p>
      </div>
    `;
    return;
  }

  // Helper for rules extraction
  const getCurfew = p => {
    const match = (p.rules || '').match(/\b\d{1,2}(?::\d{2})?\s*(?:AM|PM)\b/i);
    return match ? `${match[0]} Gate Closing` : '10:00 PM (Standard Student Curfew)';
  };

  const getFoodPolicy = p => {
    const hasMeals = (p.amenities || []).some(a => a.toLowerCase().includes('meal'));
    return hasMeals
      ? '🍽️ 3 Times Daily Meals Included (Homely Breakfast, Lunch & Dinner)'
      : '🍜 Self-Cooking / External Mess available nearby';
  };

  const getGuestPolicy = p => {
    if ((p.rules || '').toLowerCase().includes('visitor') || (p.rules || '').toLowerCase().includes('guest')) {
      return '👥 Visitors allowed in common reception/lounge until 8:00 PM';
    }
    return '👥 Daytime visitors permitted in common area (No overnight guests)';
  };

  const compareWeights = window._rdCompareWeights || (window._rdCompareWeights = { budget: 40, distance: 30, safety: 30 });
  const scoredMatches = window.RentDirectAI?.computeWeightedMatches
    ? window.RentDirectAI.computeWeightedMatches(selectedProps, compareWeights)
    : selectedProps.map(p => ({ property: p, matchPercent: 85, isBestPick: false }));
  const matchById = new Map(scoredMatches.map(m => [m.property.id, m]));

  const tableHTML = `
    <div class="ai-match-weights-panel">
      <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:0.5rem;">
        <strong style="font-size:0.88rem; color:var(--brand-neutral);">✨ AI Weighted Match Scorer</strong>
        <span style="font-size:0.75rem; color:var(--text-secondary);">Drag sliders to re-rank PGs by your priorities</span>
      </div>
      <div class="ai-match-weights-grid">
        <div class="ai-weight-slider-box">
          <label for="ai-w-budget"><span>Budget Weight</span><span id="ai-w-budget-val">${compareWeights.budget}%</span></label>
          <input type="range" id="ai-w-budget" min="0" max="100" value="${compareWeights.budget}" />
        </div>
        <div class="ai-weight-slider-box">
          <label for="ai-w-distance"><span>Distance Weight</span><span id="ai-w-distance-val">${compareWeights.distance}%</span></label>
          <input type="range" id="ai-w-distance" min="0" max="100" value="${compareWeights.distance}" />
        </div>
        <div class="ai-weight-slider-box">
          <label for="ai-w-safety"><span>Safety / Verification</span><span id="ai-w-safety-val">${compareWeights.safety}%</span></label>
          <input type="range" id="ai-w-safety" min="0" max="100" value="${compareWeights.safety}" />
        </div>
      </div>
    </div>

    <table class="compare-table">
      <thead>
        <tr>
          <th>
            <div class="compare-metric-title">Accommodation</div>
            <div class="compare-metric-desc">Overview & Location</div>
          </th>
          ${selectedProps.map(p => {
            const review = getPropertyReviewBadge(p);
            const matchInfo = matchById.get(p.id) || { matchPercent: 85, isBestPick: false };
            return `
              <th>
                <div class="compare-property-header">
                  <img src="${p.images[0]}" alt="${p.title}" class="compare-property-img" />
                  <div style="display:flex; gap:0.35rem; flex-wrap:wrap; align-items:center; margin-bottom:0.25rem;">
                    <span class="ai-match-badge" data-ai-match-id="${p.id}">✨ ${matchInfo.matchPercent}% AI Match</span>
                    <span class="ai-best-pick-badge" data-ai-best-id="${p.id}" style="display:${matchInfo.isBestPick ? 'inline-flex' : 'none'};">🏆 AI Best Value Pick</span>
                  </div>
                  <div class="compare-property-title">${p.title}</div>
                  <div style="display: flex; gap: 0.35rem; flex-wrap: wrap; margin-top: 0.2rem;">
                    <span class="compare-pill-tag" style="background: var(--brand-secondary-light); color: var(--brand-secondary);">
                      🎓 ${p.collegeName || 'Partner Campus'}
                    </span>
                    <span class="compare-pill-tag ${p.gender === 'boys' ? 'badge-gender boys' : p.gender === 'girls' ? 'badge-gender girls' : 'badge-gender unisex'}" style="position: static; padding: 0.15rem 0.5rem;">
                      ${p.gender.toUpperCase()}
                    </span>
                    <span class="review-status-badge ${review.className}" style="position: static; font-size: 0.7rem; padding: 0.15rem 0.5rem;">
                      ${review.label}
                    </span>
                  </div>
                  <button type="button" class="compare-table-remove-btn" onclick="RentDirectUI.removeCompare('${p.id}')">
                    ✕ Remove from compare
                  </button>
                </div>
              </th>
            `;
          }).join('')}
        </tr>
      </thead>
      <tbody>
        <!-- Base Monthly Rent -->
        <tr>
          <td>
            <div class="compare-metric-title">💵 Base Monthly Rent</div>
            <div class="compare-metric-desc">Core room rent without food/extras</div>
          </td>
          ${selectedProps.map(p => `
            <td>
              <div class="compare-highlight-price">₹${p.price.toLocaleString('en-IN')} <span style="font-size: 0.78rem; font-weight: 600; color: var(--text-secondary);">/month</span></div>
              <div style="font-size: 0.8rem; color: var(--text-secondary); margin-top: 0.35rem;">
                Config: <strong>${(p.roomTypes || ['Single', 'Double Sharing']).join(' • ')}</strong>
              </div>
            </td>
          `).join('')}
        </tr>

        <!-- True Monthly Cost -->
        <tr style="background: rgba(248, 250, 252, 0.65);">
          <td>
            <div class="compare-metric-title">🏷️ True Monthly Cost</div>
            <div class="compare-metric-desc">Estimated total: Rent + Mess + Maint + Utilities</div>
          </td>
          ${selectedProps.map(p => {
            const cost = getTrueCostBreakdown(p);
            return `
              <td>
                <div class="compare-highlight-price" style="color: var(--brand-secondary);">₹${cost.monthlyTotal.toLocaleString('en-IN')} <span style="font-size: 0.78rem; font-weight: 600; color: var(--text-secondary);">/month</span></div>
                <div style="font-size: 0.76rem; color: var(--text-secondary); margin-top: 0.4rem; display: grid; gap: 0.2rem; background: #fff; padding: 0.5rem 0.65rem; border-radius: var(--radius-sm); border: 1px solid var(--border-light);">
                  <div>• Mess Food: <strong>₹${cost.messCharge.toLocaleString('en-IN')}</strong></div>
                  <div>• Maintenance: <strong>₹${cost.maintenanceCharge.toLocaleString('en-IN')}</strong></div>
                  <div>• Electricity/Utils: <strong>₹${cost.utilities.toLocaleString('en-IN')}</strong></div>
                </div>
              </td>
            `;
          }).join('')}
        </tr>

        <!-- Security Deposit -->
        <tr>
          <td>
            <div class="compare-metric-title">🔒 Security Deposit</div>
            <div class="compare-metric-desc">Refundable upon move-out</div>
          </td>
          ${selectedProps.map(p => `
            <td>
              <strong style="color: var(--brand-neutral); font-size: 1rem;">₹${(p.securityDeposit || p.price).toLocaleString('en-IN')}</strong>
              <div style="font-size: 0.76rem; color: #166534; font-weight: 600; margin-top: 0.2rem;">
                ✓ Refundable per Owner Terms (Confirm in writing)
              </div>
            </td>
          `).join('')}
        </tr>

        <!-- Notice Period -->
        <tr>
          <td>
            <div class="compare-metric-title">📋 Notice Period</div>
            <div class="compare-metric-desc">Advance move-out notice</div>
          </td>
          ${selectedProps.map(p => `
            <td>
              <strong style="color: var(--brand-neutral);">${p.noticePeriod || '1 Month'}</strong>
              <div style="font-size: 0.76rem; color: var(--text-muted); margin-top: 0.2rem;">
                Standard campus rental term
              </div>
            </td>
          `).join('')}
        </tr>

        <!-- Distance to Campus -->
        <tr>
          <td>
            <div class="compare-metric-title">📍 Distance to Campus</div>
            <div class="compare-metric-desc">Proximity to university gate</div>
          </td>
          ${selectedProps.map(p => `
            <td>
              <strong style="color: var(--brand-neutral);">${p.distanceToCollege || p.address}</strong>
              <div style="font-size: 0.76rem; color: var(--text-secondary); margin-top: 0.25rem;">
                📍 ${p.address}
              </div>
            </td>
          `).join('')}
        </tr>

        <!-- Curfew & Timings -->
        <tr>
          <td>
            <div class="compare-metric-title">⏰ Curfew &amp; Timings</div>
            <div class="compare-metric-desc">Campus gate closing rule</div>
          </td>
          ${selectedProps.map(p => `
            <td>
              <span class="active-badge-pill" style="background: #fef3c7; color: #92400e;">
                ${getCurfew(p)}
              </span>
            </td>
          `).join('')}
        </tr>

        <!-- Food & Mess -->
        <tr>
          <td>
            <div class="compare-metric-title">🍲 Food &amp; Mess Policy</div>
            <div class="compare-metric-desc">Meals provision on site</div>
          </td>
          ${selectedProps.map(p => `
            <td>
              <div style="font-size: 0.825rem; color: var(--brand-neutral); line-height: 1.45;">
                ${getFoodPolicy(p)}
              </div>
            </td>
          `).join('')}
        </tr>

        <!-- Guest Policy -->
        <tr>
          <td>
            <div class="compare-metric-title">🚪 Guests &amp; Visitors</div>
            <div class="compare-metric-desc">Entry and staying rules</div>
          </td>
          ${selectedProps.map(p => `
            <td>
              <div style="font-size: 0.825rem; color: var(--text-secondary); line-height: 1.45;">
                ${getGuestPolicy(p)}
              </div>
            </td>
          `).join('')}
        </tr>

        <!-- Key Amenities -->
        <tr>
          <td>
            <div class="compare-metric-title">✨ Key Amenities</div>
            <div class="compare-metric-desc">Facilities verified on-site</div>
          </td>
          ${selectedProps.map(p => `
            <td>
              <div style="display: flex; flex-wrap: wrap; gap: 0.35rem;">
                ${(p.amenities || []).slice(0, 6).map(a => `<span class="amenity-chip" style="font-size: 0.72rem;">${a}</span>`).join('')}
              </div>
            </td>
          `).join('')}
        </tr>

        <!-- Direct Actions -->
        <tr>
          <td>
            <div class="compare-metric-title">Direct Connect</div>
            <div class="compare-metric-desc">0% Brokerage booking</div>
          </td>
          ${selectedProps.map(p => `
            <td>
              <div style="display: flex; flex-direction: column; gap: 0.5rem;">
                <a href="property-details.html?id=${p.id}" class="btn btn-primary btn-sm btn-block">
                  View Full Details →
                </a>
                <a href="tel:${p.owner?.phone || '+919810012345'}" class="btn btn-outline btn-sm btn-block">
                  📞 Call Owner
                </a>
              </div>
            </td>
          `).join('')}
        </tr>
      </tbody>
    </table>
  `;

  wrapper.innerHTML = tableHTML;

  // Bind live AI Weighted Match sliders
  ['budget', 'distance', 'safety'].forEach(key => {
    const slider = document.getElementById(`ai-w-${key}`);
    const label = document.getElementById(`ai-w-${key}-val`);
    if (!slider) return;
    slider.addEventListener('input', () => {
      compareWeights[key] = Number(slider.value);
      if (label) label.textContent = `${slider.value}%`;
      if (!window.RentDirectAI?.computeWeightedMatches) return;
      const updated = window.RentDirectAI.computeWeightedMatches(selectedProps, compareWeights);
      updated.forEach(m => {
        const badge = wrapper.querySelector(`[data-ai-match-id="${m.property.id}"]`);
        const best = wrapper.querySelector(`[data-ai-best-id="${m.property.id}"]`);
        if (badge) badge.textContent = `✨ ${m.matchPercent}% AI Match`;
        if (best) best.style.display = m.isBestPick ? 'inline-flex' : 'none';
      });
    });
  });
}

function initCompareSystem() {
  ensureCompareDOM();
  updateCompareUI();

  window.addEventListener('rentdirect:compare-changed', () => {
    updateCompareUI();
  });
}

// -----------------------------------------------------------------------------
// 8. SAVED / SHORTLISTED PGs (localStorage + Floating Bottom-Left Drawer)
// -----------------------------------------------------------------------------
const SHORTLIST_STORAGE_KEY = 'rentdirect_shortlisted_ids';

function getShortlistIds() {
  try {
    return JSON.parse(localStorage.getItem(SHORTLIST_STORAGE_KEY) || '[]').map(String);
  } catch {
    return [];
  }
}

function isShortlisted(id) {
  return getShortlistIds().includes(String(id));
}

function toggleShortlist(id, event) {
  if (event) {
    event.preventDefault();
    event.stopPropagation();
  }
  const key = String(id);
  let ids = getShortlistIds();
  const added = !ids.includes(key);
  ids = added ? [...ids, key] : ids.filter(x => x !== key);
  localStorage.setItem(SHORTLIST_STORAGE_KEY, JSON.stringify(ids));

  updateShortlistUI();
  showToast(added ? 'Added to Shortlist' : 'Removed from Shortlist', added ? 'success' : 'info');
}

function compareShortlisted() {
  const ids = getShortlistIds().slice(0, 3);
  if (ids.length === 0) {
    showToast('Save at least 1 PG to compare.', 'info');
    return;
  }
  sessionStorage.setItem('rentdirect_compare_ids', JSON.stringify(ids));
  window.dispatchEvent(new CustomEvent('rentdirect:compare-changed'));
  const drawer = document.getElementById('rd-shortlist-drawer');
  if (drawer) {
    drawer.classList.remove('open');
    drawer.setAttribute('aria-hidden', 'true');
  }
  openCompareModal();
}

function getPropertyAbsoluteUrl(propertyId) {
  const base = window.location?.href
    ? window.location.href.split('?')[0].replace(/[^/]*$/, '')
    : 'https://tanishv-14.github.io/RentDirect/';
  return `${base}property-details.html?id=${encodeURIComponent(propertyId)}`;
}

function buildParentShareSummary(property) {
  if (!property) return '';
  const cost = getTrueCostBreakdown(property);
  const review = getPropertyReviewBadge(property);
  const directUrl = getPropertyAbsoluteUrl(property.id);
  return [
    `🏠 *${property.title}*`,
    `📍 Area: ${property.address || 'Partner Campus Zone'}`,
    `🎓 Nearest Campus: ${property.collegeName || 'Partner Campus'} (${property.distanceToCollege || 'Near campus'})`,
    `💵 Base Rent: ₹${cost.baseRent.toLocaleString('en-IN')}/mo`,
    `🏷️ Est. True Monthly Cost: ₹${cost.monthlyTotal.toLocaleString('en-IN')}/mo (Mess ₹${cost.messCharge.toLocaleString('en-IN')}, Maint ₹${cost.maintenanceCharge.toLocaleString('en-IN')}, Est. Electricity/Utils ₹${cost.utilities.toLocaleString('en-IN')})`,
    `🔒 Security Deposit: ₹${cost.deposit.toLocaleString('en-IN')}`,
    `⏰ Curfew / Rules: ${property.rules || 'Standard campus rules'}`,
    `🛡️ Review Status: ${review.label}`,
    `🔗 Direct Link: ${directUrl}`
  ].join('\n');
}

function getWhatsAppParentUrl(property) {
  return `https://wa.me/?text=${encodeURIComponent(buildParentShareSummary(property))}`;
}

function copyTextToClipboard(text, successMsg) {
  if (!text) return;
  if (navigator.clipboard?.writeText) {
    navigator.clipboard.writeText(text).then(
      () => showToast(successMsg, 'success'),
      () => fallbackCopy(text, successMsg)
    );
  } else {
    fallbackCopy(text, successMsg);
  }
}

function fallbackCopy(text, successMsg) {
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.style.position = 'fixed';
  ta.style.opacity = '0';
  document.body.appendChild(ta);
  ta.select();
  try {
    document.execCommand('copy');
    showToast(successMsg, 'success');
  } catch {
    showToast('Could not copy automatically. Please copy manually.', 'danger');
  }
  ta.remove();
}

function getShortlistedProperties() {
  const ids = getShortlistIds();
  const catalog = (Array.isArray(window.currentProperties) && window.currentProperties.length)
    ? window.currentProperties
    : (window.RENTDIRECT_MOCK?.properties || []);
  const propMap = new Map(catalog.map(p => [String(p.id), p]));
  return ids.map(id => propMap.get(id)).filter(Boolean);
}

function buildShortlistParentSummary() {
  const savedProps = getShortlistedProperties();
  if (savedProps.length === 0) return '';
  const blocks = savedProps.map((p, idx) => `--- Option ${idx + 1} ---\n${buildParentShareSummary(p)}`);
  return `👨‍👩‍👧 *RentDirect Shortlisted PGs for Review*\n\n${blocks.join('\n\n')}`;
}

function ensureShortlistDOM() {
  if (document.getElementById('rd-shortlist-root')) return;
  const root = document.createElement('div');
  root.id = 'rd-shortlist-root';
  root.innerHTML = `
    <button type="button" id="rd-shortlist-fab" class="rd-shortlist-fab" aria-label="Open saved shortlist" aria-expanded="false">
      <span>♥</span>
      <span id="rd-shortlist-count">Shortlist (0)</span>
    </button>
    <aside id="rd-shortlist-drawer" class="rd-shortlist-drawer" aria-hidden="true" aria-label="Saved PGs Shortlist">
      <div class="rd-shortlist-head">
        <div style="flex:1; min-width:0;">
          <strong style="font-size:0.95rem; color:var(--brand-neutral); display:block; line-height:1.25;">♥ Saved Shortlist</strong>
          <div style="font-size:0.74rem; color:var(--text-secondary); line-height:1.25; margin-top:2px;">Persisted in browser storage</div>
        </div>
        <div style="display:flex; gap:8px; align-items:center; flex-shrink:0;">
          <button type="button" id="rd-open-visits-from-shortlist" class="btn btn-outline btn-sm" style="font-size:0.75rem; padding:0.25rem 0.6rem; white-space:nowrap;">📅 My Visits (<span data-visits-count>0</span>)</button>
          <button type="button" id="rd-shortlist-close" class="btn btn-ghost btn-sm" aria-label="Close shortlist drawer" style="flex-shrink:0;">✕</button>
        </div>
      </div>
      <div id="rd-shortlist-items" class="rd-shortlist-items"></div>
      <div class="rd-shortlist-foot">
        <div class="rd-shortlist-share-row">
          <a id="rd-shortlist-wa-btn" href="https://wa.me/" target="_blank" rel="noopener" class="btn btn-secondary btn-sm rd-shortlist-wa-btn">👨‍👩‍👧 Share on WhatsApp</a>
          <button type="button" id="rd-shortlist-copy-btn" class="btn btn-outline btn-sm rd-shortlist-copy-btn" aria-label="Copy shortlist summary" title="Copy Summary">📋 Copy</button>
        </div>
        <button type="button" id="rd-shortlist-compare-btn" class="btn btn-primary btn-block btn-sm" style="width:100%; box-sizing:border-box;">⚖️ Compare Selected</button>
      </div>
    </aside>
  `;
  document.body.appendChild(root);

  const fab = document.getElementById('rd-shortlist-fab');
  const drawer = document.getElementById('rd-shortlist-drawer');
  const closeBtn = document.getElementById('rd-shortlist-close');
  const compareBtn = document.getElementById('rd-shortlist-compare-btn');
  const waBtn = document.getElementById('rd-shortlist-wa-btn');
  const copyBtn = document.getElementById('rd-shortlist-copy-btn');

  const toggle = open => {
    drawer.classList.toggle('open', open);
    drawer.setAttribute('aria-hidden', String(!open));
    fab.setAttribute('aria-expanded', String(open));
  };

  fab.addEventListener('click', () => toggle(!drawer.classList.contains('open')));
  closeBtn.addEventListener('click', () => toggle(false));
  document.getElementById('rd-open-visits-from-shortlist')?.addEventListener('click', () => {
    toggle(false);
    openMyVisitsDrawer();
  });
  compareBtn.addEventListener('click', compareShortlisted);
  waBtn.addEventListener('click', e => {
    const summary = buildShortlistParentSummary();
    if (!summary) {
      e.preventDefault();
      showToast('Save at least 1 PG to share with parents.', 'info');
      return;
    }
    waBtn.href = `https://wa.me/?text=${encodeURIComponent(summary)}`;
  });
  copyBtn.addEventListener('click', () => {
    const summary = buildShortlistParentSummary();
    if (!summary) {
      showToast('Save at least 1 PG to copy summary.', 'info');
      return;
    }
    copyTextToClipboard(summary, 'Shortlist summary copied! Paste in SMS, email, or family group.');
  });
}

function updateShortlistUI() {
  ensureShortlistDOM();
  const ids = getShortlistIds();
  const countEl = document.getElementById('rd-shortlist-count');
  if (countEl) countEl.textContent = `Shortlist (${ids.length})`;

  document.querySelectorAll('[data-shortlist-btn]').forEach(btn => {
    const pid = btn.getAttribute('data-shortlist-btn');
    const saved = ids.includes(String(pid));
    btn.classList.toggle('active', saved);
    btn.setAttribute('aria-pressed', String(saved));
    if (btn.classList.contains('detail-shortlist-btn')) {
      btn.textContent = saved ? '♥ Saved' : '♡ Save PG';
    } else {
      btn.textContent = saved ? '♥' : '♡';
    }
  });

  document.querySelectorAll('[data-shortlist-id]').forEach(btn => {
    const pid = btn.getAttribute('data-shortlist-id');
    const saved = ids.includes(String(pid));
    btn.classList.toggle('active', saved);
    btn.textContent = saved ? '✓ Shortlisted for Visit' : '⭐ Shortlist for Final Visit';
  });

  const listEl = document.getElementById('rd-shortlist-items');
  if (!listEl) return;

  const catalog = (Array.isArray(window.currentProperties) && window.currentProperties.length)
    ? window.currentProperties
    : (window.RENTDIRECT_MOCK?.properties || []);
  const propMap = new Map(catalog.map(p => [String(p.id), p]));
  const savedProps = ids.map(id => propMap.get(id)).filter(Boolean);

  if (savedProps.length === 0) {
    listEl.innerHTML = `<div style="text-align:center; padding:1.5rem 0.75rem; font-size:0.84rem; color:var(--text-secondary);">No PGs saved yet. Tap the ♡ icon on any PG card to shortlist it.</div>`;
    return;
  }

  listEl.innerHTML = savedProps.map(p => {
    const cost = getTrueCostBreakdown(p);
    return `
      <div class="rd-shortlist-item">
        <div style="min-width:0; flex:1;">
          <a href="property-details.html?id=${encodeURIComponent(p.id)}" style="font-weight:700; font-size:0.86rem; color:var(--brand-neutral); display:block; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${p.title}</a>
          <div style="font-size:0.75rem; color:#0d9488; font-weight:700;">₹${cost.monthlyTotal.toLocaleString('en-IN')}/mo True Cost</div>
          <div style="font-size:0.72rem; color:var(--text-secondary);">${p.distanceToCollege || p.address}</div>
        </div>
        <button type="button" class="btn btn-ghost btn-sm" onclick="RentDirectUI.toggleShortlist('${p.id}', event)" aria-label="Remove ${p.title} from shortlist" style="color:#dc2626; padding:0.25rem 0.5rem;">Remove</button>
      </div>
    `;
  }).join('');
}

document.addEventListener('DOMContentLoaded', () => {
  ensureShortlistDOM();
  updateShortlistUI();
  ensureVisitModalAndDrawer();
  updateVisitsUI();
});

// -----------------------------------------------------------------------------
// 9. SCHEDULE A VISIT MODAL & MY VISITS DRAWER (localStorage)
// -----------------------------------------------------------------------------
const VISITS_STORAGE_KEY = 'rentdirect_scheduled_visits_v1';

function getScheduledVisits() {
  try {
    return JSON.parse(localStorage.getItem(VISITS_STORAGE_KEY) || '[]');
  } catch {
    return [];
  }
}

function saveScheduledVisits(visits) {
  localStorage.setItem(VISITS_STORAGE_KEY, JSON.stringify(visits));
}

function cancelScheduledVisit(bookingId) {
  const updated = getScheduledVisits().filter(v => v.bookingId !== bookingId);
  saveScheduledVisits(updated);
  updateVisitsUI();
  showToast(`Visit ${bookingId} canceled.`, 'info');
}

function ensureVisitModalAndDrawer() {
  if (!document.getElementById('rd-visit-modal')) {
    const modal = document.createElement('div');
    modal.id = 'rd-visit-modal';
    modal.className = 'admin-modal-overlay';
    modal.setAttribute('aria-hidden', 'true');
    modal.innerHTML = `
      <div class="admin-modal-card" style="max-width: 520px; width: 95%;" role="dialog" aria-modal="true" aria-labelledby="rd-visit-modal-title">
        <div class="admin-modal-head">
          <div>
            <h3 id="rd-visit-modal-title" style="margin:0; font-size:1.15rem; font-weight:800;">📅 Schedule a Visit</h3>
            <p id="rd-visit-modal-sub" style="margin:0.2rem 0 0; font-size:0.82rem; color:var(--text-secondary);"></p>
          </div>
          <button type="button" id="rd-visit-modal-close" class="btn btn-ghost btn-sm" aria-label="Close visit modal">✕</button>
        </div>

        <div id="rd-visit-modal-body" style="padding: 1.25rem;">
          <form id="rd-visit-booking-form">
            <input type="hidden" id="rd-visit-prop-id" />
            <div class="form-field" style="margin-bottom: 0.85rem;">
              <label style="font-size: 0.82rem; font-weight: 700;">Visit Type *</label>
              <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 0.55rem; margin-top: 0.3rem;">
                <label class="checkbox-label" style="font-size:0.8rem;"><input type="radio" name="rd-visit-type" value="In-Person Visit" checked> 🚶 In-Person Visit</label>
                <label class="checkbox-label" style="font-size:0.8rem;"><input type="radio" name="rd-visit-type" value="Live WhatsApp Video Walkthrough"> 📹 Live WhatsApp Video</label>
              </div>
            </div>

            <div class="form-grid-2" style="margin-bottom: 0.85rem;">
              <div>
                <label for="rd-visit-date" style="font-size: 0.82rem;">Preferred Date *</label>
                <input type="date" id="rd-visit-date" class="form-control" required />
              </div>
              <div>
                <label for="rd-visit-slot" style="font-size: 0.82rem;">Time Slot *</label>
                <select id="rd-visit-slot" class="form-control" required>
                  <option value="10 AM – 12 PM">10 AM – 12 PM</option>
                  <option value="12 PM – 3 PM">12 PM – 3 PM</option>
                  <option value="3 PM – 6 PM">3 PM – 6 PM</option>
                </select>
              </div>
            </div>

            <div class="form-grid-2" style="margin-bottom: 0.85rem;">
              <div>
                <label for="rd-visit-name" style="font-size: 0.82rem;">Student Name *</label>
                <input type="text" id="rd-visit-name" class="form-control" placeholder="e.g. Aarav Sharma" required />
              </div>
              <div>
                <label for="rd-visit-phone" style="font-size: 0.82rem;">Phone Number *</label>
                <input type="tel" id="rd-visit-phone" class="form-control" placeholder="e.g. 9812345678" required />
              </div>
            </div>

            <div class="form-field" style="margin-bottom: 0.75rem;">
              <label style="font-size: 0.8rem;">Age Verification (DPDP Act 2023) *</label>
              <div style="display:flex; gap:0.85rem; flex-wrap:wrap; font-size:0.8rem; margin-top:0.2rem;">
                <label style="display:inline-flex; align-items:center; gap:0.3rem; cursor:pointer;"><input type="radio" name="rd-visit-age" value="18plus" checked> 18 years or older</label>
                <label style="display:inline-flex; align-items:center; gap:0.3rem; cursor:pointer;"><input type="radio" name="rd-visit-age" value="under18"> Under 18 (Minor)</label>
              </div>
            </div>

            <div id="rd-visit-minor-box" class="rd-minor-box" style="display:none; margin-bottom:0.85rem;">
              <div class="rd-safety-notice" style="padding:0.5rem 0.65rem; font-size:0.78rem;">
                👨‍👩‍👧 <strong>Reminder:</strong> Under-18 students should bring a parent/guardian for physical visits or share the visit details with them first.
              </div>
              <input type="text" id="rd-visit-parent-name" class="form-control" placeholder="Parent / Guardian Full Name *" />
              <input type="text" id="rd-visit-parent-contact" class="form-control" placeholder="Parent Phone or Email *" />
              <label class="rd-consent-label" style="font-size:0.76rem;">
                <input type="checkbox" id="rd-visit-parent-consent" />
                <span>I confirm my parent/legal guardian has reviewed and approved this visit request (DPDP Act 2023).</span>
              </label>
            </div>

            <div class="rd-consent-box" style="margin-bottom: 0.9rem; padding: 0.65rem 0.8rem;">
              <label class="rd-consent-label" style="font-size:0.76rem;">
                <input type="checkbox" id="rd-visit-policy-consent" required />
                <span>I agree to the <a href="privacy-policy.html" target="_blank">Privacy Policy</a> and <a href="terms.html" target="_blank">Terms &amp; Conditions</a>.</span>
              </label>
              <p class="rd-data-note">Data notice: Demo visit bookings stay in your browser (<code>localStorage</code>).</p>
            </div>

            <button type="submit" id="rd-visit-submit-btn" class="btn btn-primary btn-block">Confirm Visit Request</button>
          </form>

          <div id="rd-visit-confirmation" style="display: none;"></div>
        </div>
      </div>
    `;
    document.body.appendChild(modal);

    const closeModal = () => {
      modal.classList.remove('open');
      modal.setAttribute('aria-hidden', 'true');
    };
    document.getElementById('rd-visit-modal-close').addEventListener('click', closeModal);
    modal.addEventListener('click', e => { if (e.target === modal) closeModal(); });

    function updateVisitMinor() {
      const isMinor = document.querySelector('input[name="rd-visit-age"]:checked')?.value === 'under18';
      const box = document.getElementById('rd-visit-minor-box');
      const btn = document.getElementById('rd-visit-submit-btn');
      if (box) box.style.display = isMinor ? 'grid' : 'none';
      if (isMinor) {
        const pName = document.getElementById('rd-visit-parent-name')?.value.trim();
        const pContact = document.getElementById('rd-visit-parent-contact')?.value.trim();
        const pConsent = document.getElementById('rd-visit-parent-consent')?.checked;
        if (btn) btn.disabled = !(pName && pContact && pConsent);
      } else if (btn) {
        btn.disabled = false;
      }
    }
    document.querySelectorAll('input[name="rd-visit-age"]').forEach(r => r.addEventListener('change', updateVisitMinor));
    ['rd-visit-parent-name', 'rd-visit-parent-contact', 'rd-visit-parent-consent'].forEach(id => {
      document.getElementById(id)?.addEventListener('input', updateVisitMinor);
      document.getElementById(id)?.addEventListener('change', updateVisitMinor);
    });

    document.getElementById('rd-visit-booking-form').addEventListener('submit', e => {
      e.preventDefault();
      const propId = document.getElementById('rd-visit-prop-id').value;
      const catalog = (Array.isArray(window.currentProperties) && window.currentProperties.length)
        ? window.currentProperties
        : (window.RENTDIRECT_MOCK?.properties || []);
      const prop = catalog.find(p => String(p.id) === String(propId)) || { id: propId, title: 'PG Accommodation', address: '' };

      const isUnder18 = document.querySelector('input[name="rd-visit-age"]:checked')?.value === 'under18';
      if (isUnder18) {
        const pName = document.getElementById('rd-visit-parent-name').value.trim();
        const pContact = document.getElementById('rd-visit-parent-contact').value.trim();
        const pConsent = document.getElementById('rd-visit-parent-consent').checked;
        if (!pName || !pContact || !pConsent) {
          showToast('Parent/guardian details and consent are required for under-18 students.', 'danger');
          return;
        }
      }

      const booking = {
        bookingId: 'RDV-' + Math.floor(1000 + Math.random() * 9000),
        propertyId: prop.id,
        propertyTitle: prop.title,
        address: prop.address || '',
        visitType: document.querySelector('input[name="rd-visit-type"]:checked')?.value || 'In-Person Visit',
        date: document.getElementById('rd-visit-date').value,
        timeSlot: document.getElementById('rd-visit-slot').value,
        studentName: document.getElementById('rd-visit-name').value.trim(),
        phone: document.getElementById('rd-visit-phone').value.trim(),
        isUnder18,
        status: 'Visit Requested (Demo)',
        createdAt: new Date().toISOString()
      };

      const visits = getScheduledVisits();
      visits.unshift(booking);
      saveScheduledVisits(visits);
      updateVisitsUI();

      document.getElementById('rd-visit-booking-form').style.display = 'none';
      const conf = document.getElementById('rd-visit-confirmation');
      conf.style.display = 'block';
      conf.innerHTML = `
        <div style="background:#ecfdf5; border:1px solid #a7f3d0; border-radius:14px; padding:1.15rem; text-align:center;">
          <div style="font-size:2rem; margin-bottom:0.35rem;">✅</div>
          <span class="verified-resident-pill" style="margin-bottom:0.4rem;">Visit Requested (Demo)</span>
          <h4 style="margin:0.35rem 0; font-size:1.1rem; color:#065f46;">Booking ID: ${booking.bookingId}</h4>
          <p style="font-size:0.84rem; color:#047857; margin:0.25rem 0 0.75rem;">
            <strong>${booking.propertyTitle}</strong><br/>
            ${booking.visitType} • ${booking.date} (${booking.timeSlot})
          </p>
          ${isUnder18 ? '<p style="font-size:0.78rem; color:#92400e; background:#fffbeb; padding:0.45rem; border-radius:8px; margin-bottom:0.75rem;">👨‍👩‍👧 Reminder: Share this Booking ID with your parent/guardian before the visit.</p>' : ''}
          <div style="display:flex; gap:0.5rem; justify-content:center; flex-wrap:wrap;">
            <button type="button" class="btn btn-primary btn-sm" id="rd-conf-open-visits">📅 View My Visits</button>
            <button type="button" class="btn btn-outline btn-sm" id="rd-conf-close">Done</button>
          </div>
        </div>
      `;
      document.getElementById('rd-conf-open-visits').addEventListener('click', () => {
        closeModal();
        openMyVisitsDrawer();
      });
      document.getElementById('rd-conf-close').addEventListener('click', closeModal);
      showToast('Visit Requested (Demo) saved!', 'success');
    });
  }

  if (!document.getElementById('rd-visits-drawer')) {
    const drawer = document.createElement('aside');
    drawer.id = 'rd-visits-drawer';
    drawer.className = 'rd-shortlist-drawer';
    drawer.setAttribute('aria-hidden', 'true');
    drawer.setAttribute('aria-label', 'My Scheduled Visits');
    drawer.innerHTML = `
      <div class="rd-shortlist-head">
        <div>
          <strong style="font-size:0.95rem; color:var(--brand-neutral);">📅 My Visits (<span data-visits-count>0</span>)</strong>
          <div style="font-size:0.74rem; color:var(--text-secondary);">Demo visits saved in localStorage</div>
        </div>
        <button type="button" id="rd-visits-close" class="btn btn-ghost btn-sm" aria-label="Close my visits drawer">✕</button>
      </div>
      <div id="rd-visits-list" class="rd-shortlist-items"></div>
    `;
    document.body.appendChild(drawer);
    document.getElementById('rd-visits-close').addEventListener('click', () => {
      drawer.classList.remove('open');
      drawer.setAttribute('aria-hidden', 'true');
    });
  }
}

function openScheduleVisitModal(propertyId, event) {
  if (event) {
    event.preventDefault();
    event.stopPropagation();
  }
  ensureVisitModalAndDrawer();
  const catalog = (Array.isArray(window.currentProperties) && window.currentProperties.length)
    ? window.currentProperties
    : (window.RENTDIRECT_MOCK?.properties || []);
  const prop = catalog.find(p => String(p.id) === String(propertyId));

  document.getElementById('rd-visit-prop-id').value = propertyId;
  document.getElementById('rd-visit-modal-sub').textContent = prop ? `${prop.title} • ${prop.address}` : 'Schedule your PG visit';
  const form = document.getElementById('rd-visit-booking-form');
  const conf = document.getElementById('rd-visit-confirmation');
  form.style.display = 'block';
  conf.style.display = 'none';

  const tomorrow = new Date(Date.now() + 86400000).toISOString().slice(0, 10);
  const dateInput = document.getElementById('rd-visit-date');
  if (dateInput && !dateInput.value) dateInput.value = tomorrow;

  const user = window.RentDirectAPI?.getCurrentUser?.();
  if (user) {
    const n = document.getElementById('rd-visit-name');
    const p = document.getElementById('rd-visit-phone');
    if (n && !n.value) n.value = user.name || '';
    if (p && !p.value) p.value = user.phone || '';
  }

  const modal = document.getElementById('rd-visit-modal');
  modal.classList.add('open');
  modal.setAttribute('aria-hidden', 'false');
}

function openMyVisitsDrawer() {
  ensureVisitModalAndDrawer();
  updateVisitsUI();
  const drawer = document.getElementById('rd-visits-drawer');
  drawer.classList.add('open');
  drawer.setAttribute('aria-hidden', 'false');
}

function updateVisitsUI() {
  const visits = getScheduledVisits();
  document.querySelectorAll('[data-visits-count]').forEach(el => {
    el.textContent = String(visits.length);
  });

  const listEl = document.getElementById('rd-visits-list');
  if (!listEl) return;

  if (visits.length === 0) {
    listEl.innerHTML = `<div style="text-align:center; padding:1.5rem 0.75rem; font-size:0.84rem; color:var(--text-secondary);">No scheduled visits yet. Click "📅 Schedule a Visit" on any PG.</div>`;
    return;
  }

  listEl.innerHTML = visits.map(v => `
    <div class="rd-shortlist-item" style="flex-direction:column; align-items:stretch; gap:0.35rem;">
      <div style="display:flex; justify-content:space-between; align-items:center; gap:0.4rem;">
        <strong style="font-size:0.84rem; color:var(--brand-neutral);">${v.propertyTitle}</strong>
        <span class="stay-status-pill" style="background:#d1fae5; color:#047857;">${v.bookingId}</span>
      </div>
      <div style="font-size:0.76rem; color:var(--text-secondary);">
        ${v.visitType} • ${v.date} (${v.timeSlot})
      </div>
      <div style="display:flex; justify-content:space-between; align-items:center; margin-top:0.2rem;">
        <span style="font-size:0.72rem; font-weight:700; color:#0d9488;">✓ ${v.status}</span>
        <button type="button" class="btn btn-ghost btn-sm" onclick="RentDirectUI.cancelScheduledVisit('${v.bookingId}')" style="color:#dc2626; padding:0.2rem 0.45rem; font-size:0.74rem;">Cancel Visit</button>
      </div>
    </div>
  `).join('');
}

window.RentDirectUI = {
  createPropertyCardHTML,
  computePropertyFlags,
  getPropertyReviewBadge,
  getTrueCostBreakdown,
  isPropertyReviewed,
  showToast,
  toggleAdminModal,
  toggleLoginModal,
  switchAuthTab,
  fillDemoCredentials,
  handleLoginSubmit,
  handleLogout,
  toggleUserDropdown,
  openOwnerInquiries,
  toggleOwnerInquiries,
  renderOwnerInquiries,
  handleSendDateRange,
  handleConfirmApproval,
  openDbInspector,
  toggleDbModal,
  switchDbTab,
  refreshDbInspector,
  resetInspectorData,
  // Accommodation Comparison System
  toggleCompare,
  removeCompare,
  clearCompare,
  openCompareModal,
  closeCompareModal,
  getCompareIds,
  // Saved / Shortlisted PGs
  getShortlistIds,
  isShortlisted,
  toggleShortlist,
  compareShortlisted,
  updateShortlistUI,
  buildParentShareSummary,
  getWhatsAppParentUrl,
  copyTextToClipboard,
  // Schedule Visit & My Visits
  openScheduleVisitModal,
  openMyVisitsDrawer,
  cancelScheduledVisit,
  getScheduledVisits,
  updateVisitsUI,
  handleImageError
};
