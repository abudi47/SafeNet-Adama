const router = require('express').Router();
const { body } = require('express-validator');
const { validate } = require('../middleware/validate');
const { authenticate, authorize } = require('../middleware/auth');
const { authLimiter } = require('../middleware/rateLimiter');
const { photoUpload } = require('../config/upload');
const ctrl = require('../controllers/auth.controller');

/**
 * @swagger
 * /api/auth/login:
 *   post:
 *     tags: [Auth]
 *     summary: Login with badge number and password
 *     description: Returns JWT access token and refresh token.
 *     security: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [badgeNumber, password]
 *             properties:
 *               badgeNumber:
 *                 type: string
 *                 example: POL-001
 *               password:
 *                 type: string
 *                 example: Admin@2026
 *     responses:
 *       200:
 *         description: Login successful
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   type: object
 *                   properties:
 *                     token:
 *                       type: string
 *                     refreshToken:
 *                       type: string
 *                     user:
 *                       $ref: '#/components/schemas/User'
 *       401:
 *         description: Invalid credentials
 *       429:
 *         description: Too many login attempts
 */
router.post(
  '/login',
  authLimiter,
  [
    body('badgeNumber').notEmpty().withMessage('Badge number is required'),
    body('password').notEmpty().withMessage('Password is required'),
  ],
  validate,
  ctrl.login
);

/**
 * @swagger
 * /api/auth/register:
 *   post:
 *     tags: [Auth]
 *     summary: Register a new user account
 *     description: Admin-only. Creates a new officer/investigator/cso/commander/admin account.
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [badgeNumber, fullName, email, password, role, stationId]
 *             properties:
 *               badgeNumber:
 *                 type: string
 *                 example: POL-100
 *               fullName:
 *                 type: string
 *                 example: Kedir Mohammed
 *               email:
 *                 type: string
 *                 example: kedir.off@safenet.gov.et
 *               password:
 *                 type: string
 *                 example: Officer@2026
 *               role:
 *                 type: string
 *                 enum: [officer, investigator, admin, commander, cso]
 *               stationId:
 *                 type: string
 *               phone:
 *                 type: string
 *               rank:
 *                 type: string
 *     responses:
 *       201:
 *         description: User registered
 *       400:
 *         $ref: '#/components/responses/ValidationError'
 *       401:
 *         $ref: '#/components/responses/Unauthorized'
 *       403:
 *         $ref: '#/components/responses/Forbidden'
 *       409:
 *         description: Badge number or email already exists
 */
router.post(
  '/register',
  authenticate,
  authorize('admin', 'commander'),
  [
    body('badgeNumber').notEmpty().withMessage('Badge number is required'),
    body('fullName').notEmpty().withMessage('Full name is required'),
    body('email').isEmail().withMessage('Valid email is required'),
    body('password')
      .isLength({ min: 8 })
      .withMessage('Password must be at least 8 characters')
      .matches(/[A-Z]/)
      .withMessage('Password must contain an uppercase letter')
      .matches(/[0-9]/)
      .withMessage('Password must contain a number'),
    body('role').isIn(['officer', 'investigator', 'admin', 'commander', 'cso']).withMessage('Invalid role'),
    body('stationId').isMongoId().withMessage('Valid station ID is required'),
  ],
  validate,
  ctrl.register
);

/**
 * @swagger
 * /api/auth/me:
 *   get:
 *     tags: [Auth]
 *     summary: Get current user profile
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Current user data
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   $ref: '#/components/schemas/User'
 *       401:
 *         $ref: '#/components/responses/Unauthorized'
 */
router.get('/me', authenticate, ctrl.getMe);

/**
 * @swagger
 * /api/auth/password:
 *   put:
 *     tags: [Auth]
 *     summary: Change own password
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [currentPassword, newPassword]
 *             properties:
 *               currentPassword:
 *                 type: string
 *               newPassword:
 *                 type: string
 *                 minLength: 8
 *     responses:
 *       200:
 *         description: Password changed
 *       400:
 *         description: Current password incorrect
 *       401:
 *         $ref: '#/components/responses/Unauthorized'
 */
router.put(
  '/password',
  authenticate,
  [
    body('currentPassword').notEmpty().withMessage('Current password is required'),
    body('newPassword')
      .isLength({ min: 8 })
      .withMessage('New password must be at least 8 characters'),
  ],
  validate,
  ctrl.changePassword
);

/**
 * @swagger
 * /api/auth/forgot-password:
 *   post:
 *     tags: [Auth]
 *     summary: Request password reset email
 *     security: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [email]
 *             properties:
 *               email:
 *                 type: string
 *                 format: email
 *     responses:
 *       200:
 *         description: Reset token generated (check server console in dev)
 *       429:
 *         description: Too many requests
 */
router.post(
  '/forgot-password',
  authLimiter,
  [body('email').isEmail().withMessage('Valid email is required')],
  validate,
  ctrl.forgotPassword
);

/**
 * @swagger
 * /api/auth/reset-password/{token}:
 *   put:
 *     tags: [Auth]
 *     summary: Reset password with token
 *     security: []
 *     parameters:
 *       - in: path
 *         name: token
 *         required: true
 *         schema:
 *           type: string
 *         description: Password reset token from forgot-password
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [newPassword]
 *             properties:
 *               newPassword:
 *                 type: string
 *                 minLength: 8
 *     responses:
 *       200:
 *         description: Password reset successful
 *       400:
 *         description: Token invalid or expired
 */
router.put(
  '/reset-password/:token',
  authLimiter,
  [
    body('newPassword')
      .isLength({ min: 8 })
      .withMessage('Password must be at least 8 characters')
      .matches(/[A-Z]/)
      .withMessage('Password must contain an uppercase letter')
      .matches(/[0-9]/)
      .withMessage('Password must contain a number'),
  ],
  validate,
  ctrl.resetPassword
);

/**
 * @swagger
 * /api/auth/refresh-token:
 *   post:
 *     tags: [Auth]
 *     summary: Refresh access token
 *     security: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [refreshToken]
 *             properties:
 *               refreshToken:
 *                 type: string
 *     responses:
 *       200:
 *         description: New tokens issued
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   type: object
 *                   properties:
 *                     token:
 *                       type: string
 *                     refreshToken:
 *                       type: string
 *       401:
 *         description: Invalid or expired refresh token
 */
router.post(
  '/refresh-token',
  [body('refreshToken').notEmpty().withMessage('Refresh token is required')],
  validate,
  ctrl.refreshToken
);

/**
 * @swagger
 * /api/auth/logout:
 *   post:
 *     tags: [Auth]
 *     summary: Logout (blacklist current token)
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Logged out successfully
 *       401:
 *         $ref: '#/components/responses/Unauthorized'
 */
router.post('/logout', authenticate, ctrl.logout);

/**
 * @swagger
 * /api/auth/avatar:
 *   patch:
 *     tags: [Auth]
 *     summary: Upload own profile avatar
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required: [avatar]
 *             properties:
 *               avatar:
 *                 type: string
 *                 format: binary
 *     responses:
 *       200:
 *         description: Avatar updated
 *       400:
 *         description: No file uploaded
 */
router.patch('/avatar', authenticate, photoUpload.single('avatar'), async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'No file uploaded' });
    }
    const { uploadFile } = require('../services/cloudinary.service');
    const result = await uploadFile(req.file, { folder: 'safenet/avatars' });
    const url = result.url || `/uploads/photos/${req.file.filename}`;
    req.user.avatar = url;
    await req.user.save();
    res.json({ success: true, data: { avatar: url } });
  } catch (err) {
    next(err);
  }
});

/**
 * @swagger
 * /api/auth/fcm-token:
 *   post:
 *     tags: [Auth]
 *     summary: Register FCM token for push notifications
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [fcmToken]
 *             properties:
 *               fcmToken:
 *                 type: string
 *                 description: Firebase Cloud Messaging device token
 *     responses:
 *       200:
 *         description: FCM token registered successfully
 *       400:
 *         description: FCM token is required
 */
router.post(
  '/fcm-token',
  authenticate,
  [body('fcmToken').notEmpty().withMessage('FCM token is required')],
  validate,
  ctrl.registerFCMToken
);

/**
 * @swagger
 * /api/auth/fcm-token:
 *   delete:
 *     tags: [Auth]
 *     summary: Remove FCM token (on logout)
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: FCM token removed successfully
 */
router.delete('/fcm-token', authenticate, ctrl.unregisterFCMToken);

module.exports = router;
