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
      id: 'mriirs',
      name: 'Manav Rachna (MRIIRS / MRU)',
      shortName: 'Manav Rachna',
      location: 'Sector 43, Surajkund Road, Faridabad',
      latitude: 28.4508,
      longitude: 77.2794,
      landmark: 'Near Aravali Hills',
      pgCount: 42,
      featured: true
    },
    {
      id: 'ymca',
      name: 'J.C. Bose UST (YMCA)',
      shortName: 'JC Bose YMCA',
      location: 'Sector 6, Mathura Road, Faridabad',
      latitude: 28.3674,
      longitude: 77.3167,
      landmark: 'Escorts Mujesar Metro Station',
      pgCount: 38,
      featured: true
    },
    {
      id: 'lingayas',
      name: "Lingaya's Vidyapeeth",
      shortName: "Lingaya's",
      location: 'Nachauli, Jasana Road, Faridabad',
      latitude: 28.4080,
      longitude: 77.3820,
      landmark: 'Old Faridabad Zone',
      pgCount: 24,
      featured: true
    },
    {
      id: 'echelon',
      name: 'Echelon Institute of Technology',
      shortName: 'Echelon Tech',
      location: 'Kabulpur, Kheri-Manjhawali Road, Faridabad',
      latitude: 28.3370,
      longitude: 77.3930,
      landmark: 'Greater Faridabad',
      pgCount: 16,
      featured: false
    },
    {
      id: 'alfalah',
      name: 'Al-Falah University',
      shortName: 'Al-Falah',
      location: 'Dhauj, Faridabad',
      latitude: 28.2670,
      longitude: 77.2780,
      landmark: 'Sohna Road link',
      pgCount: 12,
      featured: false
    },
    {
      id: 'davim',
      name: 'DAV Institute of Management',
      shortName: 'DAVIM',
      location: 'NH-3, NIT Faridabad',
      latitude: 28.3950,
      longitude: 77.2970,
      landmark: 'Near BK Chowk',
      pgCount: 19,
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
