/**
 * RentDirect Student Reviews & Real Photo/Video Proof (js/reviews.js)
 * Provides pre-loaded verified resident reviews, photo/video upload previews,
 * localStorage persistence, full-screen media lightbox, and rating sync.
 */
(() => {
  const STORAGE_KEY = 'rentdirect_reviews_v1';
  const SAMPLE_VIDEO_URL = 'https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4';

  function escapeHtml(value) {
    return String(value ?? '').replace(/[&<>"']/g, ch => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;'
    })[ch]);
  }

  function loadStoredReviewsMap() {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}') || {};
    } catch {
      return {};
    }
  }

  function saveStoredReviewsMap(map) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(map));
    } catch (err) {
      console.warn('Could not persist all review media to localStorage (quota limit)', err);
    }
  }

  function getPreloadedReviews(property) {
    const id = String(property?.id || '');
    const isGreaterNoida = id.startsWith('rd-kcc-') || String(property?.address || '').toLowerCase().includes('greater noida');
    const isFlagged = property?.reviewStatus === 'unverified';
    const imgs = property?.images || [];
    const img1 = imgs[0] || 'https://images.unsplash.com/photo-1555854877-bab0e564b8d5?auto=format&fit=crop&w=800&q=80';
    const img2 = imgs[1] || 'https://images.unsplash.com/photo-1522771739844-6a9f6d5f14af?auto=format&fit=crop&w=800&q=80';
    const img3 = imgs[2] || 'https://images.unsplash.com/photo-1598928506311-c55ded91a20c?auto=format&fit=crop&w=800&q=80';

    const collegeTag1 = isGreaterNoida ? 'KCC ITM • B.Tech CSE 2nd Yr' : 'JC Bose YMCA • B.Tech 2nd Yr';
    const collegeTag2 = isGreaterNoida ? 'Sharda Univ. • B.Tech 1st Yr' : 'Manav Rachna • B.Tech 1st Yr';
    const collegeTag3 = isGreaterNoida ? 'GL Bajaj • BBA 3rd Yr' : 'DAVIM • BCA 3rd Yr';

    if (isFlagged) {
      return [
        {
          id: `pre-${id}-1`,
          studentName: 'Rohan Verma',
          collegeYear: collegeTag1,
          stayStatus: 'Current Resident',
          rating: 3,
          text: 'Room is decent for the base price, but electricity sub-meter & mess extras pushed my actual monthly spend much higher than the upfront ad.',
          categories: { food: 3.4, wifi: 3.5, transparency: 2.4, cleanliness: 3.6 },
          verifiedResident: true,
          createdAt: '2026-11-12',
          media: [
            { type: 'image', src: img1, caption: 'Room interior & bed setup' },
            { type: 'video', src: SAMPLE_VIDEO_URL, poster: img2, caption: 'Short room walkthrough (0:18)' }
          ]
        },
        {
          id: `pre-${id}-2`,
          studentName: 'Ananya Sharma',
          collegeYear: collegeTag2,
          stayStatus: 'Past Resident',
          rating: 4,
          text: 'Commute to campus is manageable by auto. Always confirm the exact mess & electricity rate in writing before paying token money.',
          categories: { food: 3.8, wifi: 3.9, transparency: 3.0, cleanliness: 4.0 },
          verifiedResident: true,
          createdAt: '2026-11-05',
          media: [
            { type: 'image', src: img2, caption: 'Desk & natural lighting check' }
          ]
        },
        {
          id: `pre-${id}-3`,
          studentName: 'Kabir Malhotra',
          collegeYear: collegeTag3,
          stayStatus: 'Current Resident',
          rating: 4,
          text: 'Good peer crowd from nearby colleges. Glad RentDirect flagged the hidden mess/meter costs so we knew what to ask upfront.',
          categories: { food: 3.6, wifi: 4.0, transparency: 3.2, cleanliness: 3.8 },
          verifiedResident: true,
          createdAt: '2026-10-28',
          media: [
            { type: 'image', src: img3, caption: 'Corridor & common area' }
          ]
        }
      ];
    }

    return [
      {
        id: `pre-${id}-1`,
        studentName: 'Rohan Verma',
        collegeYear: collegeTag1,
        stayStatus: 'Current Resident',
        rating: 5,
        text: 'Exact match to the photos and 360° tour. Wi-Fi stays steady for late-night coding, and the owner gave a transparent meter & deposit receipt on day 1.',
        categories: { food: 4.7, wifi: 4.9, transparency: 5.0, cleanliness: 4.8 },
        verifiedResident: true,
        createdAt: '2026-11-18',
        media: [
          { type: 'image', src: img1, caption: 'Bedroom & study desk setup' },
          { type: 'image', src: img2, caption: 'Cleanliness & wardrobe check' },
          { type: 'video', src: SAMPLE_VIDEO_URL, poster: img1, caption: 'Real room walkthrough (0:20)' }
        ]
      },
      {
        id: `pre-${id}-2`,
        studentName: 'Ananya Sharma',
        collegeYear: collegeTag2,
        stayStatus: 'Current Resident',
        rating: 5,
        text: 'Homely food quality and zero brokerage saved me ₹6,000 upfront. Walking/e-rickshaw commute to campus is super convenient.',
        categories: { food: 4.8, wifi: 4.7, transparency: 4.9, cleanliness: 4.8 },
        verifiedResident: true,
        createdAt: '2026-11-10',
        media: [
          { type: 'image', src: img3, caption: 'Morning sunlight & ventilation' }
        ]
      },
      {
        id: `pre-${id}-3`,
        studentName: 'Kabir Malhotra',
        collegeYear: collegeTag3,
        stayStatus: 'Past Resident',
        rating: 4,
        text: 'Stayed here for 2 semesters. Got my full security deposit back within 3 days of checkout with 1-month notice.',
        categories: { food: 4.4, wifi: 4.6, transparency: 4.8, cleanliness: 4.5 },
        verifiedResident: true,
        createdAt: '2026-10-24',
        media: [
          { type: 'image', src: img2, caption: 'Study corner during exams' }
        ]
      }
    ];
  }

  function getReviewsForProperty(property) {
    const id = String(property?.id || '');
    const stored = loadStoredReviewsMap()[id] || [];
    const preloaded = getPreloadedReviews(property).map(r => ({ ...r, isSampleDemo: true }));
    return [...stored, ...preloaded];
  }

  function getReviewSummary(property) {
    const reviews = getReviewsForProperty(property);
    const count = reviews.length || 1;
    const sumRating = reviews.reduce((acc, r) => acc + (Number(r.rating) || 4), 0);
    const avgRating = Number((sumRating / count).toFixed(1));

    const photoCount = reviews.reduce(
      (acc, r) => acc + (r.media || []).filter(m => m.type === 'image').length,
      0
    );

    const catSums = { food: 0, wifi: 0, transparency: 0, cleanliness: 0 };
    reviews.forEach(r => {
      const c = r.categories || {};
      const fallback = Number(r.rating) || 4;
      catSums.food += Number(c.food ?? fallback);
      catSums.wifi += Number(c.wifi ?? fallback);
      catSums.transparency += Number(c.transparency ?? fallback);
      catSums.cleanliness += Number(c.cleanliness ?? fallback);
    });

    return {
      avgRating,
      reviewCount: reviews.length,
      photoCount,
      categoryAverages: {
        food: Number((catSums.food / count).toFixed(1)),
        wifi: Number((catSums.wifi / count).toFixed(1)),
        transparency: Number((catSums.transparency / count).toFixed(1)),
        cleanliness: Number((catSums.cleanliness / count).toFixed(1))
      },
      reviews
    };
  }

  function ensureLightbox() {
    if (document.getElementById('rd-media-lightbox')) return;
    const box = document.createElement('div');
    box.id = 'rd-media-lightbox';
    box.className = 'rd-lightbox-overlay';
    box.setAttribute('aria-hidden', 'true');
    box.innerHTML = `
      <div class="rd-lightbox-content" role="dialog" aria-modal="true" aria-label="Room media preview">
        <button type="button" id="rd-lightbox-close" class="rd-lightbox-close" aria-label="Close preview">✕</button>
        <div id="rd-lightbox-body"></div>
        <div id="rd-lightbox-caption" class="rd-lightbox-caption"></div>
      </div>
    `;
    document.body.appendChild(box);

    const close = () => {
      box.classList.remove('open');
      box.setAttribute('aria-hidden', 'true');
      document.getElementById('rd-lightbox-body').innerHTML = '';
    };
    document.getElementById('rd-lightbox-close').addEventListener('click', close);
    box.addEventListener('click', e => {
      if (e.target === box) close();
    });
  }

  function openLightbox(type, src, caption = '') {
    ensureLightbox();
    const box = document.getElementById('rd-media-lightbox');
    const body = document.getElementById('rd-lightbox-body');
    const capEl = document.getElementById('rd-lightbox-caption');

    if (type === 'video') {
      body.innerHTML = `<video src="${escapeHtml(src)}" controls autoplay playsinline style="max-width:100%; max-height:78vh; border-radius:12px; background:#000;"></video>`;
    } else {
      body.innerHTML = `<img src="${escapeHtml(src)}" alt="${escapeHtml(caption || 'Room photo')}" style="max-width:100%; max-height:78vh; border-radius:12px; object-fit:contain;" />`;
    }
    capEl.textContent = caption || '';
    box.classList.add('open');
    box.setAttribute('aria-hidden', 'false');
  }

  function renderReviewsSection(containerEl, property) {
    if (!containerEl || !property) return;

    const pendingFiles = [];

    function renderReviewCard(r) {
      const stars = '★'.repeat(r.rating) + '☆'.repeat(Math.max(0, 5 - r.rating));
      const mediaHtml = (r.media || []).map(m => {
        if (m.type === 'video') {
          return `
            <button type="button" class="review-media-thumb is-video" data-media-type="video" data-media-src="${escapeHtml(m.src)}" data-media-cap="${escapeHtml(m.caption || 'Room walkthrough video')}">
              <img src="${escapeHtml(m.poster || property.images?.[0] || '')}" alt="Walkthrough video" />
              <span class="review-video-badge">▶ Walkthrough Video</span>
            </button>
          `;
        }
        return `
          <button type="button" class="review-media-thumb" data-media-type="image" data-media-src="${escapeHtml(m.src)}" data-media-cap="${escapeHtml(m.caption || 'Resident room photo')}">
            <img src="${escapeHtml(m.src)}" alt="${escapeHtml(m.caption || 'Room photo')}" />
          </button>
        `;
      }).join('');

      return `
        <article class="student-review-card">
          <div class="student-review-head">
            <div>
              <div style="display:flex; align-items:center; gap:0.5rem; flex-wrap:wrap;">
                <strong style="color:var(--brand-neutral); font-size:0.95rem;">${escapeHtml(r.studentName)}</strong>
                ${r.isSampleDemo ? '<span class="stay-status-pill" style="background:#fef3c7; color:#92400e;">Sample Demo Review</span>' : '<span class="verified-resident-pill">✓ User Submitted</span>'}
                <span class="stay-status-pill">${escapeHtml(r.stayStatus || 'Current Resident')}</span>
              </div>
              <div style="font-size:0.78rem; color:var(--text-secondary); margin-top:0.15rem;">
                🎓 ${escapeHtml(r.collegeYear || 'Partner Campus')} • ${escapeHtml(r.createdAt || 'Recently')}
              </div>
            </div>
            <div class="review-stars-badge" aria-label="${r.rating} out of 5 stars">${stars} <span>${r.rating}.0</span></div>
          </div>
          <p class="student-review-text">${escapeHtml(r.text)}</p>
          ${mediaHtml ? `<div class="review-media-strip">${mediaHtml}</div>` : ''}
        </article>
      `;
    }

    function draw() {
      const summary = getReviewSummary(property);
      const cats = summary.categoryAverages;
      const barRow = (label, val) => `
        <div class="review-cat-row">
          <span class="review-cat-label">${label}</span>
          <div class="review-cat-track"><div class="review-cat-fill" style="width:${Math.min(100, (val / 5) * 100)}%;"></div></div>
          <span class="review-cat-val">${val.toFixed(1)}</span>
        </div>
      `;

      containerEl.innerHTML = `
        <section class="details-card reviews-section-card" id="student-reviews-section" aria-labelledby="reviews-heading">
          <div class="reviews-header-grid">
            <div class="reviews-overall-box">
              <div class="reviews-big-score">${summary.avgRating.toFixed(1)} <span>★</span></div>
              <div style="font-weight:700; color:var(--brand-neutral); font-size:0.9rem;">
                ${summary.reviewCount} Reviews • ${summary.photoCount} Photos
              </div>
              <span class="stay-status-pill" style="margin-top:0.4rem; display:inline-block; background:#fef3c7; color:#92400e;">Includes Sample Demo Reviews</span>
            </div>

            <div class="reviews-breakdown-box">
              ${barRow('Food Quality', cats.food)}
              ${barRow('Wi-Fi & Power', cats.wifi)}
              ${barRow('Owner Transparency', cats.transparency)}
              ${barRow('Cleanliness', cats.cleanliness)}
            </div>
          </div>

          <!-- Post Review & Upload Room Media Form -->
          <form id="rd-post-review-form" class="post-review-form">
            <h4 style="margin:0 0 0.75rem; font-size:1rem; font-weight:800; color:var(--brand-neutral);">
              ✍️ Write a Review &amp; Upload Real Room Photos / Videos
            </h4>
            <div class="post-review-grid">
              <div>
                <label class="form-label" for="rev-name">Student Name *</label>
                <input type="text" id="rev-name" class="form-control" placeholder="e.g. Aarav Sharma" required />
              </div>
              <div>
                <label class="form-label" for="rev-college">College / Year *</label>
                <input type="text" id="rev-college" class="form-control" placeholder="e.g. KCC ITM • B.Tech 2nd Yr" required />
              </div>
              <div>
                <label class="form-label" for="rev-status">Stay Status</label>
                <select id="rev-status" class="form-control">
                  <option value="Current Resident">Current Resident</option>
                  <option value="Past Resident">Past Resident</option>
                </select>
              </div>
              <div>
                <label class="form-label">Star Rating *</label>
                <div class="star-picker" id="rev-star-picker" role="radiogroup" aria-label="Select star rating">
                  ${[1, 2, 3, 4, 5].map(n => `<button type="button" class="star-pick-btn active" data-star="${n}" aria-label="${n} stars">★</button>`).join('')}
                </div>
                <input type="hidden" id="rev-rating-val" value="5" />
              </div>
            </div>

            <div style="margin-top:0.75rem;">
              <label class="form-label" for="rev-age-group">Are you under 18 years old? *</label>
              <div style="display:flex; gap:1rem; flex-wrap:wrap; font-size:0.84rem;">
                <label style="display:inline-flex; align-items:center; gap:0.35rem; cursor:pointer;">
                  <input type="radio" name="rev-age-group" value="18plus" checked> 18 years or older
                </label>
                <label style="display:inline-flex; align-items:center; gap:0.35rem; cursor:pointer;">
                  <input type="radio" name="rev-age-group" value="under18"> Under 18 years old (Minor)
                </label>
              </div>
            </div>

            <div id="rev-minor-consent-box" class="rd-minor-box" style="display:none;">
              <strong style="font-size:0.84rem; color:#92400e;">👨‍👩‍👧 Mandatory Parent / Guardian Consent (DPDP Act 2023)</strong>
              <div class="post-review-grid">
                <div>
                  <label class="form-label" for="rev-parent-name">Parent / Guardian Full Name *</label>
                  <input type="text" id="rev-parent-name" class="form-control" placeholder="Parent / Guardian Name" />
                </div>
                <div>
                  <label class="form-label" for="rev-parent-contact">Parent Phone or Email *</label>
                  <input type="text" id="rev-parent-contact" class="form-control" placeholder="Phone or Email" />
                </div>
              </div>
              <label class="rd-consent-label">
                <input type="checkbox" id="rev-parent-consent" />
                <span>I confirm my parent/legal guardian has reviewed and approved my use of RentDirect and consent to sharing these details (in accordance with DPDP Act 2023 minor-data safeguards).</span>
              </label>
            </div>

            <div style="margin-top:0.75rem;">
              <label class="form-label" for="rev-text">Your Honest Review *</label>
              <textarea id="rev-text" class="form-control" rows="3" placeholder="Share real feedback on food, Wi-Fi speed, electricity billing, or owner behavior..." required></textarea>
            </div>

            <div class="media-upload-dropzone" id="rev-dropzone">
              <input type="file" id="rev-media-input" accept="image/*,video/*" multiple style="display:none;" />
              <div style="font-size:1.4rem;">📸 🎥</div>
              <div style="font-weight:700; color:var(--brand-neutral); font-size:0.86rem;">
                Drag &amp; drop room photos/videos here, or <button type="button" id="rev-browse-btn" class="btn-link-inline">browse files</button>
              </div>
              <div style="font-size:0.74rem; color:var(--text-muted);">Supports JPG, PNG, MP4, WebM • Live previews shown below before posting</div>
              <div id="rev-upload-previews" class="upload-preview-grid"></div>
            </div>

            <div class="rd-consent-box">
              <label class="rd-consent-label">
                <input type="checkbox" id="rev-policy-consent" required />
                <span>I agree to the <a href="privacy-policy.html" target="_blank">Privacy Policy</a> and <a href="terms.html" target="_blank">Terms &amp; Conditions</a> and understand how my data is used.</span>
              </label>
              <p class="rd-data-note">
                Data notice: Your name, college/year, review text, and uploaded photos/videos stay in your browser (<code>localStorage</code> / session memory) in demo mode.
              </p>
            </div>

            <div style="margin-top:0.85rem; display:flex; justify-content:flex-end;">
              <button type="submit" id="rev-submit-btn" class="btn btn-primary">Post Review &amp; Media</button>
            </div>
          </form>

          <!-- Reviews List -->
          <div id="rd-reviews-list" class="student-reviews-list">
            ${summary.reviews.map(renderReviewCard).join('')}
          </div>
        </section>
      `;

      // Bind Lightbox on media thumbs
      containerEl.querySelectorAll('.review-media-thumb').forEach(btn => {
        btn.addEventListener('click', () => {
          openLightbox(btn.dataset.mediaType, btn.dataset.mediaSrc, btn.dataset.mediaCap);
        });
      });

      // Bind Star Picker
      const starBtns = containerEl.querySelectorAll('.star-pick-btn');
      const ratingInput = containerEl.querySelector('#rev-rating-val');
      starBtns.forEach(btn => {
        btn.addEventListener('click', () => {
          const val = Number(btn.dataset.star);
          ratingInput.value = String(val);
          starBtns.forEach(b => b.classList.toggle('active', Number(b.dataset.star) <= val));
        });
      });

      // Bind File Upload + Drag & Drop
      const fileInput = containerEl.querySelector('#rev-media-input');
      const browseBtn = containerEl.querySelector('#rev-browse-btn');
      const dropzone = containerEl.querySelector('#rev-dropzone');
      const previewsEl = containerEl.querySelector('#rev-upload-previews');

      function renderPendingPreviews() {
        previewsEl.innerHTML = pendingFiles.map((item, idx) => {
          if (item.type === 'video') {
            return `
              <div class="upload-preview-item">
                <video src="${item.src}" controls playsinline style="width:100%; height:90px; object-fit:cover; border-radius:8px;"></video>
                <button type="button" class="upload-remove-btn" data-idx="${idx}" aria-label="Remove video">✕</button>
              </div>
            `;
          }
          return `
            <div class="upload-preview-item">
              <img src="${item.src}" alt="Selected photo" style="width:100%; height:90px; object-fit:cover; border-radius:8px;" />
              <button type="button" class="upload-remove-btn" data-idx="${idx}" aria-label="Remove photo">✕</button>
            </div>
          `;
        }).join('');

        previewsEl.querySelectorAll('.upload-remove-btn').forEach(btn => {
          btn.addEventListener('click', () => {
            pendingFiles.splice(Number(btn.dataset.idx), 1);
            renderPendingPreviews();
          });
        });
      }

      function handleFiles(fileList) {
        Array.from(fileList || []).forEach(file => {
          if (file.type.startsWith('video/')) {
            const objUrl = URL.createObjectURL(file);
            pendingFiles.push({
              type: 'video',
              src: objUrl,
              poster: property.images?.[0] || '',
              caption: file.name,
              persistable: false
            });
            renderPendingPreviews();
          } else if (file.type.startsWith('image/')) {
            const reader = new FileReader();
            reader.onload = () => {
              pendingFiles.push({
                type: 'image',
                src: String(reader.result),
                caption: file.name,
                persistable: file.size <= 450 * 1024
              });
              renderPendingPreviews();
            };
            reader.readAsDataURL(file);
          }
        });
      }

      browseBtn?.addEventListener('click', () => fileInput.click());
      fileInput?.addEventListener('change', e => handleFiles(e.target.files));
      dropzone?.addEventListener('dragover', e => { e.preventDefault(); dropzone.classList.add('dragover'); });
      dropzone?.addEventListener('dragleave', () => dropzone.classList.remove('dragover'));
      dropzone?.addEventListener('drop', e => {
        e.preventDefault();
        dropzone.classList.remove('dragover');
        handleFiles(e.dataTransfer.files);
      });

      // Bind Under-18 Minor Toggle & Parental Consent Validation
      const minorBox = containerEl.querySelector('#rev-minor-consent-box');
      const ageRadios = containerEl.querySelectorAll('input[name="rev-age-group"]');
      ageRadios.forEach(radio => {
        radio.addEventListener('change', () => {
          const isMinor = containerEl.querySelector('input[name="rev-age-group"]:checked')?.value === 'under18';
          if (minorBox) minorBox.style.display = isMinor ? 'grid' : 'none';
        });
      });

      // Bind Review Submit
      const form = containerEl.querySelector('#rd-post-review-form');
      form?.addEventListener('submit', e => {
        e.preventDefault();
        const isMinor = containerEl.querySelector('input[name="rev-age-group"]:checked')?.value === 'under18';
        if (isMinor) {
          const pName = containerEl.querySelector('#rev-parent-name')?.value.trim();
          const pContact = containerEl.querySelector('#rev-parent-contact')?.value.trim();
          const pConsent = containerEl.querySelector('#rev-parent-consent')?.checked;
          if (!pName || !pContact || !pConsent) {
            window.RentDirectUI?.showToast?.('Under-18 students must provide parent/guardian details and consent.', 'danger');
            return;
          }
        }
        const policyConsent = containerEl.querySelector('#rev-policy-consent');
        if (policyConsent && !policyConsent.checked) {
          window.RentDirectUI?.showToast?.('Please agree to the Privacy Policy and Terms & Conditions.', 'danger');
          policyConsent.focus();
          return;
        }
        const studentName = containerEl.querySelector('#rev-name').value.trim();
        const collegeYear = containerEl.querySelector('#rev-college').value.trim();
        const stayStatus = containerEl.querySelector('#rev-status').value;
        const rating = Number(ratingInput.value) || 5;
        const text = containerEl.querySelector('#rev-text').value.trim();
        if (!studentName || !collegeYear || !text) return;

        const newReview = {
          id: `usr-rev-${Date.now()}`,
          studentName,
          collegeYear,
          stayStatus,
          rating,
          text,
          categories: { food: rating, wifi: rating, transparency: rating, cleanliness: rating },
          verifiedResident: true,
          createdAt: new Date().toISOString().slice(0, 10),
          media: pendingFiles.map(m => ({ type: m.type, src: m.src, poster: m.poster, caption: m.caption }))
        };

        const map = loadStoredReviewsMap();
        const pid = String(property.id);
        const persistableReview = {
          ...newReview,
          media: newReview.media.filter(m => m.type === 'image' && String(m.src).length < 550000)
        };
        map[pid] = [persistableReview, ...(map[pid] || [])];
        saveStoredReviewsMap(map);

        // Keep session video playable immediately in memory too
        if (newReview.media.some(m => m.type === 'video')) {
          window._rdSessionMediaReviews = window._rdSessionMediaReviews || {};
          window._rdSessionMediaReviews[pid] = [newReview, ...(window._rdSessionMediaReviews[pid] || [])];
        }

        pendingFiles.length = 0;
        draw();
        window.RentDirectUI?.showToast?.('Review & room media posted! Rating synced.', 'success');
      });
    }

    draw();
  }

  // Merge any in-memory session video reviews seamlessly
  const origGetReviewsForProperty = getReviewsForProperty;
  function getReviewsWithSession(property) {
    const id = String(property?.id || '');
    const sessionList = window._rdSessionMediaReviews?.[id] || [];
    const base = origGetReviewsForProperty(property);
    const seen = new Set(sessionList.map(r => r.id));
    return [...sessionList, ...base.filter(r => !seen.has(r.id))];
  }

  window.RentDirectReviews = {
    getReviewsForProperty: getReviewsWithSession,
    getReviewSummary(property) {
      const reviews = getReviewsWithSession(property);
      const count = reviews.length || 1;
      const sumRating = reviews.reduce((acc, r) => acc + (Number(r.rating) || 4), 0);
      const avgRating = Number((sumRating / count).toFixed(1));
      const photoCount = reviews.reduce((acc, r) => acc + (r.media || []).filter(m => m.type === 'image').length, 0);
      const catSums = { food: 0, wifi: 0, transparency: 0, cleanliness: 0 };
      reviews.forEach(r => {
        const c = r.categories || {};
        const fallback = Number(r.rating) || 4;
        catSums.food += Number(c.food ?? fallback);
        catSums.wifi += Number(c.wifi ?? fallback);
        catSums.transparency += Number(c.transparency ?? fallback);
        catSums.cleanliness += Number(c.cleanliness ?? fallback);
      });
      return {
        avgRating,
        reviewCount: reviews.length,
        photoCount,
        categoryAverages: {
          food: Number((catSums.food / count).toFixed(1)),
          wifi: Number((catSums.wifi / count).toFixed(1)),
          transparency: Number((catSums.transparency / count).toFixed(1)),
          cleanliness: Number((catSums.cleanliness / count).toFixed(1))
        },
        reviews
      };
    },
    renderReviewsSection,
    openLightbox
  };
})();
