/**
 * RentDirect AI Engine (js/ai-engine.js)
 * Modular client-side intelligence powering:
 *  1. RentDirect AI Copilot (floating housing advisor + 4 quick prompt chips + optional Gemini API)
 *  2. AI Clause & Scam Analyzer (NLP transparency score, red-flag extraction, negotiation tips)
 *  3. AI Weighted Match Scoring (Budget, Distance, Safety/Verification weights for PG comparison)
 */
(() => {
  const GEMINI_KEY_STORAGE = 'rentdirect_gemini_api_key';

  const SAMPLE_CLAUSES = {
    suspicious:
      'Urgent token ₹5,000 today to block bed (non-refundable if cancelled). Base rent ₹6,800/mo; food/mess compulsory extra ₹3,200/mo. Electricity sub-meter ₹14/unit + AC fixed ₹1,500/mo. 11-month strict lock-in: full deposit ₹15,000 forfeited on early exit. 1-month brokerage applies.',
    fair:
      'Direct owner listing with zero brokerage. Monthly rent ₹8,500/mo includes 3 meals/day and Wi-Fi. Electricity as per actual meter at ₹9/unit. Security deposit ₹8,500 is 100% refundable at checkout with 1-month notice period. No hidden maintenance or lock-in forfeiture.'
  };

  function escapeHtml(value) {
    return String(value ?? '').replace(/[&<>"']/g, ch => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;'
    })[ch]);
  }

  function getProperties() {
    if (Array.isArray(window.currentProperties) && window.currentProperties.length) {
      return window.currentProperties;
    }
    return window.RENTDIRECT_MOCK?.properties || [];
  }

  function getColleges() {
    return window.RENTDIRECT_CONFIG?.COLLEGES || [];
  }

  function getTrueCost(property) {
    if (window.RentDirectUI?.getTrueCostBreakdown) {
      return window.RentDirectUI.getTrueCostBreakdown(property);
    }
    const baseRent = Number(property.price) || 0;
    const messCharge = Number(property.messCharge) || 0;
    const maintenanceCharge = Number(property.maintenanceCharge) || 0;
    const utilities = Number(property.utilitiesEstimate) || 1000;
    return {
      baseRent,
      messCharge,
      maintenanceCharge,
      utilities,
      commute: 0,
      monthlyTotal: baseRent + messCharge + maintenanceCharge + utilities,
      deposit: Number(property.securityDeposit) || baseRent
    };
  }

  function parseDistanceKm(property) {
    const match = String(property.distanceToCollege || '').match(/([\d.]+)\s*(km|m)\b/i);
    if (!match) return 2.5;
    const val = Number(match[1]);
    if (!Number.isFinite(val)) return 2.5;
    return match[2].toLowerCase() === 'm' ? val / 1000 : val;
  }

  function isVerified(property) {
    if (window.RentDirectUI?.isPropertyReviewed) {
      return window.RentDirectUI.isPropertyReviewed(property);
    }
    return property.verified === true || property.reviewStatus === 'reviewed';
  }

  // =========================================================================
  // 1. AI WEIGHTED MATCH SCORING (Comparison Drawer)
  // =========================================================================
  function computeWeightedMatches(properties, weights = { budget: 40, distance: 30, safety: 30 }) {
    if (!Array.isArray(properties) || properties.length === 0) return [];
    const wBudget = Math.max(0, Number(weights.budget) || 0);
    const wDist = Math.max(0, Number(weights.distance) || 0);
    const wSafety = Math.max(0, Number(weights.safety) || 0);
    const totalWeight = wBudget + wDist + wSafety || 1;

    const totals = properties.map(p => getTrueCost(p).monthlyTotal);
    const minCost = Math.min(...totals);
    const maxCost = Math.max(...totals);

    const dists = properties.map(parseDistanceKm);
    const minDist = Math.min(...dists);
    const maxDist = Math.max(...dists);

    const scored = properties.map((p, idx) => {
      const cost = totals[idx];
      const dist = dists[idx];

      // Budget score: lower true monthly cost = higher score (55..100)
      const budgetScore = maxCost === minCost
        ? 92
        : 100 - ((cost - minCost) / (maxCost - minCost)) * 45;

      // Distance score: closer to campus = higher score (55..100)
      const distScore = maxDist === minDist
        ? 92
        : 100 - ((dist - minDist) / (maxDist - minDist)) * 45;

      // Safety & verification score
      const verified = isVerified(p);
      const amenitiesText = (p.amenities || []).join(' ').toLowerCase();
      const rulesText = String(p.rules || '').toLowerCase();
      let safetyScore = verified ? 84 : 42;
      if (amenitiesText.includes('cctv')) safetyScore += 5;
      if (amenitiesText.includes('biometric')) safetyScore += 6;
      if (rulesText.includes('warden') || String(p.owner?.name || '').toLowerCase().includes('warden')) safetyScore += 5;
      if (p.reviewStatus === 'unverified') safetyScore = Math.min(safetyScore, 48);
      safetyScore = Math.min(100, safetyScore);

      const rawScore = (budgetScore * wBudget + distScore * wDist + safetyScore * wSafety) / totalWeight;
      const matchPercent = Math.max(45, Math.min(99, Math.round(rawScore)));

      return {
        property: p,
        matchPercent,
        trueMonthlyCost: cost,
        distanceKm: dist,
        isBestPick: false
      };
    });

    let bestIdx = 0;
    scored.forEach((item, i) => {
      if (item.matchPercent > scored[bestIdx].matchPercent) bestIdx = i;
    });
    if (scored[bestIdx]) scored[bestIdx].isBestPick = true;
    return scored;
  }

  // =========================================================================
  // 2. AI RENTAL RULE & HIDDEN-COST RED-FLAG SCANNER
  // =========================================================================
  function analyzeClauses(rawText) {
    const text = String(rawText || '').trim();
    if (!text) {
      return {
        score: 0,
        grade: 'Empty',
        flags: [{ severity: 'high', title: 'No text provided', detail: 'Paste a PG rule list, WhatsApp quote, or click a sample offer to scan.' }],
        tips: ['Ask the owner for a written rent & utility breakdown before paying any token amount.']
      };
    }

    const lower = text.toLowerCase();
    let score = 100;
    const flags = [];
    const tips = [];

    // 1. Electricity rate check (> ₹10/unit)
    const elecMatches = [...text.matchAll(/(?:₹|rs\.?|inr)?\s*(\d{1,2}(?:\.\d+)?)\s*\/\s*unit/gi)];
    const highElec = elecMatches.find(m => Number(m[1]) > 10);
    if (highElec) {
      const rate = Number(highElec[1]);
      score -= rate >= 12 ? 22 : 14;
      flags.push({
        severity: 'high',
        title: `Inflated Electricity Rate (₹${rate}/unit)`,
        detail: `Standard domestic/sub-meter rate is ₹8–₹10/unit. At ₹${rate}/unit, AC bills can spike by ₹400–₹900/mo extra.`
      });
      tips.push(`"Can you cap electricity at ₹9–₹10/unit or show the main DISCOM meter bill each month?"`);
    } else if (/unverified.*sub-?meter|sub-?meter/i.test(text) && !/actual meter/i.test(text)) {
      score -= 18;
      flags.push({
        severity: 'high',
        title: 'Unverified Electricity Sub-Meter',
        detail: 'Sub-meter readings without transparent unit rate disclosure can lead to surprise monthly utility bills.'
      });
      tips.push(`"Will you provide a photo of the sub-meter reading at move-in and monthly billing?"`);
    }

    // 2. Hidden / Extra Mess Charges
    if (/mess\s*(?:extra|excluded|compulsory\s*extra|optional\s*\+)|excludes\s*food\/mess/i.test(text) || /\+\s*₹?\s*\d[\d,]*\s*\/?\s*mo.*mess/i.test(lower)) {
      score -= 18;
      flags.push({
        severity: 'medium',
        title: 'Mess / Food Excluded from Advertised Rent',
        detail: 'Base rent looks artificially cheap upfront; mandatory or external mess adds ₹2,000–₹3,500/mo to real expenses.'
      });
      tips.push(`"Is food/mess optional if I eat outside, and what is the all-inclusive monthly total?"`);
    }

    // 3. Non-refundable deposit or token
    if (/non-?refundable|forfeit(?:ed)?|no\s*refund/i.test(text)) {
      score -= 25;
      flags.push({
        severity: 'high',
        title: 'Non-Refundable Deposit / Token Trap',
        detail: 'Clauses that make token money or security deposits non-refundable carry high financial risk for students.'
      });
      tips.push(`"Please confirm in writing on WhatsApp that the security deposit is 100% refundable upon 30-day notice."`);
    }

    // 4. Strict lock-in penalty
    const lockMatch = text.match(/(\d+)\s*-?\s*month(?:s)?\s*(?:strict\s*)?lock-?in/i);
    if (lockMatch && Number(lockMatch[1]) >= 6) {
      score -= 16;
      flags.push({
        severity: 'medium',
        title: `Long Lock-In Period (${lockMatch[1]} Months)`,
        detail: 'A 6+ month lock-in restricts you from moving if Wi-Fi, food quality, or commute turns out poorly.'
      });
      tips.push(`"Can we reduce the lock-in period to 3 months or allow a replacement student if I need to shift?"`);
    }

    // 5. Brokerage / hidden setup fees
    if (/(?:1-?month\s*)?brokerage\s*(?:applies|fee|charge)|commission\s*applies/i.test(text) && !/zero\s*brokerage|brokerage\s*₹?0|no\s*brokerage/i.test(lower)) {
      score -= 20;
      flags.push({
        severity: 'high',
        title: 'Middleman Brokerage Fee Detected',
        detail: 'Paying 15–30 days rent as brokerage adds ₹4,000–₹13,000 in non-recoverable upfront cost.'
      });
      tips.push(`"Is this a direct owner deal with ₹0 brokerage, or is an agent commission involved?"`);
    }

    if (/setup\/?documentation|setup\s*fee|maintenance\s*₹?\d{4}/i.test(text) && !/zero\s*maintenance/i.test(lower)) {
      score -= 8;
      flags.push({
        severity: 'low',
        title: 'One-Time Setup / Maintenance Charge',
        detail: 'Verify whether one-time setup/documentation fees are genuinely one-time and receipted.'
      });
      tips.push(`"Will you issue a digital receipt for the one-time setup/maintenance fee?"`);
    }

    if (flags.length === 0) {
      flags.push({
        severity: 'safe',
        title: 'No Major Hidden-Cost Red Flags Detected',
        detail: 'Terms appear transparent with reasonable utilities, clear notice period, and no obvious forfeiture traps.'
      });
      tips.push(`"Always request a signed digital rent receipt and take timestamped room photos on move-in day."`);
    } else {
      tips.push(`"Do not pay token money before inspecting the room, Wi-Fi speed, and sample meal in person."`);
    }

    score = Math.max(12, Math.min(98, score));
    const grade = score >= 80 ? 'Transparent' : score >= 55 ? 'Caution Advised' : 'High Risk';

    return { score, grade, flags, tips };
  }

  // =========================================================================
  // 3. LOCAL AI COPILOT QUERY ENGINE + OPTIONAL GEMINI API SUPPORT
  // =========================================================================
  function runLocalCopilot(query) {
    const q = String(query || '').trim();
    const lower = q.toLowerCase();
    const props = getProperties();

    // Special intent: asking why Om Sai PG (or Ganga Kutir / Neharpar) is flagged/risky
    if (/why.*(om\s*sai|ganga\s*kutir|neharpar|flagged|risky)/i.test(lower)) {
      const target = props.find(p =>
        (lower.includes('om sai') && p.title.toLowerCase().includes('om sai')) ||
        (lower.includes('ganga') && p.title.toLowerCase().includes('ganga')) ||
        (lower.includes('neharpar') && p.title.toLowerCase().includes('neharpar'))
      ) || props.find(p => p.reviewStatus === 'unverified');

      if (target) {
        const cost = getTrueCost(target);
        return {
          summary: `**${target.title}** is flagged because its advertised base rent (**₹${target.price.toLocaleString('en-IN')}/mo**) hides extra monthly costs or unverified metering. Its true monthly cost reaches **₹${cost.monthlyTotal.toLocaleString('en-IN')}/mo**.`,
          recommendations: [{
            property: target,
            cost,
            reason: target.description.split('.')[0] + ` — True Cost: ₹${cost.monthlyTotal.toLocaleString('en-IN')}/mo`
          }]
        };
      }
    }

    // Parse preferences from natural language
    const wantsGirls = /\bgirl|female|women|ladki/i.test(lower);
    const wantsBoys = /\bboy|male|men|ladka/i.test(lower);
    const wantsAC = /\bac\b|air\s*condition/i.test(lower);
    const wantsFood = /\bfood|mess|meal|tiffin/i.test(lower);
    const wantsNoCurfew = /no\s*(?:gate\s*)?curfew|24\/7|without\s*curfew|late\s*entry/i.test(lower);
    const wantsSafe = /safe|safest|verified|warden|biometric/i.test(lower);

    const budgetMatch = lower.match(/(?:under|below|less\s*than|max|within|<=)\s*₹?\s*(\d{4,5})/);
    const maxBudget = budgetMatch ? Number(budgetMatch[1]) : null;

    // Detect colleges mentioned
    const matchedCollegeIds = [];
    if (/kcc|knowledge\s*park/i.test(lower)) matchedCollegeIds.push('kcc');
    if (/sharda/i.test(lower)) matchedCollegeIds.push('sharda', 'kcc');
    if (/gl\s*bajaj|bajaj/i.test(lower)) matchedCollegeIds.push('gl-bajaj', 'kcc');
    if (/galgotia/i.test(lower)) matchedCollegeIds.push('galgotias', 'kcc');
    if (/niet/i.test(lower)) matchedCollegeIds.push('niet', 'kcc');
    if (/iimt/i.test(lower)) matchedCollegeIds.push('iimt', 'kcc');
    if (/manav\s*rachna|mriirs|mru/i.test(lower)) matchedCollegeIds.push('mriirs');
    if (/ymca|jc\s*bose/i.test(lower)) matchedCollegeIds.push('ymca');
    if (/lingaya/i.test(lower)) matchedCollegeIds.push('lingayas');
    if (/davim|jln|nit/i.test(lower)) matchedCollegeIds.push('davim');

    // Score every property against query
    const ranked = props.map(p => {
      const cost = getTrueCost(p);
      const amenities = (p.amenities || []).join(' ').toLowerCase();
      const rules = String(p.rules || '').toLowerCase();
      const rooms = (p.roomTypes || []).join(' ').toLowerCase();
      let score = 0;
      const reasons = [];

      if (wantsGirls) {
        if (p.gender === 'girls') { score += 35; reasons.push('Dedicated Girls PG'); }
        else if (p.gender === 'unisex') { score += 10; }
        else { score -= 60; }
      }
      if (wantsBoys) {
        if (p.gender === 'boys') { score += 35; reasons.push('Boys PG'); }
        else if (p.gender === 'unisex') { score += 10; }
        else { score -= 60; }
      }

      if (matchedCollegeIds.length > 0) {
        const directMatch = matchedCollegeIds.includes(p.collegeId);
        let proximityMatch = false;
        if (window.RentDirectMap?.getDistanceKm) {
          proximityMatch = matchedCollegeIds.some(cid => {
            const d = window.RentDirectMap.getDistanceKm(p, cid);
            return d !== null && d <= 5;
          });
        }
        if (directMatch || proximityMatch) {
          score += 35;
          reasons.push(p.distanceToCollege || 'Near selected campus');
        } else {
          score -= 25;
        }
      }

      if (maxBudget !== null) {
        if (p.price <= maxBudget) {
          score += 25;
          reasons.push(`Base rent ₹${p.price.toLocaleString('en-IN')} fits under ₹${maxBudget.toLocaleString('en-IN')}`);
        } else {
          score -= 30;
        }
      }

      if (wantsAC) {
        if (amenities.includes('air conditioner') || rooms.includes('(ac')) {
          score += 18;
          reasons.push('AC Room');
        } else {
          score -= 20;
        }
      }

      if (wantsFood) {
        if (amenities.includes('meals') || Number(p.messCharge) === 0) {
          score += 18;
          reasons.push('Food/Mess Included');
        }
      }

      if (wantsNoCurfew) {
        if (rules.includes('no curfew') || rules.includes('24/7')) {
          score += 50;
          reasons.push('24/7 Access (No Curfew)');
        } else {
          score -= 35;
        }
      }

      if (wantsSafe) {
        if (isVerified(p)) {
          score += 20;
          if (amenities.includes('biometric') || rules.includes('warden')) {
            score += 12;
            reasons.push('Verified + Biometric/Warden');
          } else {
            reasons.push('ID & Property Verified');
          }
        } else {
          score -= 30;
        }
      }

      if (isVerified(p)) score += 8;
      score += (p.rating || 4.0);

      if (reasons.length === 0) {
        reasons.push(`True cost ₹${cost.monthlyTotal.toLocaleString('en-IN')}/mo • ${p.distanceToCollege}`);
      }

      return {
        property: p,
        cost,
        score,
        reason: reasons.slice(0, 2).join(' • ')
      };
    })
      .sort((a, b) => b.score - a.score)
      .slice(0, 3);

    let summary = `Here are the top ${ranked.length} AI-matched accommodations based on true monthly cost and campus proximity:`;
    if (wantsNoCurfew) {
      summary = 'These accommodations offer **24/7 biometric access with no gate curfew**:';
    } else if (wantsGirls && wantsSafe) {
      summary = 'Top **verified & safest Girls PGs** across Manav Rachna (Faridabad) and Sharda / KCC Road (Greater Noida):';
    } else if (maxBudget) {
      summary = `Best matches **under ₹${maxBudget.toLocaleString('en-IN')}/mo** base rent (ranked by true monthly cost & verification):`;
    }

    return { summary, recommendations: ranked };
  }

  async function askCopilot(query) {
    const localResult = runLocalCopilot(query);
    const apiKey = localStorage.getItem(GEMINI_KEY_STORAGE);
    if (!apiKey) return localResult;

    try {
      const compactCatalog = getProperties().map(p => ({
        id: p.id,
        title: p.title,
        college: p.collegeName,
        gender: p.gender,
        baseRent: p.price,
        trueMonthly: getTrueCost(p).monthlyTotal,
        distance: p.distanceToCollege,
        verified: isVerified(p),
        rules: p.rules
      }));

      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{
              parts: [{
                text: `You are RentDirect AI Copilot for Greater Noida & Faridabad student PGs. Answer concisely in 2 sentences for query: "${query}". Dataset: ${JSON.stringify(compactCatalog)}`
              }]
            }]
          })
        }
      );
      if (res.ok) {
        const data = await res.json();
        const aiText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
        if (aiText) localResult.summary = aiText.trim();
      }
    } catch (err) {
      console.warn('Gemini optional fallback -> using local intelligence engine', err);
    }
    return localResult;
  }

  // =========================================================================
  // 4. FLOATING AI COPILOT UI + CLAUSE ANALYZER MODAL INJECTION
  // =========================================================================
  function injectCopilotUI() {
    if (document.getElementById('rd-ai-copilot-root')) return;

    const root = document.createElement('div');
    root.id = 'rd-ai-copilot-root';
    root.innerHTML = `
      <button type="button" id="rd-ai-fab" class="rd-ai-fab" aria-label="Ask RentDirect AI Copilot">
        <span class="rd-ai-fab-sparkle">✨</span>
        <span>Ask RentDirect AI</span>
      </button>

      <aside id="rd-ai-drawer" class="rd-ai-drawer" aria-hidden="true" aria-label="RentDirect AI Copilot">
        <div class="rd-ai-header">
          <div>
            <div class="rd-ai-title">✨ RentDirect AI Copilot</div>
            <div class="rd-ai-subtitle">Instant Greater Noida &amp; Faridabad PG Advisor</div>
          </div>
          <div style="display:flex; gap:0.4rem; align-items:center;">
            <button type="button" id="rd-ai-key-btn" class="rd-ai-icon-btn" title="Optional Gemini API Key">🔑</button>
            <button type="button" id="rd-ai-close-btn" class="rd-ai-icon-btn" aria-label="Close AI chat">✕</button>
          </div>
        </div>

        <div id="rd-ai-key-bar" class="rd-ai-key-bar" style="display:none;">
          <input type="password" id="rd-ai-key-input" class="form-control" placeholder="Optional Gemini API Key (works offline without it)" />
          <button type="button" id="rd-ai-key-save" class="btn btn-primary btn-sm">Save</button>
        </div>

        <div class="rd-ai-chips" id="rd-ai-chips">
          <button type="button" class="rd-ai-chip" data-prompt="Best AC PG near KCC ITM under ₹10,000 with food">Best AC PG near KCC ITM under ₹10,000 with food</button>
          <button type="button" class="rd-ai-chip" data-prompt="Compare safest girls PGs near Manav Rachna & Sharda">Compare safest girls PGs near Manav Rachna &amp; Sharda</button>
          <button type="button" class="rd-ai-chip" data-prompt="Which PGs have no gate curfew?">Which PGs have no gate curfew?</button>
          <button type="button" class="rd-ai-chip" data-prompt="Why is Om Sai PG flagged as risky?">Why is Om Sai PG flagged as risky?</button>
        </div>

        <div id="rd-ai-messages" class="rd-ai-messages">
          <div class="rd-ai-msg bot">
            <div class="rd-ai-bubble">
              Hi! I'm your <strong>RentDirect AI Copilot</strong>. Ask me about verified PGs, true monthly costs, curfews, or flagged listings across Greater Noida &amp; Faridabad — or tap a quick prompt above!
            </div>
          </div>
        </div>

        <form id="rd-ai-form" class="rd-ai-form">
          <input type="text" id="rd-ai-input" class="form-control" placeholder="Ask about budget, college, AC, curfew..." autocomplete="off" />
          <button type="submit" class="btn btn-primary btn-sm">Ask</button>
        </form>
      </aside>
    `;
    document.body.appendChild(root);

    const fab = document.getElementById('rd-ai-fab');
    const drawer = document.getElementById('rd-ai-drawer');
    const closeBtn = document.getElementById('rd-ai-close-btn');
    const keyBtn = document.getElementById('rd-ai-key-btn');
    const keyBar = document.getElementById('rd-ai-key-bar');
    const keyInput = document.getElementById('rd-ai-key-input');
    const keySave = document.getElementById('rd-ai-key-save');
    const form = document.getElementById('rd-ai-form');
    const input = document.getElementById('rd-ai-input');
    const messages = document.getElementById('rd-ai-messages');

    keyInput.value = localStorage.getItem(GEMINI_KEY_STORAGE) || '';

    const toggleDrawer = open => {
      drawer.classList.toggle('open', open);
      drawer.setAttribute('aria-hidden', String(!open));
      if (open) input.focus();
    };

    fab.addEventListener('click', () => toggleDrawer(!drawer.classList.contains('open')));
    closeBtn.addEventListener('click', () => toggleDrawer(false));
    keyBtn.addEventListener('click', () => {
      keyBar.style.display = keyBar.style.display === 'none' ? 'flex' : 'none';
    });
    keySave.addEventListener('click', () => {
      const val = keyInput.value.trim();
      if (val) localStorage.setItem(GEMINI_KEY_STORAGE, val);
      else localStorage.removeItem(GEMINI_KEY_STORAGE);
      keyBar.style.display = 'none';
      window.RentDirectUI?.showToast?.(val ? 'Optional Gemini key saved.' : 'Using built-in local AI engine.', 'success');
    });

    async function handlePrompt(promptText) {
      const clean = String(promptText || '').trim();
      if (!clean) return;

      const userEl = document.createElement('div');
      userEl.className = 'rd-ai-msg user';
      userEl.innerHTML = `<div class="rd-ai-bubble">${escapeHtml(clean)}</div>`;
      messages.appendChild(userEl);
      messages.scrollTop = messages.scrollHeight;

      const result = await askCopilot(clean);
      const formattedSummary = escapeHtml(result.summary).replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');

      const cardsHtml = (result.recommendations || []).map(rec => {
        const p = rec.property;
        const flagged = p.reviewStatus === 'unverified';
        return `
          <a href="property-details.html?id=${encodeURIComponent(p.id)}" class="rd-ai-rec-card">
            <div class="rd-ai-rec-top">
              <strong>${escapeHtml(p.title)}</strong>
              <span class="rd-ai-rec-price">₹${rec.cost.monthlyTotal.toLocaleString('en-IN')}/mo true</span>
            </div>
            <div class="rd-ai-rec-meta">
              Base ₹${p.price.toLocaleString('en-IN')} • ${escapeHtml(p.distanceToCollege || p.address)}
            </div>
            <div class="rd-ai-reason-badge ${flagged ? 'flagged' : ''}">
              ${flagged ? '⚠️' : '✨'} AI Reasoning: ${escapeHtml(rec.reason)}
            </div>
          </a>
        `;
      }).join('');

      const botEl = document.createElement('div');
      botEl.className = 'rd-ai-msg bot';
      botEl.innerHTML = `
        <div class="rd-ai-bubble">
          <div>${formattedSummary}</div>
          <div class="rd-ai-rec-list">${cardsHtml}</div>
        </div>
      `;
      messages.appendChild(botEl);
      messages.scrollTop = messages.scrollHeight;
    }

    document.querySelectorAll('.rd-ai-chip').forEach(chip => {
      chip.addEventListener('click', () => handlePrompt(chip.dataset.prompt));
    });

    form.addEventListener('submit', e => {
      e.preventDefault();
      const text = input.value;
      input.value = '';
      handlePrompt(text);
    });
  }

  function injectClauseAnalyzerModal() {
    if (document.getElementById('rd-clause-modal')) return;

    const modal = document.createElement('div');
    modal.id = 'rd-clause-modal';
    modal.className = 'admin-modal-overlay';
    modal.setAttribute('aria-hidden', 'true');
    modal.innerHTML = `
      <div class="admin-modal-card" style="max-width: 680px; width: 95%;" role="dialog" aria-modal="true" aria-labelledby="rd-clause-title">
        <div class="admin-modal-head">
          <div>
            <h3 id="rd-clause-title" style="margin:0; font-size:1.15rem; font-weight:800;">🛡️ AI Clause &amp; Scam Analyzer</h3>
            <p style="margin:0.2rem 0 0; font-size:0.82rem; color:var(--text-secondary);">Paste any PG WhatsApp quote, rule list, or broker offer to detect hidden fees &amp; traps.</p>
          </div>
          <button type="button" id="rd-clause-close" class="btn btn-ghost btn-sm" aria-label="Close analyzer">✕</button>
        </div>

        <div style="padding: 1.25rem;">
          <div style="display:flex; gap:0.5rem; flex-wrap:wrap; margin-bottom:0.75rem;">
            <button type="button" class="btn btn-outline btn-sm" id="rd-sample-suspicious">🚩 Sample: Suspicious Broker Offer</button>
            <button type="button" class="btn btn-outline btn-sm" id="rd-sample-fair">✅ Sample: Fair Direct-Owner Terms</button>
          </div>

          <textarea id="rd-clause-input" class="form-control" rows="4" placeholder="Paste PG rules, WhatsApp message, or broker quote here..."></textarea>

          <div style="margin-top:0.75rem; display:flex; justify-content:flex-end;">
            <button type="button" id="rd-clause-run" class="btn btn-primary">✨ Scan Clauses with AI</button>
          </div>

          <div id="rd-clause-output" style="margin-top:1.15rem;"></div>
        </div>
      </div>
    `;
    document.body.appendChild(modal);

    const closeBtn = document.getElementById('rd-clause-close');
    const textarea = document.getElementById('rd-clause-input');
    const runBtn = document.getElementById('rd-clause-run');
    const output = document.getElementById('rd-clause-output');

    function renderAnalysis(text) {
      const res = analyzeClauses(text);
      const color = res.score >= 80 ? '#059669' : res.score >= 55 ? '#d97706' : '#dc2626';
      const bg = res.score >= 80 ? '#ecfdf5' : res.score >= 55 ? '#fffbeb' : '#fef2f2';

      output.innerHTML = `
        <div style="background:${bg}; border:1px solid ${color}33; border-radius:12px; padding:1rem; margin-bottom:1rem; display:flex; align-items:center; justify-content:space-between; gap:1rem; flex-wrap:wrap;">
          <div>
            <div style="font-size:0.75rem; font-weight:700; text-transform:uppercase; color:${color};">AI Transparency Score</div>
            <div style="font-size:1.75rem; font-weight:800; color:${color};">${res.score} / 100 <span style="font-size:0.95rem; font-weight:700;">(${res.grade})</span></div>
          </div>
          <div style="flex:1; min-width:160px; max-width:260px; background:#e2e8f0; height:10px; border-radius:999px; overflow:hidden;">
            <div style="width:${res.score}%; height:100%; background:${color}; transition:width 0.35s ease;"></div>
          </div>
        </div>

        <div style="margin-bottom:1rem;">
          <h4 style="font-size:0.9rem; font-weight:800; margin-bottom:0.5rem; color:var(--brand-neutral);">Detected Red Flags &amp; Clauses</h4>
          <div style="display:grid; gap:0.5rem;">
            ${res.flags.map(f => `
              <div style="padding:0.65rem 0.85rem; border-radius:8px; border:1px solid var(--border-color); background:#fff;">
                <div style="font-weight:700; font-size:0.85rem; color:${f.severity === 'high' ? '#b91c1c' : f.severity === 'medium' ? '#b45309' : f.severity === 'safe' ? '#047857' : '#1e293b'};">
                  ${f.severity === 'safe' ? '✓' : '⚑'} ${escapeHtml(f.title)}
                </div>
                <div style="font-size:0.8rem; color:var(--text-secondary); margin-top:0.15rem;">${escapeHtml(f.detail)}</div>
              </div>
            `).join('')}
          </div>
        </div>

        <div>
          <h4 style="font-size:0.9rem; font-weight:800; margin-bottom:0.5rem; color:var(--brand-neutral);">💡 AI Negotiation Questions to Ask Before Paying</h4>
          <ul style="display:grid; gap:0.4rem; padding-left:0;">
            ${res.tips.map(t => `
              <li style="font-size:0.82rem; color:var(--brand-neutral); background:#f8fafc; padding:0.55rem 0.75rem; border-radius:8px; border-left:3px solid var(--brand-primary);">
                ${escapeHtml(t)}
              </li>
            `).join('')}
          </ul>
        </div>
      `;
    }

    document.getElementById('rd-sample-suspicious').addEventListener('click', () => {
      textarea.value = SAMPLE_CLAUSES.suspicious;
      renderAnalysis(textarea.value);
    });
    document.getElementById('rd-sample-fair').addEventListener('click', () => {
      textarea.value = SAMPLE_CLAUSES.fair;
      renderAnalysis(textarea.value);
    });
    runBtn.addEventListener('click', () => renderAnalysis(textarea.value));
    closeBtn.addEventListener('click', () => {
      modal.classList.remove('open');
      modal.setAttribute('aria-hidden', 'true');
    });
    modal.addEventListener('click', e => {
      if (e.target === modal) {
        modal.classList.remove('open');
        modal.setAttribute('aria-hidden', 'true');
      }
    });

    window.RentDirectAI._renderClauseAnalysis = renderAnalysis;
  }

  function openClauseAnalyzer(initialText = '') {
    injectClauseAnalyzerModal();
    const modal = document.getElementById('rd-clause-modal');
    const textarea = document.getElementById('rd-clause-input');
    if (initialText) {
      textarea.value = initialText;
      window.RentDirectAI._renderClauseAnalysis?.(initialText);
    }
    modal.classList.add('open');
    modal.setAttribute('aria-hidden', 'false');
  }

  document.addEventListener('DOMContentLoaded', () => {
    injectCopilotUI();
    injectClauseAnalyzerModal();
  });

  window.RentDirectAI = {
    askCopilot,
    analyzeClauses,
    computeWeightedMatches,
    openClauseAnalyzer
  };
})();
