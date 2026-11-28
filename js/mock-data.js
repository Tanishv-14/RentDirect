/**
 * RentDirect - Mock Data for Greater Noida & Faridabad Student Accommodations
 * Covers KCC ITM / Knowledge Park (Greater Noida) & Manav Rachna / YMCA / Lingaya's (Faridabad).
 */
const MOCK_PROPERTIES = [
  {
    "id": "rd-kcc-01",
    "title": "KCC Scholar's Residency",
    "collegeId": "kcc",
    "collegeName": "KCC Institute of Technology & Management",
    "distanceToCollege": "0.3 km (4 min walk to KCC ITM)",
    "latitude": 28.4738,
    "longitude": 77.4832,
    "gender": "boys",
    "roomTypes": [
      "Double Sharing (AC)"
    ],
    "price": 8500,
    "priceMax": 11500,
    "securityDeposit": 8500,
    "messCharge": 0,
    "maintenanceCharge": 0,
    "utilitiesEstimate": 1200,
    "noticePeriod": "1 Month (3-month min lock-in)",
    "address": "Knowledge Park III (Opposite KCC ITM Gate 2), Greater Noida",
    "images": [
      "https://images.unsplash.com/photo-1555854877-bab0e564b8d5?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1522771739844-6a9f6d5f14af?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1598928506311-c55ded91a20c?auto=format&fit=crop&w=800&q=80"
    ],
    "amenities": [
      "Wi-Fi",
      "3 Times Meals",
      "Air Conditioner (AC)",
      "Attached Washroom",
      "Power Backup",
      "RO Water",
      "Study Table",
      "CCTV Security"
    ],
    "verified": true,
    "verificationStatus": "verified",
    "reviewStatus": "reviewed",
    "price_flag": false,
    "rating": 4.8,
    "reviewsCount": 38,
    "owner": {
      "name": "Ramesh Chawla",
      "phone": "+91 98101 23456",
      "email": "ramesh@rentdirect.com",
      "verified": true
    },
    "description": "Owner ID & Property Verified. Located opposite KCC ITM Gate 2 (4 min walk). Base rent ₹8,500/mo (Confirmed) includes Food/Mess (4 meals/day). Electricity ₹10/unit (~₹1,200/mo est.), Security Deposit ₹8,500 (Refundable), One-time Maintenance ₹1,000.",
    "rules": "10:30 PM gate curfew, 3-month minimum lock-in, no brokerage."
  },
  {
    "id": "rd-kcc-02",
    "title": "Triveni Girls PG & Hostel",
    "collegeId": "kcc",
    "collegeName": "KCC Institute of Technology & Management",
    "distanceToCollege": "0.6 km (8 min walk to KCC ITM)",
    "latitude": 28.4765,
    "longitude": 77.4805,
    "gender": "girls",
    "roomTypes": [
      "Double Sharing (AC + Attached Washroom)"
    ],
    "price": 9500,
    "priceMax": 13500,
    "securityDeposit": 9500,
    "messCharge": 0,
    "maintenanceCharge": 0,
    "utilitiesEstimate": 1400,
    "noticePeriod": "1 Month",
    "address": "Knowledge Park III (Near Sharda / KCC Road), Greater Noida",
    "images": [
      "https://images.unsplash.com/photo-1540518614846-7ede433c4ef0?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1512918728675-ed5a9ecdebfd?auto=format&fit=crop&w=800&q=80"
    ],
    "amenities": [
      "Wi-Fi",
      "3 Times Meals",
      "Air Conditioner (AC)",
      "Attached Washroom",
      "Biometric Entry",
      "CCTV Security",
      "Power Backup",
      "Washing Machine"
    ],
    "verified": true,
    "verificationStatus": "verified",
    "reviewStatus": "reviewed",
    "price_flag": false,
    "rating": 4.9,
    "reviewsCount": 44,
    "owner": {
      "name": "Sunita Mehra (Warden on-site)",
      "phone": "+91 98188 76543",
      "email": "triveni.girls@rentdirect.com",
      "verified": true
    },
    "description": "Owner ID & Property Verified. Safe girls residency near Sharda / KCC Road (8 min walk to KCC ITM). Double sharing AC room with attached washroom. Food/Mess, Biometric & Wi-Fi included. Electricity ₹11/unit (~₹1,400/mo est.), Security Deposit ₹9,500 (Refundable).",
    "rules": "9:30 PM gate curfew, female warden on-site, parents allowed in visitor lounge."
  },
  {
    "id": "rd-kcc-03",
    "title": "Aashiyana Student Co-Living",
    "collegeId": "kcc",
    "collegeName": "KCC Institute of Technology & Management",
    "distanceToCollege": "1.6 km (6 min e-rickshaw to KCC ITM)",
    "latitude": 28.4682,
    "longitude": 77.491,
    "gender": "unisex",
    "roomTypes": [
      "Single Private Room (AC)"
    ],
    "price": 12500,
    "priceMax": 15500,
    "securityDeposit": 12500,
    "messCharge": 2500,
    "maintenanceCharge": 0,
    "utilitiesEstimate": 1800,
    "noticePeriod": "1 Month (6-month lock-in)",
    "address": "Knowledge Park II (Near Metro Station), Greater Noida",
    "images": [
      "https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?auto=format&fit=crop&w=800&q=80"
    ],
    "amenities": [
      "Wi-Fi",
      "Air Conditioner (AC)",
      "Attached Washroom",
      "Biometric Entry",
      "Power Backup",
      "Washing Machine",
      "RO Water",
      "CCTV Security"
    ],
    "verified": true,
    "verificationStatus": "verified",
    "reviewStatus": "reviewed",
    "price_flag": false,
    "rating": 4.7,
    "reviewsCount": 27,
    "owner": {
      "name": "Vikram Batra",
      "phone": "+91 99990 11223",
      "email": "aashiyana.coliving@rentdirect.com",
      "verified": true
    },
    "description": "Verified + Zero Brokerage. Modern single private AC rooms near Knowledge Park II Metro Station (6 min e-rickshaw to KCC ITM). Electricity ₹12/unit (~₹1,800/mo est.), Food/Mess Optional (+₹2,500/mo), Security Deposit ₹12,500, Setup/Documentation ₹1,500.",
    "rules": "24/7 biometric access (no curfew), 6-month lock-in, 1-month notice period."
  },
  {
    "id": "rd-kcc-04",
    "title": "Ganga Kutir Boys PG",
    "collegeId": "kcc",
    "collegeName": "KCC Institute of Technology & Management",
    "distanceToCollege": "2.4 km (10 min auto to KCC ITM)",
    "latitude": 28.4812,
    "longitude": 77.5015,
    "gender": "boys",
    "roomTypes": [
      "Triple Sharing (Non-AC / Cooler)"
    ],
    "price": 6000,
    "priceMax": 7500,
    "securityDeposit": 6000,
    "messCharge": 0,
    "maintenanceCharge": 400,
    "utilitiesEstimate": 600,
    "noticePeriod": "1 Month",
    "address": "Jagat Farm, Gamma 1, Greater Noida",
    "images": [
      "https://images.unsplash.com/photo-1595526114035-0d45ed16cfbf?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1586023492125-27b2c045efd7?auto=format&fit=crop&w=800&q=80"
    ],
    "amenities": [
      "Wi-Fi",
      "3 Times Meals",
      "RO Water",
      "Study Table"
    ],
    "verified": false,
    "verificationStatus": "pending",
    "reviewStatus": "unverified",
    "price_flag": false,
    "rating": 4.1,
    "reviewsCount": 16,
    "owner": {
      "name": "Kuldeep Rawat",
      "phone": "+91 97110 54321",
      "email": "ganga.kutir@example.com",
      "verified": false
    },
    "description": "Flagged: Unverified Electricity Sub-Meter. Triple sharing Non-AC / Cooler room in Jagat Farm, Gamma 1. Base rent ₹6,000/mo (Confirmed) includes Food/Mess (3 meals). Electricity ₹9/unit (~₹600/mo est.), Laundry ₹400/mo optional, Security Deposit ₹6,000.",
    "rules": "11:00 PM curfew, 1-month notice period, direct owner listing."
  },
  {
    "id": "rd-kcc-05",
    "title": "Saraswati Niwas Girls Residency",
    "collegeId": "kcc",
    "collegeName": "KCC Institute of Technology & Management",
    "distanceToCollege": "2.8 km (12 min auto to KCC ITM)",
    "latitude": 28.4755,
    "longitude": 77.5082,
    "gender": "girls",
    "roomTypes": [
      "Double Sharing (AC)"
    ],
    "price": 8800,
    "priceMax": 11500,
    "securityDeposit": 8800,
    "messCharge": 0,
    "maintenanceCharge": 300,
    "utilitiesEstimate": 1100,
    "noticePeriod": "1 Month (3-month lock-in)",
    "address": "Alpha 1 Commercial Belt, Greater Noida",
    "images": [
      "https://images.unsplash.com/photo-1598928506311-c55ded91a20c?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1555854877-bab0e564b8d5?auto=format&fit=crop&w=800&q=80"
    ],
    "amenities": [
      "Wi-Fi",
      "3 Times Meals",
      "Air Conditioner (AC)",
      "Attached Washroom",
      "Power Backup",
      "CCTV Security",
      "RO Water"
    ],
    "verified": true,
    "verificationStatus": "verified",
    "reviewStatus": "reviewed",
    "price_flag": false,
    "rating": 4.7,
    "reviewsCount": 31,
    "owner": {
      "name": "Neeta Arora",
      "phone": "+91 98115 88990",
      "email": "saraswati.niwas@rentdirect.com",
      "verified": true
    },
    "description": "Owner ID & Property Verified. Double sharing AC room in Alpha 1 Commercial Belt (12 min auto to KCC ITM). Food/Mess included, Power Backup ₹300/mo confirmed, Electricity ₹10/unit (~₹1,100/mo est.), Security Deposit ₹8,800.",
    "rules": "10:00 PM curfew, CCTV + guard, 3-month lock-in."
  },
  {
    "id": "rd-kcc-06",
    "title": "GreenView Budget PG",
    "collegeId": "kcc",
    "collegeName": "KCC Institute of Technology & Management",
    "distanceToCollege": "0.5 km (6 min walk to KCC ITM)",
    "latitude": 28.4721,
    "longitude": 77.4795,
    "gender": "boys",
    "roomTypes": [
      "Double Sharing (Non-AC)"
    ],
    "price": 6800,
    "priceMax": 8500,
    "securityDeposit": 5000,
    "messCharge": 0,
    "maintenanceCharge": 0,
    "utilitiesEstimate": 750,
    "noticePeriod": "1 Month",
    "address": "Knowledge Park III (Behind ITM Block), Greater Noida",
    "images": [
      "https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?auto=format&fit=crop&w=800&q=80"
    ],
    "amenities": [
      "Wi-Fi",
      "3 Times Meals",
      "Power Backup",
      "RO Water",
      "Study Table",
      "CCTV Security"
    ],
    "verified": true,
    "verificationStatus": "verified",
    "reviewStatus": "reviewed",
    "price_flag": false,
    "rating": 4.6,
    "reviewsCount": 23,
    "owner": {
      "name": "Anand Singh",
      "phone": "+91 98730 44556",
      "email": "greenview.pg@rentdirect.com",
      "verified": true
    },
    "description": "Owner ID & Property Verified. Budget-friendly boys PG behind KCC ITM Block (6 min walk). Double sharing Non-AC with Food/Mess included, Zero Maintenance Fee, Electricity ₹10/unit (~₹750/mo est.), Security Deposit ₹5,000.",
    "rules": "10:30 PM curfew, study table + high-speed Wi-Fi included."
  },
  {
    "id": "rd-kcc-07",
    "title": "Royal Comforts Student PG",
    "collegeId": "kcc",
    "collegeName": "KCC Institute of Technology & Management",
    "distanceToCollege": "3.2 km (12 min auto to KCC ITM)",
    "latitude": 28.4648,
    "longitude": 77.5065,
    "gender": "unisex",
    "roomTypes": [
      "Double Sharing (AC + Balcony)"
    ],
    "price": 10200,
    "priceMax": 14000,
    "securityDeposit": 10200,
    "messCharge": 0,
    "maintenanceCharge": 0,
    "utilitiesEstimate": 1500,
    "noticePeriod": "1 Month (2-month lock-in)",
    "address": "Pari Chowk / NRI City Road, Greater Noida",
    "images": [
      "https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1512918728675-ed5a9ecdebfd?auto=format&fit=crop&w=800&q=80"
    ],
    "amenities": [
      "Wi-Fi",
      "3 Times Meals",
      "Air Conditioner (AC)",
      "Attached Washroom",
      "Power Backup",
      "Washing Machine",
      "CCTV Security",
      "Biometric Entry"
    ],
    "verified": true,
    "verificationStatus": "verified",
    "reviewStatus": "reviewed",
    "price_flag": false,
    "rating": 4.8,
    "reviewsCount": 35,
    "owner": {
      "name": "Harish Verma",
      "phone": "+91 98109 77889",
      "email": "royal.comforts@rentdirect.com",
      "verified": true
    },
    "description": "Verified + Move-In Checklist Ready. Co-Ed PG with separate wings on Pari Chowk / NRI City Road. Double sharing AC + Balcony, Food/Mess, Gym & Housekeeping included. Electricity ₹11/unit (~₹1,500/mo est.), Security Deposit ₹10,200.",
    "rules": "11:00 PM curfew, 2-month lock-in, digital rent receipt."
  },
  {
    "id": "rd-kcc-08",
    "title": "Om Sai PG House",
    "collegeId": "kcc",
    "collegeName": "KCC Institute of Technology & Management",
    "distanceToCollege": "3.5 km (15 min auto to KCC ITM)",
    "latitude": 28.484,
    "longitude": 77.5145,
    "gender": "boys",
    "roomTypes": [
      "Triple Sharing (AC)"
    ],
    "price": 7200,
    "priceMax": 9500,
    "securityDeposit": 7200,
    "messCharge": 2200,
    "maintenanceCharge": 0,
    "utilitiesEstimate": 1300,
    "noticePeriod": "1 Month",
    "address": "Alpha 2, Sector Market, Greater Noida",
    "images": [
      "https://images.unsplash.com/photo-1586023492125-27b2c045efd7?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1595526114035-0d45ed16cfbf?auto=format&fit=crop&w=800&q=80"
    ],
    "amenities": [
      "Wi-Fi",
      "Air Conditioner (AC)",
      "Power Backup",
      "RO Water"
    ],
    "verified": false,
    "verificationStatus": "pending",
    "reviewStatus": "unverified",
    "price_flag": false,
    "rating": 4,
    "reviewsCount": 14,
    "owner": {
      "name": "Mahesh Gupta",
      "phone": "+91 98114 55667",
      "email": "omsai.pg@example.com",
      "verified": false
    },
    "description": "Flagged: Mess Extra (Looks Cheap Upfront). Triple sharing AC in Alpha 2 Sector Market. Base rent ₹7,200/mo excludes Food/Mess (+₹2,200/mo extra) & Electricity ₹12/unit (~₹1,300/mo est.). Security Deposit ₹7,200, Brokerage ₹0.",
    "rules": "10:30 PM curfew, 1-month notice period."
  },
  {
    "id": "rd-mriirs-01",
    "title": "Aravali Heights Student Living",
    "collegeId": "mriirs",
    "collegeName": "Manav Rachna (MRIIRS / MRU)",
    "distanceToCollege": "350m from MRIIRS Gate 2",
    "latitude": 28.4517,
    "longitude": 77.2802,
    "gender": "boys",
    "roomTypes": [
      "Single",
      "Double Sharing",
      "Triple Sharing"
    ],
    "price": 7500,
    "priceMax": 13000,
    "securityDeposit": 7500,
    "address": "Plot 82, Sector 43, Surajkund Road, Faridabad",
    "images": [
      "https://images.unsplash.com/photo-1555854877-bab0e564b8d5?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1522771739844-6a9f6d5f14af?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1598928506311-c55ded91a20c?auto=format&fit=crop&w=800&q=80"
    ],
    "amenities": [
      "Wi-Fi",
      "3 Times Meals",
      "Air Conditioner (AC)",
      "Attached Washroom",
      "Power Backup",
      "RO Water",
      "Study Table",
      "CCTV Security"
    ],
    "verified": true,
    "rating": 4.8,
    "reviewsCount": 34,
    "owner": {
      "name": "Ramesh Chawla",
      "phone": "+91 98101 23456",
      "email": "ramesh@rentdirect.com",
      "verified": true
    },
    "description": "Premier student residency specifically tailored for Manav Rachna students. Located just 4 minutes on foot from campus gate. Includes 3 wholesome home-style vegetarian & egg meals, high-speed fiber internet, and dedicated study desks.",
    "rules": "Gate closes at 10:00 PM. Visitors allowed in common reception room only. No smoking on premises."
  },
  {
    "id": "rd-mriirs-02",
    "title": "Saraswati Girls Executive PG",
    "collegeId": "mriirs",
    "collegeName": "Manav Rachna (MRIIRS / MRU)",
    "distanceToCollege": "500m from Manav Rachna Campus",
    "latitude": 28.4535,
    "longitude": 77.2828,
    "gender": "girls",
    "roomTypes": [
      "Single",
      "Double Sharing"
    ],
    "price": 8500,
    "priceMax": 14500,
    "securityDeposit": 8500,
    "address": "H.No 120, Charmwood Village / Sector 43 Link, Faridabad",
    "images": [
      "https://images.unsplash.com/photo-1540518614846-7ede433c4ef0?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1512918728675-ed5a9ecdebfd?auto=format&fit=crop&w=800&q=80"
    ],
    "amenities": [
      "Wi-Fi",
      "3 Times Meals",
      "Air Conditioner (AC)",
      "Attached Washroom",
      "Biometric Entry",
      "CCTV Security",
      "Power Backup",
      "Washing Machine"
    ],
    "verified": true,
    "rating": 4.9,
    "reviewsCount": 42,
    "owner": {
      "name": "Sunita Mehra (Warden on-site)",
      "phone": "+91 98188 76543",
      "email": "saraswati.girls.pg@example.com",
      "verified": true
    },
    "description": "Safe, premium girls student accommodation with 24/7 female warden presence and biometric access. Hygienic North & South Indian meals prepared fresh in-house. Close proximity to Manav Rachna main campus.",
    "rules": "Entry timing 9:30 PM. Prior leave intimation to warden required for outstation travel."
  },
  {
    "id": "rd-ymca-01",
    "title": "Metro View Co-Living Hub",
    "collegeId": "ymca",
    "collegeName": "J.C. Bose UST (YMCA)",
    "distanceToCollege": "600m from JC Bose YMCA Gate",
    "latitude": 28.3696,
    "longitude": 77.3214,
    "gender": "boys",
    "roomTypes": [
      "Double Sharing",
      "Triple Sharing"
    ],
    "price": 6000,
    "priceMax": 9500,
    "securityDeposit": 6000,
    "address": "Street 4, Sector 7 near Escorts Metro, Faridabad",
    "images": [
      "https://images.unsplash.com/photo-1595526114035-0d45ed16cfbf?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1586023492125-27b2c045efd7?auto=format&fit=crop&w=800&q=80"
    ],
    "amenities": [
      "Wi-Fi",
      "3 Times Meals",
      "Air Conditioner (AC)",
      "Attached Washroom",
      "Power Backup",
      "RO Water",
      "Study Table"
    ],
    "verified": true,
    "rating": 4.6,
    "reviewsCount": 29,
    "owner": {
      "name": "Kuldeep Rawat",
      "phone": "+91 97110 54321",
      "email": "kuldeep.metro@example.com",
      "verified": true
    },
    "description": "Budget-friendly, highly popular PG among JC Bose (YMCA) engineering students. Quick walking distance to Escorts Mujesar Metro station and the college main gate. Unlimited fast Wi-Fi and power backup for late-night study sessions.",
    "rules": "No loud music after 11 PM. Cleanliness in shared spaces expected."
  },
  {
    "id": "rd-mriirs-03",
    "title": "Greenfields Scholar Residency",
    "collegeId": "mriirs",
    "collegeName": "Manav Rachna (MRIIRS / MRU)",
    "distanceToCollege": "1.2 km from MRIIRS (Free Shuttle Available)",
    "latitude": 28.4592,
    "longitude": 77.2707,
    "gender": "unisex",
    "roomTypes": [
      "Single",
      "Double Sharing"
    ],
    "price": 9000,
    "priceMax": 16000,
    "securityDeposit": 9000,
    "address": "Block B, Greenfields Colony, Near Surajkund, Faridabad",
    "images": [
      "https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?auto=format&fit=crop&w=800&q=80"
    ],
    "amenities": [
      "Wi-Fi",
      "3 Times Meals",
      "Air Conditioner (AC)",
      "Attached Washroom",
      "Power Backup",
      "Washing Machine",
      "RO Water",
      "CCTV Security"
    ],
    "verified": true,
    "rating": 4.7,
    "reviewsCount": 18,
    "owner": {
      "name": "Vikram Batra",
      "phone": "+91 99990 11223",
      "email": "vikram.batra@example.com",
      "verified": true
    },
    "description": "Modern studio and sharing rooms in a peaceful, lush green colony adjacent to Manav Rachna. Includes morning and evening shuttle drops to campus. Fully serviced with daily housekeeping.",
    "rules": "Late entry allowed with student ID registration. Separate wings for boys and girls."
  },
  {
    "id": "rd-lingayas-01",
    "title": "Nachauli Campus Haven PG",
    "collegeId": "lingayas",
    "collegeName": "Lingaya's Vidyapeeth",
    "distanceToCollege": "400m from Lingayas Main Gate",
    "latitude": 28.4096,
    "longitude": 77.3855,
    "gender": "boys",
    "roomTypes": [
      "Single",
      "Double Sharing",
      "Triple Sharing"
    ],
    "price": 5500,
    "priceMax": 8500,
    "securityDeposit": 5500,
    "address": "Main Jasana Road, Nachauli, Faridabad",
    "images": [
      "https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?auto=format&fit=crop&w=800&q=80"
    ],
    "amenities": [
      "Wi-Fi",
      "3 Times Meals",
      "Attached Washroom",
      "Power Backup",
      "RO Water",
      "Study Table"
    ],
    "verified": true,
    "rating": 4.5,
    "reviewsCount": 15,
    "owner": {
      "name": "Anand Singh",
      "phone": "+91 98730 44556",
      "email": "anand.haven@example.com",
      "verified": true
    },
    "description": "The closest student accommodation to Lingayas Vidyapeeth campus. Ideal for tech and management students looking for an affordable, hassle-free stay with all meals included.",
    "rules": "Quiet hours after 10:30 PM. Keep rooms and common corridor tidy."
  },
  {
    "id": "rd-davim-01",
    "title": "NIT Prime Student Hostel",
    "collegeId": "davim",
    "collegeName": "DAV Institute of Management",
    "distanceToCollege": "700m from DAVIM Campus",
    "latitude": 28.3975,
    "longitude": 77.3025,
    "gender": "girls",
    "roomTypes": [
      "Double Sharing",
      "Triple Sharing"
    ],
    "price": 6500,
    "priceMax": 10500,
    "securityDeposit": 6500,
    "address": "Near BK Chowk, NH-3, NIT Faridabad",
    "images": [
      "https://images.unsplash.com/photo-1598928506311-c55ded91a20c?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1555854877-bab0e564b8d5?auto=format&fit=crop&w=800&q=80"
    ],
    "amenities": [
      "Wi-Fi",
      "3 Times Meals",
      "Air Conditioner (AC)",
      "Attached Washroom",
      "CCTV Security",
      "RO Water"
    ],
    "verified": true,
    "rating": 4.6,
    "reviewsCount": 22,
    "owner": {
      "name": "Neeta Arora",
      "phone": "+91 98115 88990",
      "email": "neeta.davim@example.com",
      "verified": true
    },
    "description": "Safe girls accommodation in central NIT Faridabad. Walkable from DAV Institute, markets, and metro connection. Balanced nutritional home food provided 3 times a day.",
    "rules": "Gate closes at 9:00 PM. Visitors allowed in lounge only."
  }
];

// Provide stored properties or fallback to default mock array
function getLocalProperties() {
  const custom = localStorage.getItem('rentdirect_custom_properties');
  if (custom) {
    try {
      const parsed = JSON.parse(custom);
      return [...parsed, ...MOCK_PROPERTIES];
    } catch (e) {
      console.warn('Failed to parse local stored properties', e);
    }
  }
  return MOCK_PROPERTIES;
}

window.RENTDIRECT_MOCK = {
  properties: getLocalProperties(),
  saveCustomProperty: function(property) {
    const existing = JSON.parse(localStorage.getItem('rentdirect_custom_properties') || '[]');
    existing.unshift(property);
    localStorage.setItem('rentdirect_custom_properties', JSON.stringify(existing));
    window.RENTDIRECT_MOCK.properties = getLocalProperties();
  },
  updatePropertyStatus: function(propertyId, verified, status) {
    const existing = JSON.parse(localStorage.getItem('rentdirect_custom_properties') || '[]');
    const index = existing.findIndex(p => p.id === propertyId);
    if (index !== -1) {
      existing[index].verified = verified;
      existing[index].verificationStatus = status;
      localStorage.setItem('rentdirect_custom_properties', JSON.stringify(existing));
    }
    const mockItem = MOCK_PROPERTIES.find(p => p.id === propertyId);
    if (mockItem) {
      mockItem.verified = verified;
      mockItem.verificationStatus = status;
    }
    window.RENTDIRECT_MOCK.properties = getLocalProperties();
  }
};
