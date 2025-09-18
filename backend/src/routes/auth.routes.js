const express = require('express');
const router = express.Router();
const { google } = require('googleapis');
const GoogleAuthService = require('../config/google.config');
const User = require('../models/user.model');
const jwt = require('jsonwebtoken');

const authService = new GoogleAuthService();

const generateJWT = (userId) => {
  return jwt.sign(
    { userId },
    process.env.JWT_SECRET || 'your-secret-key',
    { expiresIn: '7d' }
  );
};

router.get('/auth/google', (req, res) => {
  const state = Buffer.from(JSON.stringify({
    returnUrl: req.query.returnUrl || '/dashboard'
  })).toString('base64');

  const authUrl = authService.getAuthUrl(state);
  res.redirect(authUrl);
});

router.get('/auth/google/callback', async (req, res) => {
  const { code, state } = req.query;

  try {
    const stateData = state ? JSON.parse(Buffer.from(state, 'base64').toString()) : {};

    const tokens = await authService.getTokens(code);

    authService.setCredentials(tokens);
    const oauth2 = google.oauth2({ version: 'v2', auth: authService.oauth2Client });
    const { data } = await oauth2.userinfo.get();

    let user = await User.findByGoogleId(data.id);

    if (!user) {
      user = await User.create({
        email: data.email,
        name: data.name,
        googleId: data.id,
        profilePicture: data.picture,
        tokens: {
          access_token: tokens.access_token,
          refresh_token: tokens.refresh_token,
          expiry_date: tokens.expiry_date,
          scope: tokens.scope
        }
      });
    } else {
      await user.updateTokens({
        access_token: tokens.access_token,
        refresh_token: tokens.refresh_token,
        expiry_date: tokens.expiry_date,
        scope: tokens.scope
      });
    }

    user.stats.lastActive = Date.now();
    await user.save();

    const jwtToken = generateJWT(user._id);

    res.redirect(`${process.env.FRONTEND_URL || 'http://localhost:3000'}${stateData.returnUrl}?token=${jwtToken}`);
  } catch (error) {
    console.error('OAuth error:', error);
    res.redirect(`${process.env.FRONTEND_URL || 'http://localhost:3000'}/auth/error`);
  }
});

router.post('/auth/refresh', async (req, res) => {
  try {
    const { userId } = req.user;
    const user = await User.findById(userId);

    if (!user || !user.tokens.refresh_token) {
      return res.status(401).json({ error: 'No refresh token available' });
    }

    const newTokens = await authService.refreshAccessToken(user.tokens.refresh_token);
    await user.updateTokens(newTokens);

    res.json({ success: true, tokens: newTokens });
  } catch (error) {
    console.error('Token refresh error:', error);
    res.status(500).json({ error: 'Failed to refresh token' });
  }
});

router.post('/auth/logout', async (req, res) => {
  try {
    res.json({ success: true, message: 'Logged out successfully' });
  } catch (error) {
    res.status(500).json({ error: 'Logout failed' });
  }
});

router.get('/auth/me', async (req, res) => {
  try {
    const { userId } = req.user;
    const user = await User.findById(userId).select('-tokens');

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json(user);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch user' });
  }
});

module.exports = router;