/**
 * Urban Flow - Shared Data & State Management
 * Provides realistic traffic datasets, city presets, Indian landmarks,
 * authentication, incident storage, route query state, and emission/AQI intelligence.
 */

(function () {
  const CITIES = {
    patiala: {
      name: 'Patiala',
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
    chandigarh: {
      name: 'Chandigarh',
      fullName: 'Chandigarh Tricity',
      lat: 30.7333,
      lon: 76.7794,
      zoom: 13,
      highTrafficRoads: 5,
      avgEta: '22 min',
      mlAccuracy: 91,
      incidentReports: 6,
      fromDefault: 'Sector 17 Plaza, Chandigarh',
      toDefault: 'IT Park, Chandigarh'
    },
    delhi: {
      name: 'New Delhi',
      fullName: 'New Delhi, NCR',
      lat: 28.6139,
      lon: 77.2090,
      zoom: 12,
      highTrafficRoads: 12,
      avgEta: '38 min',
      mlAccuracy: 89,
      incidentReports: 14,
      fromDefault: 'Connaught Place, New Delhi',
      toDefault: 'Cyber City, Gurugram'
    },
    ludhiana: {
      name: 'Ludhiana',
      fullName: 'Ludhiana, Punjab',
      lat: 30.9010,
      lon: 75.8573,
      zoom: 13,
      highTrafficRoads: 6,
      avgEta: '24 min',
      mlAccuracy: 88,
      incidentReports: 7,
      fromDefault: 'Ferozepur Road, Ludhiana',
      toDefault: 'Ludhiana Junction Railway Station'
    },
    amritsar: {
      name: 'Amritsar',
      fullName: 'Amritsar, Punjab',
      lat: 31.6340,
      lon: 74.8723,
      zoom: 13,
      highTrafficRoads: 5,
      avgEta: '21 min',
      mlAccuracy: 89,
      incidentReports: 5,
      fromDefault: 'Hall Gate, Amritsar',
      toDefault: 'Ranjit Avenue, Amritsar'
    },
    mumbai: {
      name: 'Mumbai',
      fullName: 'Mumbai, Maharashtra',
      lat: 19.0760,
      lon: 72.8777,
      zoom: 12,
      highTrafficRoads: 15,
      avgEta: '44 min',
      mlAccuracy: 90,
      incidentReports: 18,
      fromDefault: 'Bandra Kurla Complex, Mumbai',
      toDefault: 'Chhatrapati Shivaji Terminus, Mumbai'
    },
    bengaluru: {
      name: 'Bengaluru',
      fullName: 'Bengaluru, Karnataka',
      lat: 12.9716,
      lon: 77.5946,
      zoom: 12,
      highTrafficRoads: 14,
      avgEta: '46 min',
      mlAccuracy: 92,
      incidentReports: 16,
      fromDefault: 'MG Road, Bengaluru',
      toDefault: 'Electronic City, Bengaluru'
    }
  };
  CITIES.bangalore = CITIES.bengaluru;

  const LANDMARKS = [
    { name: 'Thapar University Main Gate, Patiala', city: 'patiala', lat: 30.3564, lon: 76.3647, type: 'Campus' },
    { name: 'Patiala Bus Stand, Near Railway Road', city: 'patiala', lat: 30.3389, lon: 76.3976, type: 'Transit' },
    { name: 'Phase 7 Chowk, Patiala', city: 'patiala', lat: 30.3285, lon: 76.4012, type: 'Junction' },
    { name: 'Leela Bhawan, Patiala', city: 'patiala', lat: 30.3342, lon: 76.3921, type: 'Commercial' },
    { name: 'Lower Mall Road, Patiala', city: 'patiala', lat: 30.3210, lon: 76.3845, type: 'Arterial' },
    { name: 'Urban Estate Phase 2, Patiala', city: 'patiala', lat: 30.3465, lon: 76.4180, type: 'Residential' },
    { name: 'Road C (Main Bypass Highway)', city: 'patiala', lat: 30.3398, lon: 76.3869, type: 'Highway' },
    { name: 'Rajindra Hospital, Patiala', city: 'patiala', lat: 30.3267, lon: 76.3852, type: 'Hospital' },
    { name: 'Sector 17 Plaza, Chandigarh', city: 'chandigarh', lat: 30.7415, lon: 76.7827, type: 'Hub' },
    { name: 'IT Park, Chandigarh', city: 'chandigarh', lat: 30.7278, lon: 76.8428, type: 'Tech Park' },
    { name: 'PGIMER Hospital, Chandigarh', city: 'chandigarh', lat: 30.7649, lon: 76.7750, type: 'Hospital' },
    { name: 'Connaught Place, New Delhi', city: 'delhi', lat: 28.6315, lon: 77.2167, type: 'Hub' },
    { name: 'India Gate, New Delhi', city: 'delhi', lat: 28.6129, lon: 77.2295, type: 'Landmark' },
    { name: 'AIIMS Delhi', city: 'delhi', lat: 28.5672, lon: 77.2100, type: 'Hospital' },
    { name: 'Bandra Kurla Complex, Mumbai', city: 'mumbai', lat: 19.0653, lon: 72.8687, type: 'Business' },
    { name: 'MG Road, Bengaluru', city: 'bengaluru', lat: 12.9756, lon: 77.6066, type: 'Commercial' },
    { name: 'Electronic City, Bengaluru', city: 'bengaluru', lat: 12.8399, lon: 77.6770, type: 'Tech Park' }
  ];

  const INTERSECTIONS = [
    {
      id: 'int_phase7',
      name: 'Phase 7 Interchange (Patiala)',
      cycleLength: 110,
      approaches: ['north', 'south', 'east', 'west'],
      vehicles: { north: 800, south: 650, east: 200, west: 150 }
    },
    {
      id: 'int_leela',
      name: 'Leela Bhawan Chowk (Patiala)',
      cycleLength: 105,
      approaches: ['north', 'south', 'east', 'west'],
      vehicles: { north: 620, south: 580, east: 410, west: 390 }
    },
    {
      id: 'int_bypass',
      name: 'Road C Main Bypass T-Junction',
      cycleLength: 120,
      approaches: ['north', 'east', 'south'],
      vehicles: { north: 1120, east: 340, south: 980 }
    },
    {
      id: 'int_sec17',
      name: 'Sector 17 / Madhya Marg (Chandigarh)',
      cycleLength: 115,
      approaches: ['north', 'south', 'east', 'west'],
      vehicles: { north: 940, south: 890, east: 520, west: 480 }
    }
  ];

  const DEFAULT_INCIDENTS = [
    {
      id: 'INC-101',
      title: '🚨 Vehicle Collision / Accident',
      type: 'Accident',
      severity: 'Critical',
      road: 'Road C (Main Bypass Highway)',
      city: 'Patiala',
      description: 'Two-vehicle collision & lane blocked on exit ramp.',
      reportedBy: 'Citizen Traffic Reporter',
      reportedAt: '12 mins ago',
      status: 'Verified',
      delayImpact: '+15 min delay'
    },
    {
      id: 'INC-102',
      title: '🚧 Roadwork / Construction',
      type: 'Roadwork',
      severity: 'Moderate',
      road: 'Road A (Phase 7 Chowk)',
      city: 'Patiala',
      description: 'Pipe laying underway & single lane open.',
      reportedBy: 'Municipal Authority',
      reportedAt: '34 mins ago',
      status: 'In Progress',
      delayImpact: '+8 min delay'
    },
    {
      id: 'INC-103',
      title: '🚗 Stalled Vehicle / Breakdown',
      type: 'Breakdown',
      severity: 'Minor',
      road: 'Road D (Lower Mall Road)',
      city: 'Patiala',
      description: 'Stalled car on shoulder lane, tow truck dispatched.',
      reportedBy: 'Traffic Patrol',
      reportedAt: '51 mins ago',
      status: 'Reported',
      delayImpact: '+3 min delay'
    }
  ];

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

  // ============================================================
  // SHARED STORAGE & SESSION API
  // ============================================================
  window.UrbanFlowData = {
    CITIES,
    LANDMARKS,
    INTERSECTIONS,
    ROAD_POLLUTION_ZONES,

    authenticate(userType, username, password) {
      const cleanUser = (username || '').trim();
      const cleanPass = (password || '').trim();

      if (!userType) {
        return { success: false, message: 'Please select a User Type.' };
      }
      if (!cleanUser || !cleanPass) {
        return { success: false, message: 'Please enter both username and password.' };
      }

      const displayName = cleanUser.charAt(0).toUpperCase() + cleanUser.slice(1);
      const userSession = {
        displayName,
        username: cleanUser.toLowerCase(),
        role: userType
      };

      this.setCurrentUser(userSession);
      return { success: true, user: userSession };
    },

    getCityData(cityKey) {
      const key = (cityKey || 'patiala').toLowerCase();
      return CITIES[key] || CITIES.patiala;
    },

    getCityOptions() {
      return ['patiala', 'chandigarh', 'delhi', 'ludhiana', 'amritsar', 'mumbai', 'bengaluru'].map(k => ({
        key: k,
        value: CITIES[k].name,
        label: CITIES[k].fullName,
        badge: 'City',
        icon: '🏙️'
      }));
    },

    getLandmarkOptions(cityKey) {
      const key = ((cityKey || 'patiala').toLowerCase() === 'bangalore') ? 'bengaluru' : (cityKey || 'patiala').toLowerCase();
      const sorted = [...LANDMARKS].sort((a, b) => (a.city === key ? -1 : b.city === key ? 1 : 0));
      return sorted.map(l => ({
        value: l.name,
        label: l.name,
        badge: l.type,
        group: l.city.toUpperCase()
      }));
    },

    getSelectedCityKey() {
      return localStorage.getItem('uf_selected_city') || 'patiala';
    },

    setSelectedCityKey(key) {
      localStorage.setItem('uf_selected_city', key);
    },

    saveRouteQuery(from, to, pref) {
      localStorage.setItem('uf_last_route', JSON.stringify({ from, to, pref }));
    },

    getLastRouteQuery() {
      try {
        const raw = localStorage.getItem('uf_last_route');
        if (raw) return JSON.parse(raw);
      } catch (e) {}
      return {
        from: 'Thapar University Main Gate, Patiala',
        to: 'Patiala Bus Stand, Near Railway Road',
        pref: 'fastest'
      };
    },

    getCurrentUser() {
      try {
        const raw = localStorage.getItem('uf_user');
        if (raw) return JSON.parse(raw);
      } catch (e) {}
      return { displayName: 'Shruti', username: 'shruti', role: 'admin' };
    },

    setCurrentUser(user) {
      localStorage.setItem('uf_user', JSON.stringify(user));
      localStorage.setItem('uf_show_login_toast', '1');
    },

    shouldShowLoginToast() {
      if (localStorage.getItem('uf_show_login_toast') === '1') {
        localStorage.removeItem('uf_show_login_toast');
        return true;
      }
      return false;
    },

    logout() {
      localStorage.removeItem('uf_user');
      window.location.href = 'login.html';
    },

    getIncidents() {
      try {
        const saved = localStorage.getItem('uf_incidents');
        if (saved) return JSON.parse(saved);
      } catch (e) {}
      localStorage.setItem('uf_incidents', JSON.stringify(DEFAULT_INCIDENTS));
      return DEFAULT_INCIDENTS;
    },

    addIncident(inc) {
      const list = this.getIncidents();
      const newItem = {
        id: 'INC-' + Math.floor(104 + Math.random() * 890),
        status: 'Reported',
        reportedAt: 'Just now',
        ...inc
      };
      list.unshift(newItem);
      localStorage.setItem('uf_incidents', JSON.stringify(list));
      return newItem;
    },

    updateIncidentStatus(id, status) {
      const list = this.getIncidents();
      const idx = list.findIndex(i => i.id === id || i._id === id);
      if (idx !== -1) {
        list[idx].status = status;
        localStorage.setItem('uf_incidents', JSON.stringify(list));
      }
    },

    getActiveEmergency() {
      try {
        const raw = localStorage.getItem('uf_emergency');
        return raw ? JSON.parse(raw) : null;
      } catch (e) {
        return null;
      }
    },

    setEmergency(data) {
      if (!data) localStorage.removeItem('uf_emergency');
      else localStorage.setItem('uf_emergency', JSON.stringify(data));
    },

    getSignals() {
      try {
        const raw = localStorage.getItem('uf_signals');
        if (raw) return JSON.parse(raw);
      } catch (e) {}
      return { emergencyPreemption: false, emergencyApproach: null };
    },

    updateSignals(data) {
      localStorage.setItem('uf_signals', JSON.stringify(data));
    },

    findPlaceCoords(query, cityKey) {
      const q = (query || '').trim().toLowerCase();
      const hit = LANDMARKS.find(l => l.name.toLowerCase() === q || l.name.toLowerCase().includes(q));
      if (hit) return [hit.lat, hit.lon];
      const city = CITIES[(cityKey || 'patiala').toLowerCase()] || CITIES.patiala;
      return [city.lat + (Math.random() - 0.5) * 0.02, city.lon + (Math.random() - 0.5) * 0.02];
    }
  };
})();