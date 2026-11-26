const crypto = require('crypto');

// Login tokens stay valid for 12 hours
const TOKEN_TTL_MS = 12 * 60 * 60 * 1000;

function getSecret() {
  const secret = process.env.AUTH_SECRET;
  if (!secret) throw new Error('AUTH_SECRET is not set');
  return secret;
}

function sign(data) {
  return crypto.createHmac('sha256', getSecret()).update(data).digest('base64url');
}

// Creates a signed token: <payload>.<signature>
function createToken(user) {
  const payload = Buffer.from(JSON.stringify({
    name: user.name,
    role: user.role,
    exp: Date.now() + TOKEN_TTL_MS
  })).toString('base64url');
  return `${payload}.${sign(payload)}`;
}

// Returns { name, role } if the token is valid, otherwise null
function verifyToken(token) {
  if (!token || typeof token !== 'string') return null;
  const [payload, signature] = token.split('.');
  if (!payload || !signature) return null;

  const expected = Buffer.from(sign(payload));
  const given = Buffer.from(signature);
  if (expected.length !== given.length || !crypto.timingSafeEqual(expected, given)) return null;

  try {
    const data = JSON.parse(Buffer.from(payload, 'base64url').toString());
    if (!data.exp || data.exp < Date.now()) return null;
    return { name: data.name, role: data.role };
  } catch (e) {
    return null;
  }
}

// Compares two strings without leaking timing information
function safeEqual(a, b) {
  const hashA = crypto.createHash('sha256').update(String(a)).digest();
  const hashB = crypto.createHash('sha256').update(String(b)).digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

// Reads "Authorization: Bearer <token>" and checks the role.
// Sends a 401/403 response and returns null when access is not allowed.
function requireRole(req, res, allowedRoles) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : '';
  const user = verifyToken(token);

  if (!user) {
    res.status(401).json({ success: false, error: 'Please sign in again.' });
    return null;
  }
  if (!allowedRoles.includes(user.role)) {
    res.status(403).json({ success: false, error: 'You do not have permission for this action.' });
    return null;
  }
  return user;
}

module.exports = { createToken, verifyToken, safeEqual, requireRole };