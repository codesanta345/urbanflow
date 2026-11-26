const { connectToDatabase } = require('./db');
const { createToken, safeEqual } = require('./auth');

// Staff accounts. Passwords come from Vercel Environment Variables,
// never from the code.
const STAFF = {
  admin: {
    passwordEnv: 'ADMIN_PASSWORD',
    roleTitle: 'System Administrator',
    accessLevel: 'Full Root Admin',
    permissions: 'Complete infrastructure access, user management, ML model retraining'
  },
  traffic_manager: {
    passwordEnv: 'MANAGER_PASSWORD',
    roleTitle: 'Traffic Manager',
    accessLevel: 'Traffic Control',
    permissions: 'Traffic signal management, incident verification, emergency corridor control'
  }
};

const COMMUTER = {
  roleTitle: 'Commuter / Driver',
  accessLevel: 'Standard User',
  permissions: 'Route planning, traffic map viewing, incident reporting'
};

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ success: false, error: 'Method not allowed' });
  }

  const { userType, username, password } = req.body || {};
  const name = String(username || '').trim().slice(0, 60);
  const pw = String(password || '');

  if (!name) {
    return res.status(400).json({ success: false, error: 'Please enter your username to continue.' });
  }

  let role;
  let profile;

  if (userType === 'admin' || userType === 'traffic_manager') {
    const staff = STAFF[userType];
    const realPassword = process.env[staff.passwordEnv];
    if (!realPassword) {
      return res.status(500).json({ success: false, error: `${staff.passwordEnv} is not set on the server.` });
    }
    if (!safeEqual(pw, realPassword)) {
      return res.status(401).json({ success: false, error: 'Invalid username or password.' });
    }
    role = userType;
    profile = staff;
  } else if (userType === 'user') {
    if (pw.trim().length < 4) {
      return res.status(400).json({ success: false, error: 'Please enter a password of at least 4 characters.' });
    }
    role = 'user';
    profile = COMMUTER;
  } else {
    return res.status(400).json({ success: false, error: 'Please select your user type to continue.' });
  }

  // Record the login so the admin can see who signed in
  try {
    const { db } = await connectToDatabase();
    await db.collection('users').insertOne({
      displayName: name,
      role,
      roleTitle: profile.roleTitle,
      accessLevel: profile.accessLevel,
      permissions: profile.permissions,
      status: 'Active',
      createdAt: new Date().toISOString()
    });
  } catch (e) {
    console.warn('Could not log user to DB', e.message);
  }

  return res.status(200).json({
    success: true,
    token: createToken({ name, role }),
    user: {
      username: name,
      displayName: name,
      role,
      roleTitle: profile.roleTitle,
      accessLevel: profile.accessLevel,
      permissions: profile.permissions
    }
  });
};