const User = require('../models/User');
const jwtUtils = require('../utils/jwtUtils');
const otpGenerator = require('../utils/otpGenerator');
const emailService = require('../utils/emailService');
const { validationResult } = require('express-validator');

class AuthController {
  async register(req, res) {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          success: false,
          message: 'Validation failed',
          errors: errors.array()
        });
      }

      const { name, email, password, department, academicYear, phone } = req.body;

      // Check if user already exists
      const existingUser = await User.findOne({ email });
      if (existingUser) {
        return res.status(400).json({
          success: false,
          message: 'User with this email already exists'
        });
      }

      // Generate OTP for email verification
      const { otp, expiresAt } = otpGenerator.generateOTPWithExpiry();

      // Create new user
      const user = new User({
        name,
        email,
        password,
        department,
        academicYear,
        phone,
        emailVerificationOTP: otp,
        emailVerificationExpires: expiresAt
      });

      await user.save();

      // Send verification email
      const emailResult = await emailService.sendOTP(email, otp, 'verification');
      
      if (!emailResult.success) {
        console.error('Failed to send verification email:', emailResult.error);
        // Don't fail registration if email fails, but log it
      }

      res.status(201).json({
        success: true,
        message: 'Registration successful. Please check your email for verification OTP.',
        data: {
          userId: user._id,
          email: user.email,
          isEmailVerified: user.isEmailVerified
        }
      });
    } catch (error) {
      console.error('Registration error:', error);
      res.status(500).json({
        success: false,
        message: 'Registration failed',
        error: error.message
      });
    }
  }

  async verifyEmail(req, res) {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          success: false,
          message: 'Validation failed',
          errors: errors.array()
        });
      }

      const { email, otp } = req.body;

      // Find user with OTP
      const user = await User.findOne({
        email,
        emailVerificationOTP: otp,
        emailVerificationExpires: { $gt: new Date() }
      }).select('+emailVerificationOTP +emailVerificationExpires');

      if (!user) {
        return res.status(400).json({
          success: false,
          message: 'Invalid or expired OTP'
        });
      }

      // Mark email as verified
      user.isEmailVerified = true;
      user.emailVerificationOTP = undefined;
      user.emailVerificationExpires = undefined;
      await user.save();

      // Send welcome email
      await emailService.sendWelcomeEmail(user.email, user.name);

      // Generate auth response
      const authResponse = jwtUtils.generateAuthResponse(user);

      res.status(200).json({
        success: true,
        message: 'Email verified successfully',
        data: authResponse
      });
    } catch (error) {
      console.error('Email verification error:', error);
      res.status(500).json({
        success: false,
        message: 'Email verification failed',
        error: error.message
      });
    }
  }

  async resendOTP(req, res) {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          success: false,
          message: 'Validation failed',
          errors: errors.array()
        });
      }

      const { email } = req.body;

      // Find user
      const user = await User.findOne({ email });
      if (!user) {
        return res.status(404).json({
          success: false,
          message: 'User not found'
        });
      }

      if (user.isEmailVerified) {
        return res.status(400).json({
          success: false,
          message: 'Email is already verified'
        });
      }

      // Generate new OTP
      const { otp, expiresAt } = otpGenerator.generateOTPWithExpiry();

      // Update user with new OTP
      user.emailVerificationOTP = otp;
      user.emailVerificationExpires = expiresAt;
      await user.save();

      // Send verification email
      const emailResult = await emailService.sendOTP(email, otp, 'verification');
      
      if (!emailResult.success) {
        return res.status(500).json({
          success: false,
          message: 'Failed to send verification email',
          error: emailResult.error
        });
      }

      res.status(200).json({
        success: true,
        message: 'Verification OTP sent to your email'
      });
    } catch (error) {
      console.error('Resend OTP error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to resend OTP',
        error: error.message
      });
    }
  }

  async login(req, res) {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          success: false,
          message: 'Validation failed',
          errors: errors.array()
        });
      }

      const { email, password } = req.body;

      // Find user with password
      const user = await User.findOne({ email }).select('+password');
      if (!user) {
        return res.status(401).json({
          success: false,
          message: 'Invalid email or password'
        });
      }

      // Check if user is active
      if (!user.isActive) {
        return res.status(401).json({
          success: false,
          message: 'Account is deactivated'
        });
      }

      // Verify password
      const isPasswordValid = await user.comparePassword(password);
      if (!isPasswordValid) {
        return res.status(401).json({
          success: false,
          message: 'Invalid email or password'
        });
      }

      // Update last login
      user.lastLogin = new Date();
      await user.save();

      // Generate auth response
      const authResponse = jwtUtils.generateAuthResponse(user);

      res.status(200).json({
        success: true,
        message: 'Login successful',
        data: authResponse
      });
    } catch (error) {
      console.error('Login error:', error);
      res.status(500).json({
        success: false,
        message: 'Login failed',
        error: error.message
      });
    }
  }

  async forgotPassword(req, res) {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          success: false,
          message: 'Validation failed',
          errors: errors.array()
        });
      }

      const { email } = req.body;

      // Find user
      const user = await User.findOne({ email });
      if (!user) {
        return res.status(404).json({
          success: false,
          message: 'User not found'
        });
      }

      // Generate OTP for password reset
      const { otp, expiresAt } = otpGenerator.generateOTPWithExpiry();

      // Update user with reset OTP
      user.resetPasswordOTP = otp;
      user.resetPasswordExpires = expiresAt;
      await user.save();

      // Send reset email
      const emailResult = await emailService.sendOTP(email, otp, 'reset');
      
      if (!emailResult.success) {
        return res.status(500).json({
          success: false,
          message: 'Failed to send reset email',
          error: emailResult.error
        });
      }

      res.status(200).json({
        success: true,
        message: 'Password reset OTP sent to your email'
      });
    } catch (error) {
      console.error('Forgot password error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to process password reset',
        error: error.message
      });
    }
  }

  async resetPassword(req, res) {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          success: false,
          message: 'Validation failed',
          errors: errors.array()
        });
      }

      const { email, otp, newPassword } = req.body;

      // Find user with valid OTP
      const user = await User.findOne({
        email,
        resetPasswordOTP: otp,
        resetPasswordExpires: { $gt: new Date() }
      }).select('+resetPasswordOTP +resetPasswordExpires');

      if (!user) {
        return res.status(400).json({
          success: false,
          message: 'Invalid or expired OTP'
        });
      }

      // Update password
      user.password = newPassword;
      user.resetPasswordOTP = undefined;
      user.resetPasswordExpires = undefined;
      await user.save();

      res.status(200).json({
        success: true,
        message: 'Password reset successful'
      });
    } catch (error) {
      console.error('Reset password error:', error);
      res.status(500).json({
        success: false,
        message: 'Password reset failed',
        error: error.message
      });
    }
  }

  async refreshToken(req, res) {
    try {
      const { refreshToken } = req.body;

      if (!refreshToken) {
        return res.status(400).json({
          success: false,
          message: 'Refresh token is required'
        });
      }

      const authResponse = await jwtUtils.refreshAccessToken(refreshToken);

      res.status(200).json({
        success: true,
        message: 'Token refreshed successfully',
        data: authResponse
      });
    } catch (error) {
      console.error('Refresh token error:', error);
      res.status(401).json({
        success: false,
        message: 'Invalid refresh token',
        error: error.message
      });
    }
  }

  async changePassword(req, res) {
    try {
      const { currentPassword, newPassword } = req.body;

      if (!currentPassword || !newPassword) {
        return res.status(400).json({
          success: false,
          message: 'Current password and new password are required'
        });
      }

      // Get user with password
      const user = await User.findById(req.user._id).select('+password');
      
      // Verify current password
      const isCurrentPasswordValid = await user.comparePassword(currentPassword);
      if (!isCurrentPasswordValid) {
        return res.status(400).json({
          success: false,
          message: 'Current password is incorrect'
        });
      }

      // Update password
      user.password = newPassword;
      await user.save();

      res.status(200).json({
        success: true,
        message: 'Password changed successfully'
      });
    } catch (error) {
      console.error('Change password error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to change password',
        error: error.message
      });
    }
  }

  async getProfile(req, res) {
    try {
      const user = await User.findById(req.user._id)
        .populate('clubs.club', 'name category logo')
        .populate('events.event', 'title startDate endDate');

      res.status(200).json({
        success: true,
        data: user.getProfile()
      });
    } catch (error) {
      console.error('Get profile error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to get profile',
        error: error.message
      });
    }
  }

  async logout(req, res) {
    try {
      // In a stateless JWT setup, logout is typically handled client-side
      // by removing the token. However, we can implement token blacklisting
      // if needed for additional security.
      
      res.status(200).json({
        success: true,
        message: 'Logout successful'
      });
    } catch (error) {
      console.error('Logout error:', error);
      res.status(500).json({
        success: false,
        message: 'Logout failed',
        error: error.message
      });
    }
  }
}

module.exports = new AuthController();
