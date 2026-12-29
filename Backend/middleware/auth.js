const jwt = require('jsonwebtoken');
const { getEnv } = require('../env');

function getJwtSecret() {
  const secret = getEnv('JWT_SECRET');
  if (!secret) {
    throw new Error(
      'Missing JWT_SECRET environment variable. Set it in Backend/.env (local) or Netlify environment variables (production).'
    );
  }
  return secret;
}

function signAuthToken(user) {
  return jwt.sign(
    {
      userId: String(user._id),
      email: user.email,
      name: user.name,
    },
    getJwtSecret(),
    { expiresIn: '7d' }
  );
}

function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) {
    return res.status(401).json({ message: 'Authentication required. Please log in.' });
  }

  const token = header.slice('Bearer '.length).trim();
  if (!token) {
    return res.status(401).json({ message: 'Authentication required. Please log in.' });
  }

  try {
    const decoded = jwt.verify(token, getJwtSecret());
    req.user = {
      id: decoded.userId,
      email: decoded.email,
      name: decoded.name,
    };
    return next();
  } catch (err) {
    if (err.message && err.message.startsWith('Missing JWT_SECRET')) {
      return res.status(500).json({ message: err.message });
    }
    return res.status(401).json({ message: 'Session expired or invalid. Please log in again.' });
  }
}

module.exports = { signAuthToken, requireAuth };
