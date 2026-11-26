/**
 * Urban Flow - Shared Data Store & State Management
 * Handles mock database, user sessions, preset city data,
 * route graph algorithms, live incidents, signal timings, ML predictions,
 * and road emission / AQI estimates.
 */

const UrbanFlowData = (() => {
  // Key names for LocalStorage
  const STORAGE_KEYS = {
    USER: 'uf_current_user',
    INCIDENTS: 'uf_incidents',
    SIGNALS: 'uf_signals',
    ACTIVE_EMERGENCY: 'uf_emergency',
    EMERGENCY_REQUESTS: 'uf_emergency_requests',
    SELECTED_CITY: 'uf_selected_city',
    LAST_ROUTE_QUERY: 'uf_last_route_query',
    TOAST_FLAG: 'uf_show_login_toast',
    LOGIN_HISTORY: 'uf_login_history'
  };

  /**
   * Staff directory. Access level is derived from WHO signs in — it is never
   * offered as a choice on the login screen. Anyone not listed here signs in
   * as a regular commuter.
   */
 const ROLE_DIRECTORY = [
  {
    role: 'admin',
    roleTitle: 'System Administrator',
    displayName: 'Shruti',
    accessLevel: 'Full Root Admin',
    permissions: 'Complete infrastructure access, user management, ML model retraining',
    aliases: ['shruti', 'shruti admin']
  },
  {
    role: 'traffic_manager',
    roleTitle: 'Traffic Manager',
    displayName: 'Traffic Manager',
    accessLevel: 'Traffic Control',
    permissions: 'Traffic signal management, incident verification, emergency corridor control',
    aliases: ['traffic manager', 'traffic_manager', 'manager']
  }
];

  // Everyone else
  const COMMUTER_PROFILE = {
    role: 'user',
    roleTitle: 'Commuter / Driver',
    accessLevel: 'Standard User',
    permissions: 'Route planning, traffic map viewing, incident reporting'
  };

  /**
   * The three access levels a person can sign in as. The role picked on the
   * login form is what defines the session's access type — the directory above
   * only supplies the display name for people it knows.
   */
  const ROLE_PROFILES = {
    user: {
      role: COMMUTER_PROFILE.role,
      roleTitle: COMMUTER_PROFILE.roleTitle,
      accessLevel: COMMUTER_PROFILE.accessLevel,
      permissions: COMMUTER_PROFILE.permissions
    }
  };

  ROLE_DIRECTORY.forEach(person => {
    if (ROLE_PROFILES[person.role]) return;
    ROLE_PROFILES[person.role] = {
      role: person.role,
      roleTitle: person.roleTitle,
      accessLevel: person.accessLevel,
      permissions: person.permissions
    };
  });

  // Comprehensive Landmarks & Places for Instant Autocomplete Suggestions
  const LANDMARKS = [
    // Patiala Landmarks
    { name: 'Thapar University Main Gate, Patiala', category: 'Campus', icon: '🏫', city: 'patiala', coords: [30.3544, 76.3688] },
    { name: 'Thapar University Hostel Block J, Patiala', category: 'Campus', icon: '🏫', city: 'patiala', coords: [30.3557, 76.3675] },
    { name: 'Patiala Bus Stand, Near Railway Road', category: 'Transit', icon: '🚌', city: 'patiala', coords: [30.3298, 76.3980] },
    { name: 'Patiala Railway Station, Station Rd', category: 'Transit', icon: '🚆', city: 'patiala', coords: [30.3313, 76.4010] },
    { name: 'Phase 7 Chowk, Urban Estate, Patiala', category: 'Intersection', icon: '🚦', city: 'patiala', coords: [30.3475, 76.3750] },
    { name: 'Rajindra Hospital & Medical College, Patiala', category: 'Hospital', icon: '🏥', city: 'patiala', coords: [30.3390, 76.3860] },
    { name: 'Leela Bhawan Market, Patiala', category: 'Commercial', icon: '🛍️', city: 'patiala', coords: [30.3355, 76.3915] },
    { name: 'Model Town Main Market, Patiala', category: 'Commercial', icon: '🛍️', city: 'patiala', coords: [30.3280, 76.3830] },
    { name: 'Baradari Gardens, Patiala', category: 'Park', icon: '🌳', city: 'patiala', coords: [30.3460, 76.3940] },
    { name: 'Punjabi University Campus, Patiala', category: 'Campus', icon: '🏫', city: 'patiala', coords: [30.3580, 76.3910] },
    { name: 'Bypass Road Exit 2, Patiala', category: 'Highway', icon: '🛣️', city: 'patiala', coords: [30.3412, 76.3815] },
    { name: 'Fountain Chowk, Lower Mall Rd, Patiala', category: 'Intersection', icon: '🚦', city: 'patiala', coords: [30.3370, 76.3945] },
    { name: 'Omaxe Mall, Mall Road, Patiala', category: 'Shopping', icon: '🏬', city: 'patiala', coords: [30.3330, 76.3970] },
    { name: 'Modi College Chowk, Patiala', category: 'Intersection', icon: '🚦', city: 'patiala', coords: [30.3255, 76.3890] },
    { name: 'Urban Estate Phase 2 Market, Patiala', category: 'Residential', icon: '🏘️', city: 'patiala', coords: [30.3500, 76.3800] },

    // Chandigarh Landmarks
    { name: 'Sector 17 Plaza, Chandigarh', category: 'Commercial', icon: '🛍️', city: 'chandigarh', coords: [30.7410, 76.7828] },
    { name: 'Elante Mall, Industrial Area Phase 1, Chandigarh', category: 'Shopping', icon: '🏬', city: 'chandigarh', coords: [30.7046, 76.8014] },
    { name: 'PGI Hospital (PGIMER), Sector 12, Chandigarh', category: 'Hospital', icon: '🏥', city: 'chandigarh', coords: [30.7649, 76.7761] },
    { name: 'Sukhna Lake Promenade, Chandigarh', category: 'Tourist', icon: '⛵', city: 'chandigarh', coords: [30.7424, 76.8188] },
    { name: 'ISBT Sector 43 Bus Terminus, Chandigarh', category: 'Transit', icon: '🚌', city: 'chandigarh', coords: [30.7194, 76.7690] },
    { name: 'ISBT Sector 17 Bus Stand, Chandigarh', category: 'Transit', icon: '🚌', city: 'chandigarh', coords: [30.7420, 76.7847] },
    { name: 'Panjab University (PU) Campus, Chandigarh', category: 'Campus', icon: '🏫', city: 'chandigarh', coords: [30.7596, 76.7660] },
    { name: 'Tribune Chowk, Chandigarh', category: 'Intersection', icon: '🚦', city: 'chandigarh', coords: [30.7280, 76.7730] },

    // Delhi NCR Landmarks
    { name: 'Connaught Place (Inner Circle), New Delhi', category: 'Commercial', icon: '🏛️', city: 'delhi', coords: [28.6315, 77.2167] },
    { name: 'Indira Gandhi International Airport (T3), Delhi', category: 'Airport', icon: '✈️', city: 'delhi', coords: [28.5562, 77.1000] },
    { name: 'New Delhi Railway Station (Paharganj Side)', category: 'Transit', icon: '🚆', city: 'delhi', coords: [28.6435, 77.2197] },
    { name: 'AIIMS Hospital, Ansari Nagar, New Delhi', category: 'Hospital', icon: '🏥', city: 'delhi', coords: [28.5672, 77.2100] },
    { name: 'India Gate, Rajpath, New Delhi', category: 'Monument', icon: '🏛️', city: 'delhi', coords: [28.6129, 77.2295] },
    { name: 'Cyber Hub, DLF Phase 2, Gurugram', category: 'IT Park', icon: '🏢', city: 'delhi', coords: [28.4950, 77.0890] },
    { name: 'Dhaula Kuan Intersection, Ring Road, Delhi', category: 'Intersection', icon: '🚦', city: 'delhi', coords: [28.5921, 77.1622] },
    { name: 'Kashmere Gate ISBT, Delhi', category: 'Transit', icon: '🚌', city: 'delhi', coords: [28.6675, 77.2280] },

    // Ludhiana & Amritsar Landmarks
    { name: 'Clock Tower (Ghanta Ghar), Ludhiana', category: 'Landmark', icon: '🕰️', city: 'ludhiana', coords: [30.9009, 75.8573] },
    { name: 'PAU (Punjab Agricultural University) Gate 2, Ludhiana', category: 'Campus', icon: '🏫', city: 'ludhiana', coords: [30.9059, 75.8074] },
    { name: 'Golden Temple (Harmandir Sahib), Amritsar', category: 'Heritage', icon: '✨', city: 'amritsar', coords: [31.6200, 74.8765] },
    { name: 'Amritsar Junction Railway Station', category: 'Transit', icon: '🚆', city: 'amritsar', coords: [31.6336, 74.8736] },

    // Mumbai & Bangalore Landmarks
    { name: 'Bandra Kurla Complex (BKC), Mumbai', category: 'Business', icon: '💼', city: 'mumbai', coords: [19.0669, 72.8679] },
    { name: 'Chhatrapati Shivaji Maharaj Terminus (CSMT), Mumbai', category: 'Transit', icon: '🚆', city: 'mumbai', coords: [18.9398, 72.8355] },
    { name: 'Marine Drive Promenade, South Mumbai', category: 'Tourist', icon: '🌊', city: 'mumbai', coords: [18.9432, 72.8235] },
    { name: 'Electronic City Phase 1 (Toll Gate), Bengaluru', category: 'Tech Park', icon: '🏢', city: 'bangalore', coords: [12.8452, 77.6602] },
    { name: 'Indiranagar 100ft Road, Bengaluru', category: 'Commercial', icon: '🛍️', city: 'bangalore', coords: [12.9719, 77.6412] },
    { name: 'Kempegowda International Airport, Bengaluru', category: 'Airport', icon: '✈️', city: 'bangalore', coords: [13.1986, 77.7066] }
  ];

  // Preset cities with coordinates and traffic metrics
  const CITIES = {
    'patiala': {
      name: 'Patiala',
      state: 'Punjab',
      fullName: 'Patiala, Punjab',
      lat: 30.3398,
      lon: 76.3869,
      zoom: 13,
      highTrafficRoads: 3,
      avgEta: '18 min',
      mlAccuracy: 87,
      incidentReports: 4,
      fromDefault: 'Thapar University Main Gate, Patiala',
      toDefault: 'Patiala Bus Stand, Near Railway Road'
    },
    'chandigarh': {
      name: 'Chandigarh',
      state: 'UT',
      fullName: 'Chandigarh, Tri-City',
      lat: 30.7333,
      lon: 76.7794,
      zoom: 13,
      highTrafficRoads: 5,
      avgEta: '19 min',
      mlAccuracy: 91,
      incidentReports: 6,
      fromDefault: 'Sector 17 Plaza, Chandigarh',
      toDefault: 'Elante Mall, Industrial Area Phase 1, Chandigarh'
    },
    'delhi': {
      name: 'Delhi',
      state: 'Delhi NCR',
      fullName: 'New Delhi, NCR',
      lat: 28.6139,
      lon: 77.2090,
      zoom: 12,
      highTrafficRoads: 14,
      avgEta: '42 min',
      mlAccuracy: 84,
      incidentReports: 19,
      fromDefault: 'Connaught Place (Inner Circle), New Delhi',
      toDefault: 'Indira Gandhi International Airport (T3), Delhi'
    },
    'ludhiana': {
      name: 'Ludhiana',
      state: 'Punjab',
      fullName: 'Ludhiana, Punjab',
      lat: 30.9010,
      lon: 75.8573,
      zoom: 13,
      highTrafficRoads: 7,
      avgEta: '26 min',
      mlAccuracy: 85,
      incidentReports: 8,
      fromDefault: 'Clock Tower (Ghanta Ghar), Ludhiana',
      toDefault: 'PAU (Punjab Agricultural University) Gate 2, Ludhiana'
    },
    'amritsar': {
      name: 'Amritsar',
      state: 'Punjab',
      fullName: 'Amritsar, Punjab',
      lat: 31.6340,
      lon: 74.8723,
      zoom: 13,
      highTrafficRoads: 4,
      avgEta: '22 min',
      mlAccuracy: 88,
      incidentReports: 5,
      fromDefault: 'Golden Temple (Harmandir Sahib), Amritsar',
      toDefault: 'Amritsar Junction Railway Station'
    },
    'mumbai': {
      name: 'Mumbai',
      state: 'Maharashtra',
      fullName: 'Mumbai, Maharashtra',
      lat: 19.0760,
      lon: 72.8777,
      zoom: 12,
      highTrafficRoads: 18,
      avgEta: '52 min',
      mlAccuracy: 81,
      incidentReports: 28,
      fromDefault: 'Bandra Kurla Complex (BKC), Mumbai',
      toDefault: 'Chhatrapati Shivaji Maharaj Terminus (CSMT), Mumbai'
    },
    'bangalore': {
      name: 'Bangalore',
      state: 'Karnataka',
      fullName: 'Bengaluru, Karnataka',
      lat: 12.9716,
      lon: 77.5946,
      zoom: 12,
      highTrafficRoads: 16,
      avgEta: '48 min',
      mlAccuracy: 83,
      incidentReports: 22,
      fromDefault: 'Indiranagar 100ft Road, Bengaluru',
      toDefault: 'Electronic City Phase 1 (Toll Gate), Bengaluru'
    }
  };

  // "bengaluru" and "bangalore" both point to the same city.
  // Non-enumerable so the city dropdown does not show Bengaluru twice.
  Object.defineProperty(CITIES, 'bengaluru', { value: CITIES.bangalore, enumerable: false });

  // Every landmark also exposes lat / lon (some pages read these instead of coords)
  LANDMARKS.forEach(l => {
    if (Array.isArray(l.coords)) {
      l.lat = l.coords[0];
      l.lon = l.coords[1];
    }
    if (!l.type) l.type = l.category;
  });

  // ============================================================
  // ROAD POLLUTION ZONES (traffic volume per road segment)
  // ============================================================
  const ROAD_POLLUTION_ZONES = [
    { id: 'pz_1', road: 'NH-44 Pan-India Corridor', city: 'patiala', lat: 30.3510, lon: 76.3680, vehiclesPerHr: 1720, lengthKm: 3.4 },
    { id: 'pz_2', road: 'Road C (Main Bypass Highway)', city: 'patiala', lat: 30.3398, lon: 76.3869, vehiclesPerHr: 1480, lengthKm: 2.8 },
    { id: 'pz_3', road: 'Phase 7 Interchange Chowk', city: 'patiala', lat: 30.3285, lon: 76.4012, vehiclesPerHr: 1240, lengthKm: 1.9 },
    { id: 'pz_4', road: 'Leela Bhawan Market Junction', city: 'patiala', lat: 30.3342, lon: 76.3921, vehiclesPerHr: 960, lengthKm: 1.5 },
    { id: 'pz_5', road: 'Lower Mall Road', city: 'patiala', lat: 30.3210, lon: 76.3845, vehiclesPerHr: 680, lengthKm: 2.1 },
    { id: 'pz_6', road: 'Urban Estate Phase 2', city: 'patiala', lat: 30.3465, lon: 76.4180, vehiclesPerHr: 420, lengthKm: 1.6 },
    { id: 'pz_7', road: 'Sector 17 Madhya Marg', city: 'chandigarh', lat: 30.7415, lon: 76.7827, vehiclesPerHr: 1380, lengthKm: 2.6 },
    { id: 'pz_8', road: 'Connaught Place Outer Circle', city: 'delhi', lat: 28.6315, lon: 77.2167, vehiclesPerHr: 1850, lengthKm: 3.1 },
    { id: 'pz_9', road: 'Bandra Kurla Complex Arterial', city: 'mumbai', lat: 19.0653, lon: 72.8687, vehiclesPerHr: 1790, lengthKm: 2.9 },
    { id: 'pz_10', road: 'MG Road Central Corridor', city: 'bengaluru', lat: 12.9756, lon: 77.6066, vehiclesPerHr: 1620, lengthKm: 2.5 }
  ];

  // ============================================================
  // EMISSION & AIR QUALITY ENGINE (CPCB National AQI + ARAI)
  // ============================================================
  window.UrbanFlowEmissions = {
    FLEET_CO2_G_PER_KM: 142,
    FLEET_NOX_G_PER_KM: 0.48,
    FLEET_PM25_G_PER_KM: 0.065,

    getCongestionMultiplier(vehiclesPerHour) {
      if (vehiclesPerHour > 1500) return 1.75;
      if (vehiclesPerHour > 1000) return 1.48;
      if (vehiclesPerHour > 500)  return 1.22;
      return 1.0;
    },

    getAqiCategory(aqi) {
      if (aqi <= 50)  return { label: 'Good', color: '#10B981', badgeBg: 'rgba(16, 185, 129, 0.2)' };
      if (aqi <= 100) return { label: 'Satisfactory', color: '#34D399', badgeBg: 'rgba(52, 211, 153, 0.2)' };
      if (aqi <= 200) return { label: 'Moderate', color: '#F59E0B', badgeBg: 'rgba(245, 158, 11, 0.2)' };
      if (aqi <= 300) return { label: 'Poor (Hotspot)', color: '#F97316', badgeBg: 'rgba(249, 115, 22, 0.22)' };
      if (aqi <= 400) return { label: 'Very Poor (Hotspot)', color: '#EF4444', badgeBg: 'rgba(239, 68, 68, 0.22)' };
      return { label: 'Severe (Hotspot)', color: '#DC2626', badgeBg: 'rgba(220, 38, 38, 0.28)' };
    },

    estimateSegmentEmissions(vehiclesPerHour, lengthKm = 1.8) {
      const mult = this.getCongestionMultiplier(vehiclesPerHour);
      const co2KgHr = +((vehiclesPerHour * lengthKm * this.FLEET_CO2_G_PER_KM * mult) / 1000).toFixed(2);
      const noxGHr  = +(vehiclesPerHour * lengthKm * this.FLEET_NOX_G_PER_KM * mult).toFixed(1);
      const pm25GHr = +(vehiclesPerHour * lengthKm * this.FLEET_PM25_G_PER_KM * mult).toFixed(1);

      const aqi = Math.min(500, Math.round(68 + co2KgHr * 0.34));
      const cat = this.getAqiCategory(aqi);
      const isHotspot = aqi >= 201;

      return {
        co2KgHr,
        noxGHr,
        pm25GHr,
        aqi,
        category: cat.label,
        color: cat.color,
        badgeBg: cat.badgeBg,
        isHotspot
      };
    },

    estimateTripCo2(distanceKm, trafficLevel = 'moderate', vehicleType = 'petrol_car', hotspotPenalty = 0) {
      const baseRates = {
        two_wheeler: 35,
        ev: 72,
        cng_car: 105,
        petrol_car: 155,
        diesel_suv: 210
      };
      const trafficFactor =
        trafficLevel === 'heavy' ? 1.38 :
        trafficLevel === 'moderate' ? 1.15 : 1.0;

      const hotspotFactor = 1 + hotspotPenalty * 0.14;
      const totalGrams = distanceKm * (baseRates[vehicleType] || 155) * trafficFactor * hotspotFactor;
      return +(totalGrams / 1000).toFixed(2);
    },

    getCityPollutionZones(cityKey) {
      const rawKey = (cityKey || 'patiala').toLowerCase();
      const key = rawKey === 'bangalore' ? 'bengaluru' : rawKey;
      const zones = ROAD_POLLUTION_ZONES.filter(z => z.city === key);
      const activeList = zones.length ? zones : ROAD_POLLUTION_ZONES.slice(0, 6);
      return activeList.map(z => ({
        ...z,
        ...this.estimateSegmentEmissions(z.vehiclesPerHr, z.lengthKm)
      }));
    }
  };

  // Emergency dispatch bases (approximate Patiala coordinates for the demo corridor)
  const EMERGENCY_BASES = [
    { name: 'Rajindra Hospital, Patiala', type: 'Hospital Base', icon: '🏥', lat: 30.3340, lon: 76.3820 },
    { name: 'Civil Hospital, Rajpura Road, Patiala', type: 'Hospital Base', icon: '🏥', lat: 30.3452, lon: 76.4012 },
    { name: 'Columbia Asia Hospital, Bhadson Road, Patiala', type: 'Hospital Base', icon: '🏥', lat: 30.3565, lon: 76.3618 },
    { name: 'Fire Station, Sirhind Road, Patiala', type: 'Fire Station', icon: '🚒', lat: 30.3262, lon: 76.4038 },
    { name: 'Police Control Room, Mall Road, Patiala', type: 'Police Base', icon: '🚓', lat: 30.3395, lon: 76.3905 }
  ];

  // Emergency destinations / incident sites
  const EMERGENCY_SITES = [
    { name: 'Phase 7 Industrial Area, Patiala', type: 'Industrial Zone', icon: '🏭', lat: 30.3544, lon: 76.3688 },
    { name: 'Phase 7 Chowk, Urban Estate, Patiala', type: 'Intersection', icon: '🚦', lat: 30.3420, lon: 76.3810 },
    { name: 'Thapar University Main Gate, Patiala', type: 'Campus', icon: '🏫', lat: 30.3548, lon: 76.3660 },
    { name: 'Patiala Bus Stand, Near Railway Road', type: 'Transit Hub', icon: '🚌', lat: 30.3298, lon: 76.3980 },
    { name: 'Leela Bhawan Market, Patiala', type: 'Commercial', icon: '🛍️', lat: 30.3322, lon: 76.3930 },
    { name: 'Bypass Road Exit 2, Patiala', type: 'Highway', icon: '🛣️', lat: 30.3412, lon: 76.3815 },
    { name: 'Fountain Chowk, Lower Mall Rd, Patiala', type: 'Intersection', icon: '🚦', lat: 30.3378, lon: 76.3875 },
    { name: 'Baradari Gardens, Patiala', type: 'Park', icon: '🌳', lat: 30.3430, lon: 76.3960 }
  ];

  // Seed Incidents
  const DEFAULT_INCIDENTS = [
    {
      id: 'INC-101',
      title: 'Accident at Phase 7 Chowk',
      type: 'Accident',
      severity: 'Critical',
      road: 'Phase 7 Chowk / Bypass Junction',
      city: 'Patiala',
      reportedAt: '12 mins ago',
      reportedBy: 'Traffic Patrol 04',
      status: 'Verified',
      description: 'Two-vehicle collision causing lane obstruction. Emergency services dispatched.',
      delayImpact: '+12 min delay'
    },
    {
      id: 'INC-102',
      title: 'Roadwork & Pipe Repair',
      type: 'Roadwork',
      severity: 'Moderate',
      road: 'Lower Mall Road near Baradari',
      city: 'Patiala',
      reportedAt: '35 mins ago',
      reportedBy: 'Municipal Corp',
      status: 'In Progress',
      description: 'Single lane closed for water line maintenance until 6:00 PM.',
      delayImpact: '+6 min delay'
    },
    {
      id: 'INC-103',
      title: 'Vehicle Breakdown on Flyover',
      type: 'Breakdown',
      severity: 'Minor',
      road: 'Bypass Road Exit 3',
      city: 'Patiala',
      reportedAt: '48 mins ago',
      reportedBy: 'Citizen User #218',
      status: 'Reported',
      description: 'Stalled truck on shoulder lane. Recovery crane requested.',
      delayImpact: '+4 min delay'
    },
    {
      id: 'INC-104',
      title: 'Traffic Signal Malfunction',
      type: 'Signal Failure',
      severity: 'Critical',
      road: 'Rajpura Road Junction',
      city: 'Patiala',
      reportedAt: '1 hour ago',
      reportedBy: 'Police Control Room',
      status: 'Verified',
      description: 'Signal stuck on flashing yellow. Manual traffic directing in progress.',
      delayImpact: '+15 min delay'
    }
  ];

  // Smart Signal Data (Figure 5 in PDF)
  const DEFAULT_SIGNALS = {
    intersectionName: 'Phase 7 - Central Interchange',
    cycleLength: 110,
    approaches: {
      north: { direction: 'North', vehicleCount: 800, currentGreen: 45, recommendedGreen: 48, status: 'Heavy', queueLength: '120m' },
      south: { direction: 'South', vehicleCount: 650, currentGreen: 35, recommendedGreen: 37, status: 'Moderate-High', queueLength: '85m' },
      east:  { direction: 'East',  vehicleCount: 200, currentGreen: 15, recommendedGreen: 13, status: 'Low-Moderate', queueLength: '30m' },
      west:  { direction: 'West',  vehicleCount: 150, currentGreen: 15, recommendedGreen: 12, status: 'Low', queueLength: '20m' }
    },
    emergencyPreemption: false,
    emergencyApproach: null
  };

  // Selectable intersections/areas a traffic manager can pick from on the
  // Smart Signal Controller, so it's always clear which area's signal is
  // being configured (instead of one fixed hardcoded intersection). Not
  // every real intersection is a 4-way crossing — `approaches` lists only
  // the directions that actually exist there, so a T-junction (3-way)
  // shows just 3 approaches instead of a forced North/South/East/West.
  const INTERSECTIONS = [
    { id: 'phase7', name: 'Phase 7 Interchange, Urban Estate', cycleLength: 110, approaches: ['north', 'south', 'east', 'west'], vehicles: { north: 800, south: 650, east: 200, west: 150 } },
    { id: 'fountain', name: 'Fountain Chowk, Lower Mall Road', cycleLength: 100, approaches: ['north', 'south', 'east', 'west'], vehicles: { north: 500, south: 480, east: 320, west: 300 } },
    { id: 'modi', name: 'Modi College Chowk (T-Junction)', cycleLength: 85, approaches: ['north', 'east', 'south'], vehicles: { north: 300, east: 600, south: 250 } },
    { id: 'urbanEstate2', name: 'Urban Estate Phase 2 Junction (T-Junction)', cycleLength: 80, approaches: ['north', 'east', 'west'], vehicles: { north: 200, east: 150, west: 140 } },
    { id: 'leelaBhawan', name: 'Leela Bhawan Market Junction', cycleLength: 105, approaches: ['north', 'south', 'east', 'west'], vehicles: { north: 700, south: 300, east: 400, west: 350 } }
  ];

  // ML Predictions Data (Figure 7 in PDF)
  const ML_PREDICTIONS = [
  {
    road: 'Road A (Phase 7 Chowk)',
    current: 'Medium',
    predicted: 'High',
    confidence: '92%',
    trend: 'Increasing (+28%)',
    peakTime: '05:30 PM'
  },
  {
    road: 'Road B (Urban Estate Ring)',
    current: 'Low',
    predicted: 'Medium',
    confidence: '89%',
    trend: 'Slight Rise (+12%)',
    peakTime: '06:00 PM'
  },
  {
    road: 'Road C (Main Bypass)',
    current: 'High',
    predicted: 'Severe',
    confidence: '95%',
    trend: 'Rapid Rise (+45%)',
    peakTime: '05:15 PM'
  },
  {
    road: 'Road D (Mall Road)',
    current: 'Low',
    predicted: 'Low',
    confidence: '88%',
    trend: 'Stable (-2%)',
    peakTime: '07:30 PM'
  }

 
];

function getTimeBasedMLPredictions() {
  const hour = new Date().getHours();

  // Morning peak: 6 AM - 9 AM
  if (hour >= 6 && hour < 9) {
    return [
      { ...ML_PREDICTIONS[0], current: 'High', predicted: 'High', trend: 'Increasing (+25%)' },
      { ...ML_PREDICTIONS[1], current: 'Medium', predicted: 'High', trend: 'Increasing (+18%)' },
      { ...ML_PREDICTIONS[2], current: 'High', predicted: 'Severe', trend: 'Rapid Rise (+40%)' },
      { ...ML_PREDICTIONS[3], current: 'Medium', predicted: 'Medium', trend: 'Slight Rise (+10%)' }
    ];
  }

  // Morning: 9 AM - 12 PM
  if (hour >= 9 && hour < 12) {
    return [
      { ...ML_PREDICTIONS[0], current: 'Medium', predicted: 'Medium', trend: 'Stable (+5%)' },
      { ...ML_PREDICTIONS[1], current: 'Medium', predicted: 'Medium', trend: 'Stable (+4%)' },
      { ...ML_PREDICTIONS[2], current: 'High', predicted: 'High', trend: 'Slight Rise (+12%)' },
      { ...ML_PREDICTIONS[3], current: 'Low', predicted: 'Medium', trend: 'Slight Rise (+8%)' }
    ];
  }

  // Afternoon: 12 PM - 4 PM
  if (hour >= 12 && hour < 16) {
    return [
      { ...ML_PREDICTIONS[0], current: 'Low', predicted: 'Medium', trend: 'Slight Rise (+8%)' },
      { ...ML_PREDICTIONS[1], current: 'Low', predicted: 'Low', trend: 'Stable (-3%)' },
      { ...ML_PREDICTIONS[2], current: 'Medium', predicted: 'High', trend: 'Increasing (+15%)' },
      { ...ML_PREDICTIONS[3], current: 'Low', predicted: 'Low', trend: 'Stable (-5%)' }
    ];
  }

  // Evening peak: 4 PM - 7 PM
  if (hour >= 16 && hour < 19) {
    return [
      { ...ML_PREDICTIONS[0], current: 'High', predicted: 'Severe', trend: 'Rapid Rise (+35%)' },
      { ...ML_PREDICTIONS[1], current: 'Medium', predicted: 'High', trend: 'Increasing (+22%)' },
      { ...ML_PREDICTIONS[2], current: 'High', predicted: 'Severe', trend: 'Rapid Rise (+45%)' },
      { ...ML_PREDICTIONS[3], current: 'Medium', predicted: 'High', trend: 'Increasing (+20%)' }
    ];
  }

  // Evening: 7 PM - 10 PM
  if (hour >= 19 && hour < 22) {
    return [
      { ...ML_PREDICTIONS[0], current: 'Medium', predicted: 'Medium', trend: 'Stable (+3%)' },
      { ...ML_PREDICTIONS[1], current: 'Medium', predicted: 'Medium', trend: 'Slight Rise (+7%)' },
      { ...ML_PREDICTIONS[2], current: 'High', predicted: 'High', trend: 'Slight Rise (+10%)' },
      { ...ML_PREDICTIONS[3], current: 'Medium', predicted: 'Medium', trend: 'Stable (+2%)' }
    ];
  }

  // Night: 10 PM - 6 AM
  return [
    { ...ML_PREDICTIONS[0], current: 'Low', predicted: 'Low', trend: 'Decreasing (-15%)' },
    { ...ML_PREDICTIONS[1], current: 'Low', predicted: 'Low', trend: 'Decreasing (-12%)' },
    { ...ML_PREDICTIONS[2], current: 'Medium', predicted: 'Low', trend: 'Decreasing (-20%)' },
    { ...ML_PREDICTIONS[3], current: 'Low', predicted: 'Low', trend: 'Stable (-5%)' }
  ];
}
function getCurrentMLTime() {
  return new Date().toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true
  });
}

  // NOTE: Per-route path geometry (Fastest / Shortest / Avoid Tolls) is no
  // longer a fixed Thapar-to-Bus-Stand table — route-details.html builds it
  // dynamically from whichever FROM/TO the user actually searched, via
  // findPlaceCoords() below and geocodePlace()/buildDynamicRoutes() in
  // script.js / route-details.html.

  // Session used before anyone has signed in
  const GUEST_SESSION = {
    username: 'guest',
    role: 'user',
    displayName: 'Guest',
    roleTitle: COMMUTER_PROFILE.roleTitle,
    accessLevel: COMMUTER_PROFILE.accessLevel,
    permissions: COMMUTER_PROFILE.permissions,
    email: ''
  };

  // State Helpers
  function getCurrentUser() {
    try {
      const stored = localStorage.getItem(STORAGE_KEYS.USER);
      if (stored) return JSON.parse(stored);
      return Object.assign({}, GUEST_SESSION);
    } catch (e) {
      return Object.assign({}, GUEST_SESSION);
    }
  }

  function setCurrentUser(user) {
    localStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(user));
  }

  function markLoginToast() {
    sessionStorage.setItem(STORAGE_KEYS.TOAST_FLAG, 'true');
  }

  function shouldShowLoginToast() {
    const show = sessionStorage.getItem(STORAGE_KEYS.TOAST_FLAG) === 'true';
    if (show) {
      sessionStorage.removeItem(STORAGE_KEYS.TOAST_FLAG);
    }
    return show;
  }

  function logout() {
    localStorage.removeItem(STORAGE_KEYS.USER);
    window.location.href = 'login.html';
  }

  // 'Agrim.Bhatt' / 'agrim_bhatt' / '  Agrim  Bhatt ' all reduce to 'agrim bhatt'
  function normalizeName(value) {
    return (value || '')
      .trim()
      .toLowerCase()
      .replace(/[._\-]+/g, ' ')
      .replace(/\s+/g, ' ');
  }

  // 'vasu.pal' -> 'Vasu Pal'
  function toDisplayName(value) {
    return normalizeName(value)
      .split(' ')
      .filter(Boolean)
      .map(word => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' ');
  }

  /**
   * Works out the access level from the name being used to sign in.
   * Listed staff get their operational role automatically; everyone else
   * is a commuter. The login form never asks for or reveals any of this.
   */
  function resolveIdentity(username) {
    const key = normalizeName(username);

    const staff = ROLE_DIRECTORY.find(person =>
      normalizeName(person.displayName) === key ||
      person.aliases.some(alias => normalizeName(alias) === key)
    );

    if (staff) {
      return {
        role: staff.role,
        roleTitle: staff.roleTitle,
        displayName: staff.displayName,
        accessLevel: staff.accessLevel,
        permissions: staff.permissions
      };
    }

    return {
      role: COMMUTER_PROFILE.role,
      roleTitle: COMMUTER_PROFILE.roleTitle,
      displayName: toDisplayName(username) || 'Commuter',
      accessLevel: COMMUTER_PROFILE.accessLevel,
      permissions: COMMUTER_PROFILE.permissions
    };
  }

  /**
   * Local login history — a fallback record of who has signed in, kept in
   * this browser's localStorage. MongoDB (via /api/users) is the real
   * source of truth once deployed, but when the API is offline (e.g.
   * running locally off a plain static server) the admin console falls
   * back to this so every commuter who logged in still shows up, not just
   * the hardcoded staff directory.
   */
  function getLoginHistory() {
    try {
      const stored = localStorage.getItem(STORAGE_KEYS.LOGIN_HISTORY);
      return stored ? JSON.parse(stored) : [];
    } catch (e) {
      return [];
    }
  }

  function addLoginHistoryEntry(session) {
    const list = getLoginHistory().filter(
      entry => normalizeName(entry.displayName) !== normalizeName(session.displayName)
    );
    list.unshift({
      displayName: session.displayName,
      username: session.username,
      role: session.role,
      roleTitle: session.roleTitle,
      accessLevel: session.accessLevel,
      permissions: session.permissions,
      loginTime: session.loginTime
    });
    localStorage.setItem(STORAGE_KEYS.LOGIN_HISTORY, JSON.stringify(list.slice(0, 50)));
  }

  // Signs in through the server (/api/login). Staff passwords are checked
  // on the server, so they never appear in this file.
  async function authenticate(userType, username, password) {
    let json;
    try {
      const res = await fetch('/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userType, username, password })
      });
      json = await res.json();
    } catch (e) {
      return { success: false, message: 'Could not reach the server. Please try again.' };
    }

    if (!json || !json.success) {
      return { success: false, message: (json && json.error) || 'Invalid username or password.' };
    }

    const identity = resolveIdentity(json.user.username);
    const session = Object.assign({}, json.user, {
      displayName: identity.displayName || json.user.displayName,
      email: `${normalizeName(json.user.username).replace(/\s+/g, '.') || 'user'}@urbanflow.io`,
      loginTime: new Date().toISOString(),
      token: json.token
    });

    setCurrentUser(session);
    markLoginToast();
    addLoginHistoryEntry(session);
    return { success: true, user: session };
  }

  // fetch() that sends the login token. Signs the user out if it has expired.
  async function authFetch(url, options = {}) {
    const token = getCurrentUser().token;
    const headers = Object.assign({}, options.headers, token ? { Authorization: `Bearer ${token}` } : {});
    const res = await fetch(url, Object.assign({}, options, { headers }));
    if (res.status === 401) {
      alert('Your session has expired. Please sign in again.');
      logout();
    }
    return res;
  }

  // Sends people back to the login page if their role may not open this page
  function requireRole(allowedRoles) {
    const user = getCurrentUser();
    if (!user.token || !allowedRoles.includes(user.role)) {
      window.location.replace('login.html');
    }
  }

  function searchLandmarks(query, cityFilter) {
    if (!query || query.trim().length === 0) return [];
    const q = query.toLowerCase().trim();

    return LANDMARKS.filter(item => {
      const matchCity = cityFilter ? item.city.toLowerCase() === cityFilter.toLowerCase() : true;
      const matchText = item.name.toLowerCase().includes(q) || item.category.toLowerCase().includes(q);
      return matchText;
    }).slice(0, 6);
  }

  /* ---- Option list providers for the input-bar dropdowns ---- */

  // All landmarks as dropdown options, grouped by city with the active city first
  function getLandmarkOptions(cityKey) {
    const active = (cityKey || '').toLowerCase();

    const sorted = LANDMARKS.slice().sort((a, b) => {
      const aActive = a.city === active ? 0 : 1;
      const bActive = b.city === active ? 0 : 1;
      if (aActive !== bActive) return aActive - bActive;
      if (a.city !== b.city) return a.city.localeCompare(b.city);
      return a.name.localeCompare(b.name);
    });

    return sorted.map(item => {
      const city = CITIES[item.city];
      const cityLabel = city ? city.fullName : item.city;
      return {
        value: item.name,
        label: item.name,
        icon: item.icon,
        badge: item.category,
        group: item.city === active ? `${cityLabel} (current area)` : cityLabel
      };
    });
  }

  // Preset cities as dropdown options for the area search bar
  function getCityOptions() {
    return Object.keys(CITIES).map(key => {
      const city = CITIES[key];
      return {
        key,
        value: city.name,
        label: city.fullName,
        icon: '🏙️',
        badge: city.state,
        note: `${city.highTrafficRoads} high-traffic roads • avg ${city.avgEta}`
      };
    });
  }

  // Emergency dispatch bases / destinations as dropdown options
  function getEmergencyBaseOptions() {
    return EMERGENCY_BASES.map(base => ({
      value: base.name,
      label: base.name,
      icon: base.icon,
      badge: base.type,
      lat: base.lat,
      lon: base.lon
    }));
  }

  function getEmergencySiteOptions() {
    return EMERGENCY_SITES.map(site => ({
      value: site.name,
      label: site.name,
      icon: site.icon,
      badge: site.type,
      lat: site.lat,
      lon: site.lon
    }));
  }

  // Access matrix rows for the admin console: the signed-in account, known
  // staff, plus every commuter who has actually logged in on this browser
  // (from local login history — see getLoginHistory) so the admin isn't
  // left seeing only the hardcoded staff directory.
  function getAccessMatrix() {
    const current = getCurrentUser();
    const rows = [{
      displayName: current.displayName || current.username || 'Guest',
      roleTitle: current.roleTitle || COMMUTER_PROFILE.roleTitle,
      role: current.role || 'user',
      accessLevel: current.accessLevel || COMMUTER_PROFILE.accessLevel,
      permissions: current.permissions || COMMUTER_PROFILE.permissions,
      isCurrent: true
    }];

    const seen = new Set([normalizeName(rows[0].displayName)]);

    ROLE_DIRECTORY.forEach(person => {
      const key = normalizeName(person.displayName);
      if (seen.has(key)) return;
      seen.add(key);
      rows.push({
        displayName: person.displayName,
        roleTitle: person.roleTitle,
        role: person.role,
        accessLevel: person.accessLevel,
        permissions: person.permissions,
        isCurrent: false
      });
    });

    getLoginHistory().forEach(entry => {
      const key = normalizeName(entry.displayName);
      if (seen.has(key)) return;
      seen.add(key);
      rows.push({
        displayName: entry.displayName,
        roleTitle: entry.roleTitle,
        role: entry.role,
        accessLevel: entry.accessLevel,
        permissions: entry.permissions,
        isCurrent: false
      });
    });

    return rows;
  }

  function getIncidents() {
    try {
      const stored = localStorage.getItem(STORAGE_KEYS.INCIDENTS);
      return stored ? JSON.parse(stored) : DEFAULT_INCIDENTS;
    } catch (e) {
      return DEFAULT_INCIDENTS;
    }
  }

  function addIncident(incident) {
    const list = getIncidents();
    const newInc = {
      id: `INC-${Math.floor(100 + Math.random() * 900)}`,
      reportedAt: 'Just now',
      status: 'Reported',
      delayImpact: '+5 to 15 min delay',
      ...incident
    };
    list.unshift(newInc);
    localStorage.setItem(STORAGE_KEYS.INCIDENTS, JSON.stringify(list));
    return newInc;
  }

  function updateIncidentStatus(id, newStatus) {
    const list = getIncidents();
    const target = list.find(i => i.id === id);
    if (target) {
      target.status = newStatus;
      localStorage.setItem(STORAGE_KEYS.INCIDENTS, JSON.stringify(list));
    }
    return list;
  }

  function getSignals() {
    try {
      const stored = localStorage.getItem(STORAGE_KEYS.SIGNALS);
      return stored ? JSON.parse(stored) : DEFAULT_SIGNALS;
    } catch (e) {
      return DEFAULT_SIGNALS;
    }
  }

  function updateSignals(updated) {
    localStorage.setItem(STORAGE_KEYS.SIGNALS, JSON.stringify(updated));
  }

  function getActiveEmergency() {
    try {
      const stored = localStorage.getItem(STORAGE_KEYS.ACTIVE_EMERGENCY);
      return stored ? JSON.parse(stored) : null;
    } catch (e) {
      return null;
    }
  }

  function setEmergency(emergencyData) {
    if (emergencyData) {
      localStorage.setItem(STORAGE_KEYS.ACTIVE_EMERGENCY, JSON.stringify(emergencyData));
    } else {
      localStorage.removeItem(STORAGE_KEYS.ACTIVE_EMERGENCY);
    }
  }

  function getSelectedCityKey() {
    return localStorage.getItem(STORAGE_KEYS.SELECTED_CITY) || 'patiala';
  }

  function setSelectedCityKey(cityKey) {
    localStorage.setItem(STORAGE_KEYS.SELECTED_CITY, cityKey);
  }

  function getCityData(key) {
    return CITIES[(key || 'patiala').toLowerCase()] || CITIES['patiala'];
  }

  // Resolve a place name typed/selected by the user to map coordinates.
  // 1) Exact landmark match  2) Partial/contains match  3) Deterministic
  // offset from the nearest city center so unknown addresses still land
  // at a distinct, repeatable point instead of always the same spot.
  function findPlaceCoords(name, cityKey) {
    const clean = (name || '').trim().toLowerCase();
    if (!clean) return null;

    const exact = LANDMARKS.find(l => l.name.toLowerCase() === clean);
    if (exact) return exact.coords;

    const partial = LANDMARKS.find(l =>
      l.name.toLowerCase().includes(clean) || clean.includes(l.name.toLowerCase())
    );
    if (partial) return partial.coords;

    // Deterministic pseudo-random offset (same text always maps to the same point)
    let hash = 0;
    for (let i = 0; i < clean.length; i++) {
      hash = (hash * 31 + clean.charCodeAt(i)) & 0xffffffff;
    }
    const city = getCityData(cityKey);
    const angle = (hash % 360) * (Math.PI / 180);
    const dist = 0.01 + (Math.abs(hash) % 100) / 100 * 0.03; // ~1-4km spread
    return [
      city.lat + Math.cos(angle) * dist,
      city.lon + Math.sin(angle) * dist
    ];
  }

  function saveRouteQuery(from, to, pref) {
    localStorage.setItem(STORAGE_KEYS.LAST_ROUTE_QUERY, JSON.stringify({ from, to, pref, timestamp: Date.now() }));
  }

  function getLastRouteQuery() {
    try {
      const stored = localStorage.getItem(STORAGE_KEYS.LAST_ROUTE_QUERY);
      return stored ? JSON.parse(stored) : {
        from: 'Thapar University Main Gate, Patiala',
        to: 'Patiala Bus Stand, Near Railway Road',
        pref: 'fastest'
      };
    } catch (e) {
      return {
        from: 'Thapar University Main Gate, Patiala',
        to: 'Patiala Bus Stand, Near Railway Road',
        pref: 'fastest'
      };
    }
  }

  // Citizen-submitted emergency vehicle requests, queued for a traffic
  // manager to dispatch (instead of the manager typing source/destination
  // themselves — they just work through the incoming queue).
  function getEmergencyRequests() {
    try {
      const stored = localStorage.getItem(STORAGE_KEYS.EMERGENCY_REQUESTS);
      return stored ? JSON.parse(stored) : [];
    } catch (e) {
      return [];
    }
  }

  function addEmergencyRequest(request) {
    const list = getEmergencyRequests();
    const newReq = {
      id: `REQ-${Math.floor(100 + Math.random() * 900)}`,
      status: 'pending',
      requestedAt: new Date().toLocaleTimeString(),
      ...request
    };
    list.unshift(newReq);
    localStorage.setItem(STORAGE_KEYS.EMERGENCY_REQUESTS, JSON.stringify(list));
    return newReq;
  }

  function updateEmergencyRequestStatus(id, status) {
    const list = getEmergencyRequests();
    const target = list.find(r => r.id === id);
    if (target) {
      target.status = status;
      localStorage.setItem(STORAGE_KEYS.EMERGENCY_REQUESTS, JSON.stringify(list));
    }
    return list;
  }

  return {
    CITIES,
    LANDMARKS,
    EMERGENCY_BASES,
    EMERGENCY_SITES,
    ML_PREDICTIONS,
    getTimeBasedMLPredictions,
    getLandmarkOptions,
    getCityOptions,
    getEmergencyBaseOptions,
    getEmergencySiteOptions,
    getAccessMatrix,
    resolveIdentity,
    INTERSECTIONS,
    ROAD_POLLUTION_ZONES,
    getCurrentUser,
    setCurrentUser,
    markLoginToast,
    shouldShowLoginToast,
    logout,
    authenticate,
    authFetch,
    requireRole,
    getLoginHistory,
    searchLandmarks,
    getIncidents,
    addIncident,
    updateIncidentStatus,
    getSignals,
    updateSignals,
    getActiveEmergency,
    setEmergency,
    getEmergencyRequests,
    addEmergencyRequest,
    updateEmergencyRequestStatus,
    getSelectedCityKey,
    setSelectedCityKey,
    getCityData,
    findPlaceCoords,
    saveRouteQuery,
    getTimeBasedMLPredictions,
    getCurrentMLTime, 
    getLastRouteQuery
  };
})();

window.UrbanFlowData = UrbanFlowData;
