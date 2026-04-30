const crypto = require('crypto');
const { User } = require('../models');
const {
  generateToken,
  generateRefreshToken,
  verifyRefreshToken,
  blacklistToken,
} = require('../middleware/auth');
const { logAudit } = require('../middleware/auditLogger');
const { sendPasswordReset } = require('../services/email.service');
const { registerFCMToken, removeFCMToken } = require('../services/notification.service');

exports.login = async (req, res, next) => {
  try {
    const { badgeNumber, password } = req.body;

    const user = await User.findOne({ badgeNumber: badgeNumber.toUpperCase() })
      .select('+passwordHash')
      .populate('stationId', 'name stationCode district');

    if (!user || !(await user.comparePassword(password))) {
      await logAudit({
        action: 'USER_LOGIN_FAILED',
        entityType: 'user',
        details: { badgeNumber, reason: 'invalid_credentials' },
        req,
      });
      return res.status(401).json({ success: false, message: 'Invalid badge number or password' });
    }

    if (user.status !== 'active') {
      return res.status(403).json({ success: false, message: 'Account is suspended or inactive' });
    }

    const token = generateToken(user);
    const refreshToken = generateRefreshToken(user);

    user.refreshToken = refreshToken;
    await user.save();

    await logAudit({
      userId: user._id,
      action: 'USER_LOGIN',
      entityType: 'user',
      entityId: user._id,
      details: { method: 'badge_password' },
      req,
    });

    res.json({
      success: true,
      data: {
        token,
        refreshToken,
        user: {
          _id: user._id,
          badgeNumber: user.badgeNumber,
          fullName: user.fullName,
          email: user.email,
          role: user.role,
          stationId: user.stationId,
          rank: user.rank,
          phone: user.phone,
        },
      },
    });
  } catch (err) {
    next(err);
  }
};

exports.register = async (req, res, next) => {
  try {
    const { badgeNumber, fullName, email, password, role, stationId, phone, rank } = req.body;

    // Commanders may only create users within their own station and may not create admins.
    if (req.user.role === 'commander') {
      const userStationId = req.user.stationId
        ? (req.user.stationId._id || req.user.stationId).toString()
        : null;
      if (!userStationId || stationId?.toString() !== userStationId) {
        return res.status(403).json({
          success: false,
          message: 'Commanders can only register users within their own station.',
        });
      }
      if (role === 'admin') {
        return res.status(403).json({
          success: false,
          message: 'Commanders cannot create admin accounts.',
        });
      }
    }

    const user = await User.create({
      badgeNumber: badgeNumber.toUpperCase(),
      fullName,
      email,
      passwordHash: password,
      role,
      stationId,
      phone,
      rank,
    });

    await logAudit({
      userId: req.user._id,
      action: 'USER_CREATED',
      entityType: 'user',
      entityId: user._id,
      details: { badgeNumber: user.badgeNumber, role: user.role },
      req,
    });

    res.status(201).json({
      success: true,
      data: { _id: user._id, badgeNumber: user.badgeNumber, fullName: user.fullName, role: user.role },
    });
  } catch (err) {
    next(err);
  }
};

exports.getMe = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id).populate('stationId', 'name stationCode district');
    res.json({ success: true, data: user });
  } catch (err) {
    next(err);
  }
};

exports.changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;

    const user = await User.findById(req.user._id).select('+passwordHash');
    if (!(await user.comparePassword(currentPassword))) {
      return res.status(400).json({ success: false, message: 'Current password is incorrect' });
    }

    user.passwordHash = newPassword;
    await user.save();

    await logAudit({
      userId: user._id,
      action: 'PASSWORD_CHANGED',
      entityType: 'user',
      entityId: user._id,
      req,
    });

    res.json({ success: true, message: 'Password changed successfully' });
  } catch (err) {
    next(err);
  }
};

exports.forgotPassword = async (req, res, next) => {
  try {
    const { email } = req.body;

    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) {
      // Don't reveal whether email exists
      return res.json({ success: true, message: 'If that email is registered, a reset link has been sent.' });
    }

    const resetToken = crypto.randomBytes(32).toString('hex');
    const hashedToken = crypto.createHash('sha256').update(resetToken).digest('hex');

    user.resetPasswordToken = hashedToken;
    user.resetPasswordExpires = Date.now() + 30 * 60 * 1000; // 30 minutes
    await user.save();

    await logAudit({
      userId: user._id,
      action: 'PASSWORD_RESET_REQUESTED',
      entityType: 'user',
      entityId: user._id,
      req,
    });

    // Frontend reset page — APP_PUBLIC_URL points at the SPA, not the API.
    const appBase = process.env.APP_PUBLIC_URL || process.env.FRONTEND_URL || `${req.protocol}://${req.get('host')}`;
    const resetUrl = `${appBase.replace(/\/+$/, '')}/reset-password/${resetToken}`;

    // Best-effort email delivery. Failure must not change the user-facing response
    // because we don't want to reveal whether the email is registered.
    sendPasswordReset(user.email, resetUrl, user.fullName).catch((err) => {
      console.error('[Auth] sendPasswordReset error:', err.message);
    });

    res.json({
      success: true,
      message: 'If that email is registered, a reset link has been sent.',
      // Dev-only convenience: surface the token so devs can test without SMTP.
      ...(process.env.NODE_ENV !== 'production' && { resetToken, resetUrl }),
    });
  } catch (err) {
    next(err);
  }
};

exports.resetPassword = async (req, res, next) => {
  try {
    const { token } = req.params;
    const { newPassword } = req.body;

    const hashedToken = crypto.createHash('sha256').update(token).digest('hex');

    const user = await User.findOne({
      resetPasswordToken: hashedToken,
      resetPasswordExpires: { $gt: Date.now() },
    }).select('+resetPasswordToken +resetPasswordExpires');

    if (!user) {
      return res.status(400).json({ success: false, message: 'Invalid or expired reset token' });
    }

    user.passwordHash = newPassword;
    user.resetPasswordToken = undefined;
    user.resetPasswordExpires = undefined;
    user.refreshToken = undefined;
    await user.save();

    await logAudit({
      userId: user._id,
      action: 'PASSWORD_RESET_COMPLETED',
      entityType: 'user',
      entityId: user._id,
      req,
    });

    res.json({ success: true, message: 'Password has been reset. Please log in with your new password.' });
  } catch (err) {
    next(err);
  }
};

exports.refreshToken = async (req, res, next) => {
  try {
    const { refreshToken } = req.body;
    if (!refreshToken) {
      return res.status(400).json({ success: false, message: 'Refresh token is required' });
    }

    let decoded;
    try {
      decoded = verifyRefreshToken(refreshToken);
    } catch (_) {
      return res.status(401).json({ success: false, message: 'Invalid or expired refresh token' });
    }

    const user = await User.findById(decoded.id).select('+refreshToken');
    if (!user || user.status !== 'active' || user.refreshToken !== refreshToken) {
      return res.status(401).json({ success: false, message: 'Refresh token revoked or user inactive' });
    }

    const newAccessToken = generateToken(user);
    const newRefreshToken = generateRefreshToken(user);

    user.refreshToken = newRefreshToken;
    await user.save();

    res.json({
      success: true,
      data: { token: newAccessToken, refreshToken: newRefreshToken },
    });
  } catch (err) {
    next(err);
  }
};

exports.logout = async (req, res, next) => {
  try {
    const header = req.headers.authorization;
    if (header?.startsWith('Bearer ')) {
      blacklistToken(header.split(' ')[1]);
    }

    if (req.user) {
      await User.findByIdAndUpdate(req.user._id, { refreshToken: undefined });
    }

    await logAudit({
      userId: req.user?._id,
      action: 'USER_LOGOUT',
      entityType: 'user',
      entityId: req.user?._id,
      req,
    });

    res.json({ success: true, message: 'Logged out successfully' });
  } catch (err) {
    next(err);
  }
};

exports.registerFCMToken = async (req, res, next) => {
  try {
    const { fcmToken } = req.body;

    if (!fcmToken) {
      return res.status(400).json({ success: false, message: 'FCM token is required' });
    }

    const success = await registerFCMToken(req.user._id, fcmToken);

    if (success) {
      await logAudit({
        userId: req.user._id,
        action: 'FCM_TOKEN_REGISTERED',
        entityType: 'user',
        entityId: req.user._id,
        req,
      });

      res.json({ success: true, message: 'FCM token registered successfully' });
    } else {
      res.status(500).json({ success: false, message: 'Failed to register FCM token' });
    }
  } catch (err) {
    next(err);
  }
};

exports.unregisterFCMToken = async (req, res, next) => {
  try {
    const success = await removeFCMToken(req.user._id);

    if (success) {
      await logAudit({
        userId: req.user._id,
        action: 'FCM_TOKEN_REMOVED',
        entityType: 'user',
        entityId: req.user._id,
        req,
      });

      res.json({ success: true, message: 'FCM token removed successfully' });
    } else {
      res.status(500).json({ success: false, message: 'Failed to remove FCM token' });
    }
  } catch (err) {
    next(err);
  }
};
