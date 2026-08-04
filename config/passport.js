require('dotenv').config();
const passport = require('passport');
const GoogleStrategy = require('passport-google-oauth20').Strategy;
const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const db = require('./db');

const googleClientId = process.env.GOOGLE_CLIENT_ID?.trim();
const googleClientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim();
const googleCallbackUrl = `${process.env.APP_URL || 'http://localhost:3005'}/auth/google/callback`;
const googleOAuthEnabled = Boolean(googleClientId && googleClientSecret);

passport.googleOAuthEnabled = googleOAuthEnabled;

if (googleOAuthEnabled) {
  passport.use(
    new GoogleStrategy(
      {
        clientID: googleClientId,
        clientSecret: googleClientSecret,
        callbackURL: googleCallbackUrl,
      },
      async (accessToken, refreshToken, profile, done) => {
        try {
          const email = profile.emails && profile.emails[0] ? profile.emails[0].value : null;
          const name = profile.displayName || 'Google User';
          const googleId = profile.id;

          if (!email) {
            return done(null, false, { message: 'Google account has no email address.' });
          }

          // 1. User already linked by Google ID
          const [byGoogle] = await db.query(
            'SELECT * FROM users WHERE google_id = ?',
            [googleId]
          );
          if (byGoogle.length > 0) {
            return done(null, byGoogle[0]);
          }

          // 2. Existing account with same email — link Google to it
          const [byEmail] = await db.query(
            'SELECT * FROM users WHERE email = ?',
            [email]
          );
          if (byEmail.length > 0) {
            await db.query(
              'UPDATE users SET google_id = ?, is_verified = true WHERE id = ?',
              [googleId, byEmail[0].id]
            );
            return done(null, { ...byEmail[0], google_id: googleId, is_verified: true });
          }

          // 3. Brand-new user — create account (Google users are auto-verified)
          // Use a random un-guessable placeholder for password (NOT NULL constraint)
          const placeholderPassword = await bcrypt.hash(
            crypto.randomBytes(32).toString('hex'),
            10
          );
          const result = await db.query(
            "INSERT INTO users (name, email, password, google_id, role, status, is_verified) VALUES (?, ?, ?, ?, 'user', 'active', true)",
            [name, email, placeholderPassword, googleId]
          );
          const newUser = {
            id: result[0].insertId,
            name,
            email,
            role: 'user',
          };
          return done(null, newUser);
        } catch (err) {
          return done(err);
        }
      }
    )
  );
}

module.exports = passport;
