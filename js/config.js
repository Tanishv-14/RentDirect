/**
 * RentDirect - Frontend Configuration
 * Easily connect to your teammate's Flask Backend or toggle Mock Mode.
 */
const CONFIG = {
  // Toggle this to false once your teammate's Flask server is running!
  // When false, the frontend will call your teammate's REST API.
  // When true, it uses realistic local mock data so you can demo without a server.
  USE_MOCK_DATA: true,

  // Teammate's Flask API base URL
  API_BASE_URL: 'http://127.0.0.1:5000/api',

  TRUE_COST: {
    messCharge: 2500,
    maintenanceCharge: 500,
    utilitiesBase: 700,
    applianceMonthly: {
      ac: 1400,
      geyser: 350,
      cooler: 250
    },
    commuteMonthly: {
      walk: 0,
      autoMetro: 1800
    }
  },

  // Partner Colleges supported on RentDirect (Greater Noida & Faridabad)
  COLLEGES: [
    // Greater Noida Campuses (Knowledge Park II & III)
    {
      id: 'kcc',
      name: 'KCC Institute of Technology & Management (KCC ITM)',
      shortName: 'KCC ITM',
      location: 'Knowledge Park III, Greater Noida',
      latitude: 28.4744,
      longitude: 77.4820,
      landmark: 'Knowledge Park III',
      pgCount: 48,
      featured: true
    },
    {
      id: 'sharda',
      name: 'Sharda University',
      shortName: 'Sharda Univ.',
      location: 'Knowledge Park III, Greater Noida',
      latitude: 28.4727,
      longitude: 77.4820,
      landmark: 'Knowledge Park III',
      pgCount: 40,
      featured: true
    },
    {
      id: 'galgotias',
      name: 'Galgotias University / College (GCET)',
      shortName: 'Galgotias (GCET)',
      location: 'Knowledge Park II, Greater Noida',
      latitude: 28.4567,
      longitude: 77.4978,
      landmark: 'Knowledge Park II',
      pgCount: 28,
      featured: false
    },
    {
      id: 'gl-bajaj',
      name: 'GL Bajaj Institute of Technology & Management',
      shortName: 'GL Bajaj',
      location: 'Knowledge Park III, Greater Noida',
      latitude: 28.4720,
      longitude: 77.4883,
      landmark: 'Knowledge Park III',
      pgCount: 32,
      featured: true
    },
    {
      id: 'niet',
      name: 'NIET (Noida Institute of Engineering & Technology)',
      shortName: 'NIET',
      location: 'Knowledge Park II, Greater Noida',
      latitude: 28.4629,
      longitude: 77.4907,
      landmark: 'Knowledge Park II',
      pgCount: 24,
      featured: false
    },
    {
      id: 'iimt',
      name: 'IIMT College of Engineering',
      shortName: 'IIMT College',
      location: 'Knowledge Park III, Greater Noida',
      latitude: 28.4695,
      longitude: 77.4862,
      landmark: 'Knowledge Park III',
      pgCount: 20,
      featured: false
    },
    // Faridabad Campuses
    {
      id: 'ymca',
      name: 'J.C. Bose University of Science & Technology (YMCA)',
      shortName: 'JC Bose YMCA',
      location: 'Sector 6, Mathura Road, Faridabad',
      latitude: 28.3675,
      longitude: 77.3158,
      landmark: 'Escorts Mujesar Metro',
      pgCount: 42,
      featured: true
    },
    {
      id: 'mriirs',
      name: 'Manav Rachna International Institute (MRIIRS & MRU)',
      shortName: 'Manav Rachna',
      location: 'Sector 43, Aravalli Hills, Surajkund Road, Faridabad',
      latitude: 28.4496,
      longitude: 77.2851,
      landmark: 'Aravalli Hills, Surajkund Road',
      pgCount: 55,
      featured: true
    },
    {
      id: 'lingayas',
      name: "Lingaya's Vidyapeeth",
      shortName: "Lingaya's",
      location: 'Nachauli, Old Faridabad–Jasana Road, Faridabad',
      latitude: 28.4148,
      longitude: 77.3822,
      landmark: 'Greater Faridabad (Neharpar)',
      pgCount: 22,
      featured: true
    },
    {
      id: 'echelon',
      name: 'Echelon Institute of Technology (EIT)',
      shortName: 'Echelon Tech (EIT)',
      location: 'Kabulpur, Kheri-Manjhawali Road, Faridabad',
      latitude: 28.3742,
      longitude: 77.4255,
      landmark: 'Neharpar Phase 2',
      pgCount: 18,
      featured: false
    },
    {
      id: 'acem',
      name: 'Aravali College of Engineering & Management (ACEM)',
      shortName: 'Aravali College (ACEM)',
      location: 'Jasana, Tigaon Road, Greater Faridabad',
      latitude: 28.3995,
      longitude: 77.3885,
      landmark: 'Jasana, Greater Faridabad',
      pgCount: 16,
      featured: false
    },
    {
      id: 'davim',
      name: 'DAV Institute of Management (DAVIM) & Pt. JLN Govt. College',
      shortName: 'DAVIM / Pt. JLN',
      location: 'NH-3, NIT Faridabad / Sector 16A',
      latitude: 28.3924,
      longitude: 77.3052,
      landmark: 'NIT Faridabad / Sector 16A',
      pgCount: 30,
      featured: false
    }
  ],

  // Common PG Amenities for filters and listing forms
  AMENITIES: [
    'Wi-Fi',
    '3 Times Meals',
    'Air Conditioner (AC)',
    'Attached Washroom',
    'Power Backup',
    'RO Water',
    'Washing Machine',
    'CCTV Security',
    'Biometric Entry',
    'Study Table'
  ]
};

// Export to window object for zero-build vanilla JS access
window.RENTDIRECT_CONFIG = CONFIG;
