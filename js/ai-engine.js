/**
 * RentDirect AI Engine (js/ai-engine.js)
 * Modular client-side intelligence powering:
 *  1. AI WhatsApp & Rental Clause Red-Flag Scanner (Extracted True Cost, Hidden Traps, Safety Score, Smart Questions)
 *  2. AI Conversational Copilot with Explainable Match % (optional Gemini API key + instant local engine)
 *  3. AI Listing Anomaly & Price-Outlier Audit (neighborhood baseline comparison)
 *  4. AI Roommate & Expense-Split Finder (habit matching + per-person split calculator)
 *  5. AI Weighted Match Scoring (Comparison Drawer)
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
  // 1. AI LISTING ANOMALY & PRICE-OUTLIER AUDIT
  // =========================================================================
  function getNeighborhoodZone(property) {
    const addr = String(property?.address || '').toLowerCase();
    if (addr.includes('knowledge park')) return 'Knowledge Park II/III';
    if (addr.includes('alpha')) return 'Alpha 1/2';
    if (addr.includes('gamma') || addr.includes('jagat farm') || addr.includes('pari chowk')) return 'Gamma 1 / Pari Chowk';
    if (addr.includes('sector 7') || addr.includes('sector 10') || addr.includes('sector 39') || addr.includes('sector 43') || addr.includes('greenfields')) return 'Sector 7/10/43';
    return 'NIT / Sector 81';
  }

  function auditListingPrice(property, allProperties) {
    const list = Array.isArray(allProperties) && allProperties.length ? allProperties : getProperties();
    const zone = getNeighborhoodZone(property);
    const zonePeers = list.filter(p => getNeighborhoodZone(p) === zone);
    const pool = zonePeers.length >= 2 ? zonePeers : list;

    const avgTrueCost = pool.reduce((sum, p) => sum + getTrueCost(p).monthlyTotal, 0) / (pool.length || 1);
    const cost = getTrueCost(property);
    const amenitiesText = (property.amenities || []).join(' ').toLowerCase();
    const descText = String(property.description || '').toLowerCase();
    const hasMessExtra = Number(property.messCharge) > 0 || descText.includes('mess extra') || descText.includes('excludes food');
    const lacksAc = !amenitiesText.includes('air conditioner') && (property.roomTypes || []).join(' ').toLowerCase().includes('non-ac');

    if (property.reviewStatus === 'unverified' || hasMessExtra) {
      const reason = hasMessExtra ? 'Mess Excluded' : (lacksAc ? 'AC Excluded' : 'Unverified Sub-Meter');
      return {
        status: 'anomaly',
        label: `Price Anomaly: ${reason}`,
        shortLabel: 'AI Audit: Price Anomaly',
        zone,
        zoneAvg: Math.round(avgTrueCost),
        detail: `Base rent looks low upfront, but true monthly cost is ₹${cost.monthlyTotal.toLocaleString('en-IN')}/mo (${zone} avg: ₹${Math.round(avgTrueCost).toLocaleString('en-IN')}).`
      };
    }

    if (isVerified(property) && cost.monthlyTotal <= avgTrueCost * 1.02) {
      return {
        status: 'value',
        label: 'Verified Value',
        shortLabel: 'AI Audit: Verified Value',
        zone,
        zoneAvg: Math.round(avgTrueCost),
        detail: `Verified listing at or below the ${zone} average (₹${Math.round(avgTrueCost).toLocaleString('en-IN')}/mo).`
      };
    }

    return {
      status: 'fair',
      label: 'Fair Market Price',
      shortLabel: 'AI Audit: Fair Market Price',
      zone,
      zoneAvg: Math.round(avgTrueCost),
      detail: `Aligned with ${zone} market norms (avg ₹${Math.round(avgTrueCost).toLocaleString('en-IN')}/mo).`
    };
  }

  // =========================================================================
  // 2. AI WEIGHTED MATCH SCORING (Comparison Drawer)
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

      const budgetScore = maxCost === minCost ? 92 : 100 - ((cost - minCost) / (maxCost - minCost)) * 45;
      const distScore = maxDist === minDist ? 92 : 100 - ((dist - minDist) / (maxDist - minDist)) * 45;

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
  // 3. AI WHATSAPP & RENTAL CLAUSE RED-FLAG SCANNER
  // =========================================================================
  function parseNumeric(regex, text) {
    const m = text.match(regex);
    if (!m) return null;
    const num = Number(String(m[1]).replace(/,/g, ''));
    return Number.isFinite(num) ? num : null;
  }

  function analyzeClauses(rawText) {
    const text = String(rawText || '').trim();
    if (!text) {
      return {
        score: 0,
        grade: 'Empty',
        extractedCosts: {
          baseRent: null,
          messExtra: 0,
          electricityRate: null,
          estimatedMonthlyTotal: null,
          deposit: null,
          brokerageNote: 'Not specified'
        },
        flags: [{ severity: 'high', title: 'No text provided', detail: 'Paste a PG WhatsApp message, rule list, or click a sample quote to scan.' }],
        tips: ['Ask the owner for a written rent & utility breakdown before paying any token amount.']
      };
    }

    const lower = text.toLowerCase();
    let score = 100;
    const flags = [];
    const tips = [];

    // Extract structured costs
    const baseRent = parseNumeric(/(?:base\s*rent|monthly\s*rent|rent)\s*₹?\s*([\d,]{3,6})/i, text) ||
                     parseNumeric(/₹\s*([\d,]{3,6})\s*\/?\s*mo/i, text);
    const messExtra = parseNumeric(/(?:mess|food)[^.\n₹]{0,30}(?:extra|compulsory|\+)[^.\n₹]{0,15}₹?\s*([\d,]{3,5})/i, text) || 0;
    const acFixed = parseNumeric(/ac\s*(?:fixed|extra)[^.\n₹]{0,15}₹?\s*([\d,]{3,5})/i, text) || 0;
    const deposit = parseNumeric(/deposit\s*₹?\s*([\d,]{3,6})/i, text);

    const elecMatches = [...text.matchAll(/(?:₹|rs\.?|inr)?\s*(\d{1,2}(?:\.\d+)?)\s*\/\s*unit/gi)];
    const elecRate = elecMatches.length ? Number(elecMatches[0][1]) : null;
    const estimatedElec = elecRate ? Math.round(elecRate * 110) : 1100;
    const estimatedMonthlyTotal = baseRent ? baseRent + messExtra + acFixed + estimatedElec : null;

    const hasBrokerage = /(?:1-?month\s*)?brokerage\s*(?:applies|fee|charge)|commission\s*applies/i.test(text) && !/zero\s*brokerage|brokerage\s*₹?0|no\s*brokerage/i.test(lower);

    // Red-flag rules
    if (elecRate && elecRate > 10) {
      score -= elecRate >= 12 ? 22 : 14;
      flags.push({
        severity: 'high',
        title: `Inflated Electricity Rate (₹${elecRate}/unit)`,
        detail: `Standard rate is ₹8–₹10/unit. At ₹${elecRate}/unit, AC bills can add ₹400–₹900/mo extra.`
      });
      tips.push(`"Can you cap electricity at ₹9–₹10/unit or share the official DISCOM meter bill monthly?"`);
    } else if (/sub-?meter/i.test(text) && !/actual meter/i.test(text)) {
      score -= 16;
      flags.push({
        severity: 'high',
        title: 'Unverified Electricity Sub-Meter',
        detail: 'Sub-meter readings without transparent unit rate disclosure often cause surprise monthly bills.'
      });
      tips.push(`"Will you provide a photo of the sub-meter reading at move-in and monthly billing?"`);
    }

    if (messExtra > 0 || /mess\s*(?:extra|excluded|compulsory\s*extra)|excludes\s*food\/mess/i.test(text)) {
      score -= 18;
      flags.push({
        severity: 'medium',
        title: `Hidden / Excluded Mess Charge${messExtra ? ` (+₹${messExtra.toLocaleString('en-IN')}/mo)` : ''}`,
        detail: 'Base rent looks artificially cheap upfront; mandatory or external mess raises real monthly expenses.'
      });
      tips.push(`"Is food/mess optional if I eat outside, and what is the all-inclusive monthly total?"`);
    }

    if (/non-?refundable|forfeit(?:ed)?|no\s*refund/i.test(text)) {
      score -= 25;
      flags.push({
        severity: 'high',
        title: 'Non-Refundable Deposit / Token Trap',
        detail: 'Clauses that make token money or security deposits non-refundable carry high financial risk.'
      });
      tips.push(`"Please confirm in writing on WhatsApp that the security deposit is 100% refundable upon 30-day notice."`);
    }

    const lockMatch = text.match(/(\d+)\s*-?\s*month(?:s)?\s*(?:strict\s*)?lock-?in/i);
    if (lockMatch && Number(lockMatch[1]) >= 6) {
      score -= 16;
      flags.push({
        severity: 'medium',
        title: `Strict Lock-In Penalty (${lockMatch[1]} Months)`,
        detail: 'A 6+ month lock-in traps you if Wi-Fi, food quality, or commute turns out poorly.'
      });
      tips.push(`"Can we reduce the lock-in period to 3 months or allow a replacement student if I shift?"`);
    }

    if (hasBrokerage) {
      score -= 20;
      flags.push({
        severity: 'high',
        title: 'Middleman Brokerage Fee Detected',
        detail: 'Paying 15–30 days rent as brokerage adds ₹4,000–₹13,000 in non-recoverable upfront cost.'
      });
      tips.push(`"Is this a direct owner deal with ₹0 brokerage, or is an agent commission involved?"`);
    }

    if (flags.length === 0) {
      flags.push({
        severity: 'safe',
        title: 'No Major Hidden-Cost Red Flags Detected',
        detail: 'Terms appear transparent with fair electricity, refundable deposit, and zero brokerage.'
      });
      tips.push(`"Request a signed digital rent receipt and take timestamped room photos on move-in day."`);
    } else {
      tips.push(`"Do not transfer token money before inspecting the room, Wi-Fi speed, and sample meal in person."`);
    }

    score = Math.max(12, Math.min(98, score));
    const grade = score >= 80 ? 'Transparent' : score >= 55 ? 'Caution Advised' : 'High Risk';

    return {
      score,
      grade,
      extractedCosts: {
        baseRent,
        messExtra: messExtra + acFixed,
        electricityRate: elecRate,
        estimatedMonthlyTotal,
        deposit,
        brokerageNote: hasBrokerage ? '1-Month Brokerage Flagged' : '₹0 / Direct Owner'
      },
      flags,
      tips
    };
  }

  // =========================================================================
  // 4. AI CONVERSATIONAL COPILOT WITH EXPLAINABLE MATCH %
  // =========================================================================
  function runLocalCopilot(query) {
    const q = String(query || '').trim();
    const lower = q.toLowerCase();
    const props = getProperties();

    if (/why.*(om\s*sai|ganga\s*kutir|neharpar|flagged|risky)/i.test(lower)) {
      const target = props.find(p =>
        (lower.includes('om sai') && p.title.toLowerCase().includes('om sai')) ||
        (lower.includes('ganga') && p.title.toLowerCase().includes('ganga')) ||
        (lower.includes('neharpar') && p.title.toLowerCase().includes('neharpar'))
      ) || props.find(p => p.reviewStatus === 'unverified');

      if (target) {
        const cost = getTrueCost(target);
        const audit = auditListingPrice(target, props);
        return {
          summary: `**${target.title}** is flagged (${audit.label}) because its advertised base rent (**₹${target.price.toLocaleString('en-IN')}/mo**) excludes extra monthly costs or lacks meter verification. Real monthly cost is **₹${cost.monthlyTotal.toLocaleString('en-IN')}/mo**.`,
          recommendations: [{
            property: target,
            cost,
            matchPercent: 48,
            reason: `${audit.label} • True Cost ₹${cost.monthlyTotal.toLocaleString('en-IN')}/mo vs Base ₹${target.price.toLocaleString('en-IN')}`
          }]
        };
      }
    }

    const wantsGirls = /\bgirl|female|women|ladki/i.test(lower);
    const wantsBoys = /\bboy|male|men|ladka/i.test(lower);
    const wantsAC = /\bac\b|air\s*condition/i.test(lower);
    const wantsFood = /\bfood|mess|meal|tiffin/i.test(lower);
    const wantsNoCurfew = /no\s*(?:gate\s*)?curfew|24\/7|without\s*curfew|late\s*entry/i.test(lower);
    const wantsSafe = /safe|safest|verified|warden|biometric/i.test(lower);

    const budgetMatch = lower.match(/(?:under|below|less\s*than|max|within|<=)\s*₹?\s*(\d{4,5})/);
    const maxBudget = budgetMatch ? Number(budgetMatch[1]) : null;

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

    const ranked = props.map(p => {
      const cost = getTrueCost(p);
      const amenities = (p.amenities || []).join(' ').toLowerCase();
      const rules = String(p.rules || '').toLowerCase();
      const rooms = (p.roomTypes || []).join(' ').toLowerCase();
      let score = 45;
      const reasons = [];

      if (wantsGirls) {
        if (p.gender === 'girls') { score += 22; reasons.push('Girls-only PG'); }
        else if (p.gender === 'unisex') { score += 6; }
        else { score -= 50; }
      }
      if (wantsBoys) {
        if (p.gender === 'boys') { score += 22; reasons.push('Boys PG'); }
        else if (p.gender === 'unisex') { score += 6; }
        else { score -= 50; }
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
          score += 20;
          reasons.push(p.distanceToCollege || 'Near selected campus');
        } else {
          score -= 22;
        }
      }

      if (maxBudget !== null) {
        if (p.price <= maxBudget) {
          score += 14;
          reasons.push(`Base ₹${p.price.toLocaleString('en-IN')} under ₹${maxBudget.toLocaleString('en-IN')}`);
        } else {
          score -= 25;
        }
      }

      if (wantsAC) {
        if (amenities.includes('air conditioner') || rooms.includes('(ac')) {
          score += 10;
          reasons.push('AC Room');
        } else {
          score -= 18;
        }
      }

      if (wantsFood && (amenities.includes('meals') || Number(p.messCharge) === 0)) {
        score += 10;
        reasons.push('Food/Mess Included');
      }

      if (wantsNoCurfew) {
        if (rules.includes('no curfew') || rules.includes('24/7')) {
          score += 38;
          reasons.push('24/7 Biometric Access (No Curfew)');
        } else {
          score -= 30;
        }
      }

      if (wantsSafe) {
        if (isVerified(p)) {
          score += 14;
          reasons.push(amenities.includes('biometric') ? 'Verified + Biometric/Warden' : 'ID & Property Verified');
        } else {
          score -= 25;
        }
      }

      if (isVerified(p)) score += 6;
      const matchPercent = Math.max(42, Math.min(99, Math.round(score + (p.rating || 4.0))));

      if (reasons.length === 0) {
        reasons.push(`True cost ₹${cost.monthlyTotal.toLocaleString('en-IN')}/mo • ${p.distanceToCollege}`);
      }

      return {
        property: p,
        cost,
        matchPercent,
        score: matchPercent,
        reason: reasons.slice(0, 2).join(' • ')
      };
    })
      .sort((a, b) => b.score - a.score)
      .slice(0, 3);

    let summary = `Top ${ranked.length} AI-matched PGs ranked by explainable match score and true monthly cost:`;
    if (wantsNoCurfew) {
      summary = 'These accommodations offer **24/7 biometric access with no gate curfew**:';
    } else if (wantsGirls && wantsSafe) {
      summary = 'Top **verified & safest Girls PGs** near Manav Rachna & Sharda / KCC Road:';
    } else if (maxBudget) {
      summary = `Best verified matches **under ₹${maxBudget.toLocaleString('en-IN')}/mo** base rent:`;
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
  // 5. AI ROOMMATE & EXPENSE-SPLIT FINDER (property-details.html)
  // =========================================================================
  function renderRoommateFinder(containerEl, property) {
    if (!containerEl || !property) return;

    const isGreaterNoida = String(property.id || '').startsWith('rd-kcc-') || String(property.address || '').toLowerCase().includes('greater noida');
    const campusLabel = isGreaterNoida ? 'KCC ITM / Sharda' : 'YMCA / Manav Rachna';

    const candidates = [
      {
        name: property.gender === 'girls' ? 'Sneha Nair' : 'Aryan Deshmukh',
        course: `${campusLabel} • B.Tech CSE 2nd Yr`,
        habits: { schedule: 'night', vibe: 'quiet', diet: 'veg', clean: 'neat' },
        bio: 'Prefers quiet coding/study hours after 10 PM, keeps desk organized.'
      },
      {
        name: property.gender === 'girls' ? 'Priya Kulkarni' : 'Devansh Tiwari',
        course: `${campusLabel} • B.Tech ECE 1st Yr`,
        habits: { schedule: 'early', vibe: 'quiet', diet: 'flexible', clean: 'neat' },
        bio: 'Morning gym & classes routine, respects shared washroom & AC schedules.'
      },
      {
        name: property.gender === 'girls' ? 'Ritika Joshi' : 'Harshvardhan Rao',
        course: `${campusLabel} • BBA 2nd Yr`,
        habits: { schedule: 'night', vibe: 'social', diet: 'flexible', clean: 'relaxed' },
        bio: 'Friendly, splits weekend snacks & groceries, flexible with guests in lounge.'
      }
    ];

    const state = {
      schedule: 'night',
      vibe: 'quiet',
      diet: 'veg',
      clean: 'neat',
      splitCount: (property.roomTypes || []).join(' ').toLowerCase().includes('triple') ? 3 : 2
    };

    const cost = getTrueCost(property);

    function draw() {
      const perPersonMonthly = Math.round(cost.monthlyTotal / state.splitCount);
      const perPersonDeposit = Math.round(cost.deposit / state.splitCount);

      const matched = candidates.map(c => {
        let pts = 0;
        if (c.habits.schedule === state.schedule) pts += 30;
        if (c.habits.vibe === state.vibe) pts += 30;
        if (c.habits.diet === state.diet) pts += 20;
        if (c.habits.clean === state.clean) pts += 20;
        return { ...c, compat: Math.max(58, Math.min(98, pts + 12)) };
      }).sort((a, b) => b.compat - a.compat);

      const pillBtn = (group, val, label) => `
        <button type="button" class="rm-habit-btn ${state[group] === val ? 'active' : ''}" data-rm-group="${group}" data-rm-val="${val}">
          ${label}
        </button>
      `;

      containerEl.innerHTML = `
        <section class="details-card roommate-ai-card" id="ai-roommate-finder" aria-labelledby="rm-finder-title">
          <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:0.75rem; margin-bottom:0.85rem;">
            <div>
              <h3 id="rm-finder-title" style="margin:0; font-size:1.2rem; font-weight:800; color:var(--brand-neutral);">
                🤝 Find Compatible Roommate &amp; Expense Split
              </h3>
              <p style="margin:0.2rem 0 0; font-size:0.82rem; color:var(--text-secondary);">
                Toggle your study/sleep habits to match with students interested in ${escapeHtml(property.title)}.
              </p>
            </div>
            <div class="rm-split-toggle">
              <button type="button" class="rm-habit-btn ${state.splitCount === 2 ? 'active' : ''}" data-rm-split="2">2-Sharing Split</button>
              <button type="button" class="rm-habit-btn ${state.splitCount === 3 ? 'active' : ''}" data-rm-split="3">3-Sharing Split</button>
            </div>
          </div>

          <div class="rm-habits-grid">
            <div>
              <span class="rm-habit-label">Sleep / Study Schedule</span>
              <div class="rm-habit-pills">
                ${pillBtn('schedule', 'night', '🌙 Night Owl')}
                ${pillBtn('schedule', 'early', '☀️ Early Bird')}
              </div>
            </div>
            <div>
              <span class="rm-habit-label">Room Vibe</span>
              <div class="rm-habit-pills">
                ${pillBtn('vibe', 'quiet', '📚 Quiet Study')}
                ${pillBtn('vibe', 'social', '💬 Social')}
              </div>
            </div>
            <div>
              <span class="rm-habit-label">Food Preference</span>
              <div class="rm-habit-pills">
                ${pillBtn('diet', 'veg', '🥗 Veg Only')}
                ${pillBtn('diet', 'flexible', '🍽️ Flexible')}
              </div>
            </div>
            <div>
              <span class="rm-habit-label">Cleanliness</span>
              <div class="rm-habit-pills">
                ${pillBtn('clean', 'neat', '✨ Neat Freak')}
                ${pillBtn('clean', 'relaxed', '🛋️ Relaxed')}
              </div>
            </div>
          </div>

          <div class="rm-split-summary">
            <div>
              <div style="font-size:0.75rem; font-weight:700; text-transform:uppercase; color:var(--brand-secondary);">AI Per-Person Monthly Split (${state.splitCount} Roommates)</div>
              <div style="font-size:1.35rem; font-weight:800; color:var(--brand-neutral);">
                ₹${perPersonMonthly.toLocaleString('en-IN')} <span style="font-size:0.82rem; font-weight:600; color:var(--text-secondary);">/person/mo</span>
              </div>
            </div>
            <div style="font-size:0.8rem; color:var(--text-secondary);">
              Deposit Split: <strong>₹${perPersonDeposit.toLocaleString('en-IN')}</strong>/person • Full PG True Cost: ₹${cost.monthlyTotal.toLocaleString('en-IN')}/mo
            </div>
          </div>

          <div class="rm-matches-grid">
            ${matched.map(m => `
              <div class="rm-profile-card">
                <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:0.5rem;">
                  <div>
                    <strong style="font-size:0.92rem; color:var(--brand-neutral);">${escapeHtml(m.name)}</strong>
                    <div style="font-size:0.75rem; color:var(--text-secondary);">${escapeHtml(m.course)}</div>
                  </div>
                  <span class="ai-match-badge">${m.compat}% Match</span>
                </div>
                <p style="font-size:0.78rem; color:var(--text-primary); margin:0.45rem 0 0;">${escapeHtml(m.bio)}</p>
              </div>
            `).join('')}
          </div>
        </section>
      `;

      containerEl.querySelectorAll('[data-rm-group]').forEach(btn => {
        btn.addEventListener('click', () => {
          state[btn.dataset.rmGroup] = btn.dataset.rmVal;
          draw();
        });
      });

      containerEl.querySelectorAll('[data-rm-split]').forEach(btn => {
        btn.addEventListener('click', () => {
          state.splitCount = Number(btn.dataset.rmSplit) || 2;
          draw();
        });
      });
    }

    draw();
  }

  // =========================================================================
  // 6. FLOATING AI COPILOT UI + CLAUSE ANALYZER MODAL INJECTION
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

        <form id="rd-ai-form" class="rd-ai-form" style="flex-direction:column; gap:0.45rem;">
          <div style="display:flex; gap:0.45rem;">
            <input type="text" id="rd-ai-input" class="form-control" placeholder="Ask about budget, college, AC, curfew..." autocomplete="off" />
            <button type="submit" class="btn btn-primary btn-sm">Ask</button>
          </div>
          <label class="rd-consent-label" style="font-size:0.7rem;">
            <input type="checkbox" id="rd-ai-consent" required />
            <span>I agree to the <a href="privacy-policy.html" target="_blank">Privacy Policy</a> &amp; <a href="terms.html" target="_blank">Terms</a>. Queries run locally in your browser (unless a Gemini key is saved).</span>
          </label>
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
              <span class="ai-match-badge" style="font-size:0.68rem;">${rec.matchPercent || 88}% Match</span>
            </div>
            <div class="rd-ai-rec-meta">
              True ₹${rec.cost.monthlyTotal.toLocaleString('en-IN')}/mo • Base ₹${p.price.toLocaleString('en-IN')} • ${escapeHtml(p.distanceToCollege || p.address)}
            </div>
            <div class="rd-ai-reason-badge ${flagged ? 'flagged' : ''}">
              ${flagged ? '⚠️' : '✨'} ${escapeHtml(rec.reason)}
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
      const consent = document.getElementById('rd-ai-consent');
      if (consent && !consent.checked) {
        window.RentDirectUI?.showToast?.('Please agree to the Privacy Policy and Terms & Conditions first.', 'danger');
        consent.focus();
        return;
      }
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
      <div class="admin-modal-card" style="max-width: 720px; width: 95%;" role="dialog" aria-modal="true" aria-labelledby="rd-clause-title">
        <div class="admin-modal-head">
          <div>
            <h3 id="rd-clause-title" style="margin:0; font-size:1.15rem; font-weight:800;">🛡️ Scan Broker Message / Rules with AI</h3>
            <p style="margin:0.2rem 0 0; font-size:0.82rem; color:var(--text-secondary);">Paste any PG WhatsApp quote or rule list to extract true cost, hidden traps &amp; smart negotiation questions.</p>
          </div>
          <button type="button" id="rd-clause-close" class="btn btn-ghost btn-sm" aria-label="Close analyzer">✕</button>
        </div>

        <div style="padding: 1.25rem;">
          <div style="display:flex; gap:0.5rem; flex-wrap:wrap; margin-bottom:0.75rem;">
            <button type="button" class="btn btn-outline btn-sm" id="rd-sample-suspicious">🚩 Sample: Suspicious Broker Quote</button>
            <button type="button" class="btn btn-outline btn-sm" id="rd-sample-fair">✅ Sample: Transparent Direct-Owner Terms</button>
          </div>

          <textarea id="rd-clause-input" class="form-control" rows="4" placeholder="Paste raw PG WhatsApp message, rule list, or broker quote here..."></textarea>

          <div class="rd-consent-box" style="margin-top:0.65rem; padding:0.65rem 0.8rem;">
            <label class="rd-consent-label" style="font-size:0.76rem;">
              <input type="checkbox" id="rd-clause-consent" />
              <span>I agree to the <a href="privacy-policy.html" target="_blank">Privacy Policy</a> and <a href="terms.html" target="_blank">Terms &amp; Conditions</a>. Pasted text is analyzed locally in your browser.</span>
            </label>
          </div>

          <div style="margin-top:0.75rem; display:flex; justify-content:flex-end;">
            <button type="button" id="rd-clause-run" class="btn btn-primary">✨ Analyze with AI</button>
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
      const ec = res.extractedCosts || {};

      output.innerHTML = `
        <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(220px, 1fr)); gap:0.85rem; margin-bottom:1rem;">
          <!-- Safety Score Card -->
          <div style="background:${bg}; border:1px solid ${color}33; border-radius:12px; padding:0.95rem;">
            <div style="font-size:0.74rem; font-weight:700; text-transform:uppercase; color:${color};">Safety Score</div>
            <div style="font-size:1.7rem; font-weight:800; color:${color}; margin:0.15rem 0;">${res.score} / 100 <span style="font-size:0.9rem;">(${res.grade})</span></div>
            <div style="background:#e2e8f0; height:8px; border-radius:999px; overflow:hidden;">
              <div style="width:${res.score}%; height:100%; background:${color};"></div>
            </div>
          </div>

          <!-- Extracted True Cost JSON Card -->
          <div style="background:#f8fafc; border:1px solid var(--border-color); border-radius:12px; padding:0.95rem; font-size:0.8rem;">
            <div style="font-size:0.74rem; font-weight:700; text-transform:uppercase; color:var(--brand-primary); margin-bottom:0.35rem;">Extracted True Cost</div>
            <div>Base Rent: <strong>${ec.baseRent ? `₹${ec.baseRent.toLocaleString('en-IN')}/mo` : 'Not stated'}</strong></div>
            <div>Extra Mess/AC: <strong>₹${(ec.messExtra || 0).toLocaleString('en-IN')}/mo</strong> • Elec: <strong>${ec.electricityRate ? `₹${ec.electricityRate}/unit` : 'Unstated'}</strong></div>
            <div>Est. Monthly Total: <strong style="color:${color};">${ec.estimatedMonthlyTotal ? `₹${ec.estimatedMonthlyTotal.toLocaleString('en-IN')}/mo` : 'N/A'}</strong></div>
            <div>Brokerage: <strong>${escapeHtml(ec.brokerageNote)}</strong></div>
          </div>
        </div>

        <div style="margin-bottom:1rem;">
          <h4 style="font-size:0.9rem; font-weight:800; margin-bottom:0.5rem; color:var(--brand-neutral);">Detected Hidden Traps</h4>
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
          <h4 style="font-size:0.9rem; font-weight:800; margin-bottom:0.5rem; color:var(--brand-neutral);">💡 Smart Questions to Ask the Owner</h4>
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
    runBtn.addEventListener('click', () => {
      const consent = document.getElementById('rd-clause-consent');
      if (consent && !consent.checked) {
        window.RentDirectUI?.showToast?.('Please agree to the Privacy Policy and Terms & Conditions first.', 'danger');
        consent.focus();
        return;
      }
      renderAnalysis(textarea.value);
    });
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
    auditListingPrice,
    computeWeightedMatches,
    renderRoommateFinder,
    openClauseAnalyzer
  };
})();
