/**
 * SSO Routes — AIMALL Backend
 *
 * TWO endpoints:
 *  1. POST /api/auth/sso/generate  — Called by AIMALL frontend (authenticated user)
 *     → Generates a SHORT-LIVED (60s) signed handoff token.
 *
 *  2. POST /api/auth/sso/handoff   — Called by the AISA frontend (incoming user)
 *     → Verifies the short-lived token, JIT-provisions the user in AIMALL's DB,
 *       and issues a full AIMALL session JWT.
 */

import express from 'express';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import UserModel from '../models/User.js';
import generateTokenAndSetCookies from '../utils/generateTokenAndSetCookies.js';
import { welcomeEmail } from '../utils/Email.js';
import { recordDeviceAndNotify } from '../utils/deviceTracking.js';

const router = express.Router();

// ─── Shared SSO secret (must match AISA backend's SSO_SECRET) ─────────────────
const getSsoSecret = () => {
  const secret = process.env.SSO_SECRET || process.env.JWT_SECRET;
  if (!secret || secret === 'fallback_secret') {
    console.warn('[SSO] WARNING: SSO_SECRET not set! Using insecure fallback.');
  }
  return secret || 'sso_fallback_secret_CHANGE_ME';
};

// ─────────────────────────────────────────────────────────────────────────────
// 1. POST /api/auth/sso/generate
//    Protected: requires a valid Bearer token (the user's existing AIMALL session)
//    Returns:  { sso_token: "..." } — a 60-second handoff token
// ─────────────────────────────────────────────────────────────────────────────
router.post('/generate', async (req, res) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Not authenticated' });
  }

  const sessionToken = authHeader.slice(7);

  let sessionPayload;
  try {
    sessionPayload = jwt.verify(sessionToken, process.env.JWT_SECRET || 'fallback_secret');
  } catch (err) {
    return res.status(401).json({ error: 'Invalid or expired session token' });
  }

  const { email, name, id } = sessionPayload;
  if (!email) {
    return res.status(400).json({ error: 'Session token missing email claim' });
  }

  // Issue a short-lived SSO handoff token (60 seconds, different audience)
  const ssoToken = jwt.sign(
    {
      sub: id || email,
      email,
      name: name || email.split('@')[0],
      iss: 'aimall',
      aud: 'sso-handoff',
    },
    getSsoSecret(),
    { expiresIn: '60s' }
  );

  console.log(`[SSO] Generated handoff token for ${email}`);
  return res.status(200).json({ sso_token: ssoToken });
});

// ─────────────────────────────────────────────────────────────────────────────
// 2. POST /api/auth/sso/handoff
//    Public (sso_token IS the proof of identity)
//    Body: { sso_token: "...", from: "aisa" }
//    Returns: { token: "...", user: {...} }
// ─────────────────────────────────────────────────────────────────────────────
router.post('/handoff', async (req, res) => {
  const { sso_token, from } = req.body;

  if (!sso_token) {
    return res.status(400).json({ error: 'Missing sso_token' });
  }

  const allowedSources = ['aisa', 'aimall'];
  if (from && !allowedSources.includes(from)) {
    return res.status(400).json({ error: `Unknown SSO source: ${from}` });
  }

  let decoded;
  try {
    decoded = jwt.verify(sso_token, getSsoSecret(), {
      audience: 'sso-handoff',
    });
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return res.status(401).json({ error: 'SSO token has expired. Please click the toggle again.' });
    }
    console.warn(`[SSO] Invalid handoff token from "${from}": ${err.message}`);
    return res.status(401).json({ error: 'Invalid SSO token', details: err.message });
  }

  const { email, name } = decoded;
  if (!email) {
    return res.status(400).json({ error: 'SSO token missing email claim' });
  }

  try {
    // JIT Provisioning
    const normalizedEmail = String(email || '').trim().toLowerCase();
    let user = await UserModel.findOne({ email: normalizedEmail });
    const isNewUser = !user;

    if (!user) {
      console.log(`[SSO] JIT provisioning AIMALL user → ${normalizedEmail} (from: ${from})`);
      const salt = await bcrypt.genSalt(10);
      const hashedPassword = await bcrypt.hash(crypto.randomBytes(20).toString('hex'), salt);
      user = await UserModel.create({
        name: name || normalizedEmail.split('@')[0],
        email: normalizedEmail,
        password: hashedPassword,
        isVerified: true,
      });
      await recordDeviceAndNotify(user, req, { isSignup: true });
      void welcomeEmail(user.name, user.email).catch(() => {});
    } else {
      user.lastLogin = new Date();
      await recordDeviceAndNotify(user, req);
    }

    // Issue a full AIMALL session JWT
    const sessionToken = generateTokenAndSetCookies(
      res,
      user._id,
      user.email,
      user.name,
      user.role || 'user'
    );

    console.log(`[SSO] ✅ AIMALL handoff successful → ${email} (from: ${from})`);

    return res.status(200).json({
      token: sessionToken,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role || 'user',
        avatar: user.avatar || null,
        token: sessionToken,
      },
    });
  } catch (err) {
    console.error('[SSO] AIMALL handoff error:', err);
    return res.status(500).json({ error: 'SSO handoff failed', details: err.message });
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// 3. POST /api/auth/sso/uwo-login
//    Called after UWO Central Auth succeeds.
//    Provisions user & session in AIMALL DB so authentication state is fully synced.
// ─────────────────────────────────────────────────────────────────────────────
router.post('/uwo-login', async (req, res) => {
  const { email, name, uwo_token } = req.body;

  if (!email) {
    return res.status(400).json({ error: 'Missing email' });
  }

  try {
    const normalizedEmail = String(email || '').trim().toLowerCase();
    let user = await UserModel.findOne({ email: normalizedEmail });

    if (!user) {
      console.log(`[UWO SSO] JIT provisioning AIMALL user → ${normalizedEmail}`);
      const salt = await bcrypt.genSalt(10);
      const hashedPassword = await bcrypt.hash(crypto.randomBytes(20).toString('hex'), salt);
      user = await UserModel.create({
        name: name || normalizedEmail.split('@')[0],
        email: normalizedEmail,
        password: hashedPassword,
        isVerified: true,
      });
      await recordDeviceAndNotify(user, req, { isSignup: true });
      void welcomeEmail(user.name, user.email).catch(() => {});
    } else {
      user.lastLogin = new Date();
      await recordDeviceAndNotify(user, req);
    }

    // Issue a full AIMALL session JWT
    const sessionToken = generateTokenAndSetCookies(
      res,
      user._id,
      user.email,
      user.name,
      user.role || 'user'
    );

    console.log(`[UWO SSO] ✅ AIMALL session created for ${email}`);

    return res.status(200).json({
      token: sessionToken,
      uwo_access_token: uwo_token,
      user: {
        id: user._id,
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role || 'user',
        avatar: user.avatar || '/User.jpeg',
        token: sessionToken,
      },
    });
  } catch (err) {
    console.error('[UWO SSO] AIMALL session creation error:', err);
    return res.status(500).json({ error: 'UWO SSO login failed', details: err.message });
  }
});

export default router;
