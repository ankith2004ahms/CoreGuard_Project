/**
 * Simple UUID v4 generator — avoids external dependency for this utility.
 * Uses crypto.randomUUID() if available (Node 14.17+), else falls back.
 */
const crypto = require('crypto');

function v4() {
  if (typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  // Fallback for older Node versions
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (crypto.randomBytes(1)[0] & 0xf) | (c === 'x' ? 0 : 0x8);
    return r.toString(16);
  });
}

module.exports = { v4 };
