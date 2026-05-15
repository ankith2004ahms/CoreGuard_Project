/**
 * Mock auth middleware for CoreGuard.
 *
 * The client sends `X-User-Email` and `X-User-Role` headers.
 * In production this would be a verified JWT; here we trust the headers
 * and enforce RBAC on the server.
 *
 * Roles:
 *   operator   - can view, add notes, assign owner, mark as reviewed/ignored
 *   manager    - all operator perms + escalate + resolve
 *   admin      - all perms + reset (future)
 */

const VALID_ROLES = ['operator', 'manager', 'admin'];

/**
 * Attach user info to req.user from mock headers.
 * Returns 401 if headers are missing or role is invalid.
 */
function authMiddleware(req, res, next) {
  const email = req.headers['x-user-email'];
  const role = req.headers['x-user-role'];

  if (!email || !role) {
    return res.status(401).json({ error: 'Missing X-User-Email or X-User-Role header.' });
  }

  if (!VALID_ROLES.includes(role)) {
    return res.status(401).json({ error: `Invalid role "${role}". Must be one of: ${VALID_ROLES.join(', ')}` });
  }

  req.user = { email, role };
  next();
}

/**
 * Returns middleware that allows only specified roles.
 * Example: requireRole('manager', 'admin')
 */
function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Unauthenticated.' });
    }
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        error: `Forbidden. Action requires one of: ${roles.join(', ')}. Your role: ${req.user.role}`,
      });
    }
    next();
  };
}

module.exports = { authMiddleware, requireRole };
