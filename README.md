# RentDirect — Transparent Student PG & Hostel Discovery

> **Zero-brokerage, AI-assisted student housing discovery with True Monthly Cost transparency, 360° Virtual Room Tours, and DPDP-aware minor safeguards across Greater Noida & Faridabad.**

🌐 **Live Demo:** [https://tanishv-14.github.io/RentDirect/](https://tanishv-14.github.io/RentDirect/)  
🏆 **Built for:** *13th Protocol AI Hackathon 2026* — **Team DOOM**

---

## 👥 Team DOOM

| Role | Focus Area |
| :--- | :--- |
| **Product & Frontend Architecture** | Glassmorphic responsive UI, True-Cost Calculator, Comparison Drawer, Shortlist, Visit Scheduler & PWA |
| **AI & Data Engineering** | `js/ai-engine.js` (AI Copilot, Clause Red-Flag Scanner, Price-Outlier Audit, Roommate Split Finder) |
| **Maps, 360° Tours & Media** | Leaflet campus proximity maps, Pannellum 2.5.6 WebGL 360° room tours, Review photo/video uploads |
| **Backend & Compliance** | Flask REST API (`app.py`), RBAC verification queue, DPDP Act 2023 consent & Under-18 safeguards |

---

## 🎯 The Problem

Every semester, thousands of students relocating to **Greater Noida** (Knowledge Park II/III, Alpha 1/2, Pari Chowk) and **Faridabad** (Sector 43, Sector 7/10, NIT, Neharpar) face:
1. **Hidden PG Charges:** Low advertised base rents (`₹7,200/mo`) that exclude compulsory mess (`+₹2,200/mo`), inflated sub-meter electricity (`₹12–14/unit`), or surprise setup fees.
2. **Fake or Outdated Photos:** Generic stock images and unverified broker quotes leading to wasted physical visits and lost time/auto fares.
3. **Blind Relocation & Deposit Traps:** Non-refundable token money, undisclosed curfews, and long lock-in penalties—especially risky for first-year and under-18 students.

---

## ✨ Key Features

- **✨ RentDirect AI Copilot:** Floating conversational advisor across all pages that parses campus, budget, gender, AC, food, and curfew constraints to return ranked PGs with an **Explainable AI Match %** and 1-line reasoning.
- **💸 True Monthly Cost Calculator & Smart Sliders:** Exposes **Base Rent + Mess + Maintenance + Estimated Electricity/Appliances + Commute** alongside **Initial Move-In Expense (Month 1 + Deposit)**.
- **🛡️ AI WhatsApp & Clause Red-Flag Scanner:** Paste any raw broker quote or rule list (or test 1-click sample quotes) to extract a **Safety Score (0–100)**, **Extracted True Cost**, **Detected Hidden Traps**, and **Smart Questions to Ask the Owner**.
- **🤖 AI Listing Anomaly & Price-Outlier Audit:** Benchmarks every PG against local neighborhood averages (`Verified Value`, `Fair Market Price`, or `Price Anomaly: Mess/AC Excluded`).
- **🤝 AI Roommate & Expense-Split Finder:** Toggle sleep/study, diet, and cleanliness habits to view compatible roommate matches and per-person monthly + deposit splits.
- **🌐 Pannellum 360° Virtual Room Tours:** Interactive WebGL 360° panoramas with room-to-room switching (**Bedroom**, **Washroom**, **Dining**, **Common Area**) directly from listing cards and property pages.
- **📸 Student Reviews with Photo/Video Proof:** Pre-loaded sample reviews plus an interactive upload form (`FileReader` + `URL.createObjectURL`) with a full-screen media lightbox and live card rating sync.
- **👨‍👩‍👧 Parent-Ready Tools & Shortlist:** **Parent Safety Snapshot** strip, **Share with Parents on WhatsApp** (`wa.me/?text=...`), **Copy Summary**, **Saved Shortlist Drawer**, and **Schedule a Visit** booking modal (**My Visits**).
- **⚖️ DPDP Act 2023 & Accessibility Compliance:** Dedicated Privacy, Terms, Cookie, and Refund Policy pages, first-visit storage consent banner, mandatory **Under-18 Parental Consent** flows, `:focus-visible` keyboard navigation, and `Escape` key modal dismissal.
- **📱 Installable PWA (`manifest.json` + `sw.js`):** Works cleanly on `360px`–`768px` mobile screens with offline fallback banners and `Retry` buttons.

---

## 🛠️ Tech Stack

| Layer | Technology |
| :--- | :--- |
| **Frontend** | Vanilla HTML5, CSS3 (Glassmorphic 3-Colour Design System), Modular ES6 JavaScript |
| **Maps & Geolocation** | Leaflet.js + OpenStreetMap / Esri World Street Map tiles (`js/maps.js`) |
| **360° Virtual Tours** | Pannellum 2.5.6 WebGL Panorama Viewer (`js/tour-360.js`) |
| **AI Intelligence** | Built-in Client-Side NLP & Scoring Engine (`js/ai-engine.js`) + Optional Gemini API Key |
| **Client Persistence & PWA** | `localStorage`, `sessionStorage`, `manifest.json`, Network-First Service Worker (`sw.js`) |
| **Optional Backend** | Python Flask REST API (`app.py`) + JSON datastore (`backend_data.json`) |
| **Hosting** | GitHub Pages ([https://tanishv-14.github.io/RentDirect/](https://tanishv-14.github.io/RentDirect/)) |

---

## 🚀 Local Setup

### 1. Frontend Only (Static Mode — Matches GitHub Pages)
```bash
git clone https://github.com/Tanishv-14/RentDirect.git
cd RentDirect
python -m http.server 8000
```
Open **[http://localhost:8000](http://localhost:8000)** in your browser.

### 2. Optional Python Flask Backend
```bash
pip install flask flask-cors
python app.py
```
This starts the local REST API at **`http://127.0.0.1:5000`**. To connect the frontend to Flask instead of static mock mode, set `USE_MOCK_DATA: false` in [`js/config.js`](file:///c:/Users/HP/Downloads/RentDirect/js/config.js).

---

## 🌐 How PG Owners Add a 360° Tour

In **Step 5** of [`owner-register.html`](file:///c:/Users/HP/Downloads/RentDirect/owner-register.html):
1. Capture 2:1 equirectangular panorama photos (ideally `4096×2048`) for **Bedroom**, **Washroom**, **Dining**, or **Common Area**.
2. Host the photos on an `https://` URL that allows cross-origin (`CORS`) loading.
3. Paste the direct `https://` URLs into the optional **360° Virtual Tour Photos** inputs and click **Preview 360° Tour** before publishing.

---

## ⚠️ Demo Data vs. Production Backend Note

- **Demo / Illustrative Mode (`USE_MOCK_DATA = true`):** On GitHub Pages, RentDirect runs 100% client-side. Pre-loaded listings, sample demo reviews, illustrative Unsplash room photos, and sample indoor 360° panoramas (`Demo tour: sample panoramas, not photos of this PG`) are provided for hackathon evaluation. User-submitted listings, reviews, shortlists, and visit bookings are stored locally in the browser's `localStorage` / `sessionStorage`.
- **Production Plan:** Replace `localStorage` persistence with PostgreSQL/Firestore + object storage (S3/Cloudinary with signed uploads), server-side OTP/KYC verification for PG owners, and physical campus inspection workflows via the Flask/REST backend (`app.py`).
