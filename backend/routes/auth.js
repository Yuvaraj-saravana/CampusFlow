const express = require('express');
const authController = require('../controllers/authController');
const { authenticate } = require('../middleware/auth');
const {
  validateUserRegistration,
  validateUserLogin,
  validateOTPVerification,
  validateOTPSend,
  validatePasswordReset
} = require('../middleware/validation');

const router = express.Router();

// Registration and Email Verification
router.post('/register', validateUserRegistration, authController.register);
router.post('/verify-email', validateOTPVerification, authController.verifyEmail);
router.post('/resend-otp', validateOTPSend, authController.resendOTP);

// Authentication
router.post('/login', validateUserLogin, authController.login);
router.post('/refresh-token', authController.refreshToken);

// Password Management
router.post('/forgot-password', validateOTPSend, authController.forgotPassword);
router.post('/reset-password', validatePasswordReset, authController.resetPassword);
router.post('/change-password', authenticate, authController.changePassword);

// Profile
router.get('/profile', authenticate, authController.getProfile);
router.post('/logout', authenticate, authController.logout);

module.exports = router;
