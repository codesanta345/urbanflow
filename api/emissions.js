const { connectToDatabase } = require('./db');

// Standard Indian mixed-fleet emission factors (BS-VI weighted: 2W, Passenger Cars, LCV/Buses)
const FLEET_FACTORS = {
  co2_g_km: 142,
  nox_g_km: 0.48,
  pm25_g_km: 0.065
};

const DEFAULT_CORRIDORS = [
  { id: 'cor_nh44', name: 'NH-44 Pan-India Corridor', city: 'Patiala / National', vehiclesPerHr: 1720, lengthKm: 3.4, lat: 30.3510, lon: 76.3680 },
  { id: 'cor_road_c', name: 'Road C (Main Bypass Highway)', city: 'Patiala', vehiclesPerHr: 1480, lengthKm: 2.8, lat: 30.3398, lon: 76.3869 },
  { id: 'cor_phase7', name: 'Phase 7 Interchange Chowk', city: 'Patiala', vehiclesPerHr: 1240, lengthKm: 1.9, lat: 30.3285, lon: 76.4012 },
  { id: 'cor_leela', name: 'Leela Bhawan Market Junction', city: 'Patiala', vehiclesPerHr: 960, lengthKm: 1.5, lat: 30.3342, lon: 76.3921 },
  { id: 'cor_lower_mall', name: 'Lower Mall Road Corridor', city: 'Patiala', vehiclesPerHr: 680, lengthKm: 2.1, lat: 30.3210, lon: 76.3845 },
  { id: 'cor_urban_est', name: 'Urban Estate Phase 2', city: 'Patiala', vehiclesPerHr: 420, lengthKm: 1.6, lat: 30.3465, lon: 76.4180 }
];

function getCpcbCategory(aqi) {
  if (aqi <= 50)  return 'Good';
  if (aqi <= 100) return 'Satisfactory';
  if (aqi <= 200) return 'Moderate';
  if (aqi <= 300) return 'Poor';
  if (aqi <= 400) return 'Very Poor';
  return 'Severe';
}

function computeCorridorMetrics(corridor, timeFactor = 1.0) {
  const vph = Math.round(corridor.vehiclesPerHr * timeFactor);
  const mult = vph > 1500 ? 1.75 : vph > 1000 ? 1.48 : vph > 500 ? 1.22 : 1.0;

  const co2KgHr = +((vph * corridor.lengthKm * FLEET_FACTORS.co2_g_km * mult) / 1000).toFixed(2);
  const noxGHr  = +(vph * corridor.lengthKm * FLEET_FACTORS.nox_g_km * mult).toFixed(1);
  const pm25GHr = +(vph * corridor.lengthKm * FLEET_FACTORS.pm25_g_km * mult).toFixed(1);

  // Ambient baseline (68) + localized traffic dispersion load mapped to CPCB 0-500 scale
  const aqi = Math.min(500, Math.round(68 + co2KgHr * 0.34));
  const category = getCpcbCategory(aqi);
  const isHotspot = aqi >= 201; // Poor, Very Poor, or Severe

  return {
    ...corridor,
    vehiclesPerHr: vph,
    congestionMultiplier: mult,
    co2KgHr,
    noxGHr,
    pm25GHr,
    aqi,
    category,
    isHotspot
  };
}

module.exports = async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Credentials', true);
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS,POST');
  res.setHeader(
    'Access-Control-Allow-Headers',
    'X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version'
  );

  if (req.method === 'OPTIONS') {
    res.status(200).end();
    return;
  }

  try {
    const { db } = await connectToDatabase();
    const collection = db.collection('emissions_logs');

    // Time-of-day factor aligned with Traffic Manager simulation
    const hour = new Date().getHours();
    const timeFactor =
      hour < 6 ? 0.45 :
      hour < 9 ? 1.32 :
      hour < 12 ? 1.02 :
      hour < 16 ? 0.85 :
      hour < 19 ? 1.42 :
      hour < 22 ? 0.98 : 0.55;

    if (req.method === 'POST') {
      const payload = req.body || {};
      const record = {
        ...payload,
        createdAt: new Date().toISOString()
      };
      const result = await collection.insertOne(record);
      return res.status(201).json({ success: true, insertedId: result.insertedId, data: record });
    }

    if (req.method === 'GET') {
      const corridors = DEFAULT_CORRIDORS.map(c => computeCorridorMetrics(c, timeFactor))
        .sort((a, b) => b.aqi - a.aqi);

      const totalCo2KgHr = +corridors.reduce((sum, c) => sum + c.co2KgHr, 0).toFixed(1);
      const dailyCo2Tonnes = +((totalCo2KgHr * 16.5) / 1000).toFixed(2);
      const avgAqi = Math.round(corridors.reduce((sum, c) => sum + c.aqi, 0) / corridors.length);
      const hotspotsCount = corridors.filter(c => c.isHotspot).length;

      // 24-hour comparison profile (Fixed-Time Signals vs Urban Flow Adaptive Signals)
      const hourlyTrend = [
        { hour: '06:00', fixedCo2: 640, adaptiveCo2: 565, aqi: 138 },
        { hour: '09:00', fixedCo2: 1180, adaptiveCo2: 960, aqi: 224 },
        { hour: '12:00', fixedCo2: 890, adaptiveCo2: 755, aqi: 176 },
        { hour: '15:00', fixedCo2: 820, adaptiveCo2: 705, aqi: 162 },
        { hour: '18:00', fixedCo2: 1340, adaptiveCo2: 1065, aqi: 248 },
        { hour: '21:00', fixedCo2: 760, adaptiveCo2: 650, aqi: 145 }
      ];

      // Log snapshot periodically if collection is empty
      const existingCount = await collection.countDocuments();
      if (existingCount === 0) {
        await collection.insertMany(corridors.map(c => ({ ...c, createdAt: new Date().toISOString() })));
      }

      return res.status(200).json({
        success: true,
        summary: {
          avgAqi,
          avgAqiCategory: getCpcbCategory(avgAqi),
          totalCo2KgHr,
          dailyCo2Tonnes,
          hotspotsCount,
          adaptiveReductionPct: 18.4
        },
        corridors,
        hourlyTrend
      });
    }

    return res.status(405).json({ success: false, error: 'Method not allowed' });
  } catch (error) {
    console.error('Emissions API Error:', error);
    const fallbackCorridors = DEFAULT_CORRIDORS.map(c => computeCorridorMetrics(c, 1.15));
    return res.status(200).json({
      success: false,
      error: error.message,
      summary: {
        avgAqi: 184,
        avgAqiCategory: 'Moderate',
        totalCo2KgHr: 1210.5,
        dailyCo2Tonnes: 19.97,
        hotspotsCount: fallbackCorridors.filter(c => c.isHotspot).length,
        adaptiveReductionPct: 18.4
      },
      corridors: fallbackCorridors,
      hourlyTrend: [
        { hour: '06:00', fixedCo2: 640, adaptiveCo2: 565, aqi: 138 },
        { hour: '09:00', fixedCo2: 1180, adaptiveCo2: 960, aqi: 224 },
        { hour: '12:00', fixedCo2: 890, adaptiveCo2: 755, aqi: 176 },
        { hour: '15:00', fixedCo2: 820, adaptiveCo2: 705, aqi: 162 },
        { hour: '18:00', fixedCo2: 1340, adaptiveCo2: 1065, aqi: 248 },
        { hour: '21:00', fixedCo2: 760, adaptiveCo2: 650, aqi: 145 }
      ]
    });
  }
};