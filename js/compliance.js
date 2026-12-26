/**
 * RentDirect Compliance & Accessibility Helper (js/compliance.js)
 *  - First-visit Cookie & Local Storage Consent Banner (Accept All / Essential Only)
 *  - Global Escape key support to close open modals, drawers, and lightboxes
 *  - Footer legal links & illustrative demo media disclaimer injection
 */
(() => {
  const CONSENT_KEY = 'rentdirect_cookie_consent';

  function injectCookieBanner() {
    if (localStorage.getItem(CONSENT_KEY) || document.getElementById('rd-cookie-banner')) return;

    const banner = document.createElement('div');
    banner.id = 'rd-cookie-banner';
    banner.className = 'rd-cookie-banner';
    banner.setAttribute('role', 'dialog');
    banner.setAttribute('aria-live', 'polite');
    banner.setAttribute('aria-label', 'Cookie and local storage consent');
    banner.innerHTML = `
      <div class="rd-cookie-text">
        <strong>🍪 Cookie &amp; Local Storage Notice</strong>
        <p>
          RentDirect uses essential browser storage (<code>localStorage</code>) for saved comparisons, reviews, and preferences.
          See our <a href="cookie-policy.html">Cookie Policy</a> and <a href="privacy-policy.html">Privacy Policy</a> (DPDP Act 2023).
        </p>
      </div>
      <div class="rd-cookie-actions">
        <button type="button" id="rd-cookie-essential" class="btn btn-outline btn-sm">Essential Only</button>
        <button type="button" id="rd-cookie-accept" class="btn btn-primary btn-sm">Accept All</button>
      </div>
    `;
    document.body.appendChild(banner);

    const dismiss = choice => {
      localStorage.setItem(CONSENT_KEY, JSON.stringify({ choice, updatedAt: new Date().toISOString() }));
      banner.remove();
    };

    document.getElementById('rd-cookie-accept')?.addEventListener('click', () => dismiss('all'));
    document.getElementById('rd-cookie-essential')?.addEventListener('click', () => dismiss('essential'));
  }

  function setupEscapeKeySupport() {
    document.addEventListener('keydown', e => {
      if (e.key !== 'Escape') return;

      const aiDrawer = document.getElementById('rd-ai-drawer');
      if (aiDrawer?.classList.contains('open')) {
        aiDrawer.classList.remove('open');
        aiDrawer.setAttribute('aria-hidden', 'true');
        document.getElementById('rd-ai-fab')?.focus();
      }

      const shortlistDrawer = document.getElementById('rd-shortlist-drawer');
      if (shortlistDrawer?.classList.contains('open')) {
        shortlistDrawer.classList.remove('open');
        shortlistDrawer.setAttribute('aria-hidden', 'true');
        document.getElementById('rd-shortlist-fab')?.focus();
      }

      const visitsDrawer = document.getElementById('rd-visits-drawer');
      if (visitsDrawer?.classList.contains('open')) {
        visitsDrawer.classList.remove('open');
        visitsDrawer.setAttribute('aria-hidden', 'true');
      }

      document.querySelectorAll('.admin-modal-overlay.open, .auth-modal-overlay.open, .rd-lightbox-overlay.open').forEach(modal => {
        modal.classList.remove('open');
        modal.setAttribute('aria-hidden', 'true');
        if (modal.id === 'rd-quick-tour-modal') {
          window._rdQuickTourHandle?.destroy?.();
          window._rdQuickTourHandle = null;
        }
        if (modal.id === 'rd-media-lightbox') {
          const body = document.getElementById('rd-lightbox-body');
          if (body) body.innerHTML = '';
        }
      });
    });
  }

  function ensureFooterCompliance() {
    const footer = document.querySelector('footer.site-footer .container');
    if (!footer || footer.querySelector('.rd-legal-footer-bar')) return;

    const bar = document.createElement('div');
    bar.className = 'rd-legal-footer-bar';
    bar.innerHTML = `
      <nav class="rd-legal-links" aria-label="Legal and policy pages">
        <a href="privacy-policy.html">Privacy Policy</a>
        <a href="terms.html">Terms &amp; Conditions</a>
        <a href="cookie-policy.html">Cookie Policy</a>
        <a href="refund-policy.html">Refund &amp; Brokerage Policy</a>
      </nav>
      <p class="rd-legal-disclaimer">
        Disclaimer: Property photos are illustrative Unsplash demo images unless supplied by the owner. Demo listings, verification statuses, cost estimates, and sample reviews are for demonstration — confirm all rent, utility, and refund terms directly with the PG owner.
      </p>
    `;
    footer.appendChild(bar);
  }

  document.addEventListener('DOMContentLoaded', () => {
    injectCookieBanner();
    setupEscapeKeySupport();
    ensureFooterCompliance();

    if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    }
  });
})();
