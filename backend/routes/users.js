const express = require('express');
const userController = require('../controllers/userController');
const { authenticate, authorize } = require('../middleware/auth');
const { validateUserUpdate, validateMongoId, validatePagination } = require('../middleware/validation');
const multer = require('multer');
const path = require('path');

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, 'uploads/');
  },
  filename: function (req, file, cb) {
    cb(null, Date.now() + '-' + Math.round(Math.random() * 1E9) + path.extname(file.originalname));
  }
});

const upload = multer({
  storage: storage,
  limits: {
    fileSize: 5 * 1024 * 1024 // 5MB limit
  },
  fileFilter: function (req, file, cb) {
    const allowedTypes = /jpeg|jpg|png|gif/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);

    if (mimetype && extname) {
      return cb(null, true);
    } else {
      cb(new Error('Only image files are allowed'));
    }
  }
});

const router = express.Router();

// Public routes (with authentication)
router.get('/dashboard', authenticate, userController.getUserDashboard);
router.get('/profile', authenticate, userController.getProfile);
router.put('/profile', authenticate, validateUserUpdate, userController.updateProfile);
router.post('/profile-picture', authenticate, upload.single('profilePicture'), userController.uploadProfilePicture);
router.get('/search', authenticate, userController.searchUsers);

// Admin only routes
router.get('/', authenticate, authorize('admin'), validatePagination, userController.getAllUsers);
router.get('/stats', authenticate, authorize('admin'), userController.getUserStats);
router.get('/:id', authenticate, validateMongoId('id'), userController.getUserById);
router.put('/:id/role', authenticate, authorize('admin'), validateMongoId('id'), userController.updateUserRole);
router.put('/:id/deactivate', authenticate, authorize('admin'), validateMongoId('id'), userController.deactivateUser);
router.put('/:id/activate', authenticate, authorize('admin'), validateMongoId('id'), userController.activateUser);

module.exports = router;
