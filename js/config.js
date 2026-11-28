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

  // Greater Noida Colleges supported on RentDirect (centered near Knowledge Park III)
  COLLEGES: [
    {
      id: 'kcc',
      name: 'KCC Institute of Technology & Management',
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
      location: 'Plot 32-34, Knowledge Park III, Greater Noida',
      latitude: 28.4729,
      longitude: 77.4840,
      landmark: 'Near KCC / Sharda Road',
      pgCount: 40,
      featured: true
    },
    {
      id: 'gl-bajaj',
      name: 'G.L. Bajaj Institute of Technology',
      shortName: 'G.L. Bajaj',
      location: 'Plot 2, Knowledge Park III, Greater Noida',
      latitude: 28.4712,
      longitude: 77.4892,
      landmark: 'Knowledge Park III',
      pgCount: 32,
      featured: true
    },
    {
      id: 'galgotias',
      name: 'Galgotias College of Engineering',
      shortName: 'Galgotias',
      location: 'Plot 1, Knowledge Park II, Greater Noida',
      latitude: 28.4665,
      longitude: 77.4988,
      landmark: 'Near Knowledge Park II Metro',
      pgCount: 28,
      featured: false
    },
    {
      id: 'niet',
      name: 'NIET (Noida Institute of Engineering)',
      shortName: 'NIET',
      location: 'Plot 19, Knowledge Park II, Greater Noida',
      latitude: 28.4628,
      longitude: 77.4907,
      landmark: 'Knowledge Park II',
      pgCount: 24,
      featured: false
    },
    {
      id: 'iilm',
      name: 'IILM University, Greater Noida',
      shortName: 'IILM Univ.',
      location: 'Knowledge Park II, Greater Noida',
      latitude: 28.4695,
      longitude: 77.4875,
      landmark: 'Near Pari Chowk Link',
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
