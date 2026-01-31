const jwtUtils = require('../utils/jwtUtils');
const User = require('../models/User');

const authenticate = async (req, res, next) => {
  try {
    const token = jwtUtils.extractTokenFromHeader(req.headers.authorization);
    
    if (!token) {
      return res.status(401).json({ 
        success: false,
        message: 'Access token is required' 
      });
    }

    const decoded = jwtUtils.verifyToken(token);
    const user = await User.findById(decoded.id).select('+emailVerificationOTP +resetPasswordOTP');
    
    if (!user || !user.isActive) {
      return res.status(401).json({ 
        success: false,
        message: 'Invalid token or user not found' 
      });
    }

    req.user = user;
    next();
  } catch (error) {
    return res.status(401).json({ 
      success: false,
      message: 'Invalid or expired token' 
    });
  }
};

const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ 
        success: false,
        message: 'Authentication required' 
      });
    }

    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ 
        success: false,
        message: 'Access denied. Insufficient permissions' 
      });
    }

    next();
  };
};

const optionalAuth = async (req, res, next) => {
  try {
    const token = jwtUtils.extractTokenFromHeader(req.headers.authorization);
    
    if (token) {
      const decoded = jwtUtils.verifyToken(token);
      const user = await User.findById(decoded.id);
      
      if (user && user.isActive) {
        req.user = user;
      }
    }
    
    next();
  } catch (error) {
    // Continue without authentication for optional routes
    next();
  }
};

const checkEmailVerification = (req, res, next) => {
  if (!req.user.isEmailVerified) {
    return res.status(403).json({ 
      success: false,
      message: 'Email verification required' 
    });
  }
  next();
};

const checkOwnership = (resourceField = 'user') => {
  return async (req, res, next) => {
    try {
      // Admin can access everything
      if (req.user.role === 'admin') {
        return next();
      }

      // Get the resource ID from request parameters
      const resourceId = req.params.id || req.params.resourceId || req.params.bookingId || req.params.eventId;
      
      if (!resourceId) {
        return res.status(400).json({ 
          success: false,
          message: 'Resource ID is required' 
        });
      }

      // Dynamic model loading based on route
      const modelName = req.route.path.includes('/events') ? 'Event' :
                       req.route.path.includes('/bookings') ? 'Booking' :
                       req.route.path.includes('/clubs') ? 'Club' : 'User';
      
      const Model = require(`../models/${modelName}`);
      const resource = await Model.findById(resourceId);

      if (!resource) {
        return res.status(404).json({ 
          success: false,
          message: 'Resource not found' 
        });
      }

      // Check ownership or appropriate permissions
      const resourceUser = resource[resourceField] || resource.user || resource.createdBy || resource.leader;
      
      if (resourceUser.toString() !== req.user._id.toString()) {
        // For clubs, check if user is a member or leader
        if (modelName === 'Club' && resource.isMember && resource.isMember(req.user._id)) {
          return next();
        }
        
        return res.status(403).json({ 
          success: false,
          message: 'Access denied. You do not own this resource' 
        });
      }

      req.resource = resource;
      next();
    } catch (error) {
      return res.status(500).json({ 
        success: false,
        message: 'Error checking ownership',
        error: error.message 
      });
    }
  };
};

const rateLimitByUser = (maxRequests = 100, windowMs = 15 * 60 * 1000) => {
  const requests = new Map();

  return (req, res, next) => {
    if (!req.user) {
      return next();
    }

    const userId = req.user._id.toString();
    const now = Date.now();
    const windowStart = now - windowMs;

    // Clean up old entries
    if (requests.has(userId)) {
      requests.set(userId, requests.get(userId).filter(time => time > windowStart));
    } else {
      requests.set(userId, []);
    }

    const userRequests = requests.get(userId);

    if (userRequests.length >= maxRequests) {
      return res.status(429).json({ 
        success: false,
        message: 'Too many requests. Please try again later.' 
      });
    }

    userRequests.push(now);
    next();
  };
};

module.exports = {
  authenticate,
  authorize,
  optionalAuth,
  checkEmailVerification,
  checkOwnership,
  rateLimitByUser
};
