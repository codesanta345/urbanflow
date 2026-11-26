const { ObjectId } = require('mongodb');
const { connectToDatabase } = require('./db');
const { requireRole } = require('./auth');

const SEED_INCIDENTS = [
  {
    title: '💥 Vehicle Collision / Accident',
    type: 'Accident',
    severity: 'Critical',
    road: 'Road C (Main Bypass Highway)',
    city: 'Patiala',
    reportedBy: 'Citizen Traffic Reporter',
    description: 'Two-vehicle collision & lane blocked on exit ramp.',
    delayImpact: '+15 min delay',
    status: 'Verified',
    createdAt: new Date().toISOString()
  },
  {
    title: '🚧 Roadwork / Construction',
    type: 'Roadwork',
    severity: 'Moderate',
    road: 'Road A (Phase 7 Chowk)',
    city: 'Patiala',
    reportedBy: 'Municipal Authority',
    description: 'Pipe laying underway & single lane open.',
    delayImpact: '+8 min delay',
    status: 'In Progress',
    createdAt: new Date().toISOString()
  },
  {
    title: '🚗 Stalled Vehicle / Breakdown',
    type: 'Breakdown',
    severity: 'Minor',
    road: 'Road D (Lower Mall Road)',
    city: 'Patiala',
    reportedBy: 'Traffic Patrol',
    description: 'Stalled car on shoulder lane, tow truck dispatched.',
    delayImpact: '+3 min delay',
    status: 'Reported',
    createdAt: new Date().toISOString()
  },
  {
    title: '🚦 Traffic Signal Malfunction',
    type: 'Signal Failure',
    severity: 'Moderate',
    road: 'Urban Estate Phase 2 Market',
    city: 'Patiala',
    reportedBy: 'Traffic Warden',
    description: 'Blinking amber on north-bound lane.',
    delayImpact: '+6 min delay',
    status: 'Reported',
    createdAt: new Date().toISOString()
  }
];

const ALLOWED_TYPES = ['Accident', 'Roadwork', 'Breakdown', 'Signal Failure', 'Road Blockage'];
const ALLOWED_SEVERITY = ['Critical', 'Moderate', 'Minor'];
const ALLOWED_STATUS = ['Reported', 'Verified', 'In Progress', 'Resolved'];

// Photos arrive as compressed JPEG data URLs from the browser.
// 1.5 MB of base64 text is about 1.1 MB of image, well under Vercel's 4.5 MB request limit.
const MAX_PHOTO_CHARS = 1.5 * 1024 * 1024;
const PHOTO_PATTERN = /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/;

function clean(value, maxLength) {
  return String(value || '').trim().slice(0, maxLength);
}

function toQuery(id) {
  try {
    return { _id: new ObjectId(id) };
  } catch (e) {
    return { _id: id };
  }
}

module.exports = async function handler(req, res) {
  // Enable CORS
  res.setHeader('Access-Control-Allow-Credentials', true);
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS,PATCH,DELETE,POST');
  res.setHeader(
    'Access-Control-Allow-Headers',
    'X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version, Authorization'
  );

  if (req.method === 'OPTIONS') {
    res.status(200).end();
    return;
  }

  try {
    const { db } = await connectToDatabase();
    const collection = db.collection('incidents');

    if (req.method === 'GET') {
      // One incident's photo - only staff can see photos
      if (req.query.photoId) {
        if (!requireRole(req, res, ['admin', 'traffic_manager'])) return;
        const incident = await collection.findOne(toQuery(req.query.photoId), { projection: { photo: 1 } });
        if (!incident || !incident.photo) {
          return res.status(404).json({ success: false, error: 'No photo for this incident' });
        }
        return res.status(200).json({ success: true, photo: incident.photo });
      }

      // The list never includes photos, so it stays small and fast
      let incidents = await collection.find({}, { projection: { photo: 0 } }).sort({ createdAt: -1 }).toArray();
      if (incidents.length === 0) {
        await collection.insertMany(SEED_INCIDENTS);
        incidents = await collection.find({}, { projection: { photo: 0 } }).sort({ createdAt: -1 }).toArray();
      }
      return res.status(200).json({ success: true, data: incidents });
    }

    if (req.method === 'POST') {
      const data = req.body || {};

      const type = ALLOWED_TYPES.includes(data.type) ? data.type : null;
      const severity = ALLOWED_SEVERITY.includes(data.severity) ? data.severity : null;
      const road = clean(data.road, 120);
      const description = clean(data.description, 500);
      const photo = typeof data.photo === 'string' ? data.photo : '';

      if (!type || !severity) {
        return res.status(400).json({ success: false, error: 'Please choose a valid incident type and severity.' });
      }
      if (!road || !description) {
        return res.status(400).json({ success: false, error: 'Please fill in the location and description.' });
      }
      if (!photo) {
        return res.status(400).json({ success: false, error: 'A photo of the incident is required for verification.' });
      }
      if (photo.length > MAX_PHOTO_CHARS || !PHOTO_PATTERN.test(photo)) {
        return res.status(400).json({ success: false, error: 'The photo is too large or not a valid image.' });
      }

      const newIncident = {
        title: `${type} reported at ${road}`,
        type,
        severity,
        road,
        city: clean(data.city, 60) || 'Patiala',
        reportedBy: clean(data.reportedBy, 60) || 'Citizen',
        description,
        delayImpact: severity === 'Critical' ? '+15 min delay' : '+5 min delay',
        status: 'Reported', // only staff can change this later
        photo,
        hasPhoto: true,
        photoSource: data.photoSource === 'camera' ? 'camera' : 'upload',
        createdAt: new Date().toISOString()
      };

      const result = await collection.insertOne(newIncident);
      delete newIncident.photo;
      return res.status(201).json({ success: true, insertedId: result.insertedId, incident: newIncident });
    }

    if (req.method === 'DELETE') {
      if (!requireRole(req, res, ['admin', 'traffic_manager'])) return;
      const { id } = req.query;
      if (!id) {
        return res.status(400).json({ success: false, error: 'Missing incident id' });
      }
      const result = await collection.deleteOne(toQuery(id));
      return res.status(200).json({ success: true, deletedCount: result.deletedCount });
    }

    if (req.method === 'PATCH') {
      if (!requireRole(req, res, ['admin', 'traffic_manager'])) return;
      const { id, status } = req.body || {};
      if (!id || !ALLOWED_STATUS.includes(status)) {
        return res.status(400).json({ success: false, error: 'Missing id or invalid status' });
      }
      const result = await collection.updateOne(toQuery(id), { $set: { status, updatedAt: new Date().toISOString() } });
      return res.status(200).json({ success: true, modifiedCount: result.modifiedCount });
    }

    res.status(405).json({ error: 'Method not allowed' });
  } catch (error) {
    console.error('API Error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
};