const crypto = require('crypto');

/**
 * Generates a secure 6-digit OTP string.
 */
function generateOTP() {
  return String(crypto.randomInt(100000, 999999));
}

/**
 * Returns a Date object set to `minutes` from now.
 * @param {number} minutes - Expiry duration in minutes (default 10)
 */
function otpExpiry(minutes = 10) {
  return new Date(Date.now() + minutes * 60 * 1000);
}

module.exports = { generateOTP, otpExpiry };
