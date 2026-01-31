const express = require('express');
const clubController = require('../controllers/clubController');
const { authenticate, authorize } = require('../middleware/auth');
const { validateClubCreation, validateClubUpdate, validateMongoId, validatePagination } = require('../middleware/validation');

const router = express.Router();

// Public routes (with authentication)
router.get('/', authenticate, validatePagination, clubController.getAllClubs);
router.get('/my-clubs', authenticate, clubController.getMyClubs);
router.get('/stats', authenticate, authorize('admin'), clubController.getClubStats);
router.get('/:id', authenticate, validateMongoId('id'), clubController.getClubById);

// Club management routes
router.post('/', authenticate, validateClubCreation, clubController.createClub);
router.put('/:id', authenticate, validateMongoId('id'), validateClubUpdate, clubController.updateClub);

// Club membership routes
router.post('/:id/join', authenticate, validateMongoId('id'), clubController.joinClub);
router.post('/:id/leave', authenticate, validateMongoId('id'), clubController.leaveClub);
router.post('/:id/remove-member', authenticate, validateMongoId('id'), clubController.removeMember);

// Admin approval routes
router.put('/:id/approve', authenticate, authorize('admin'), validateMongoId('id'), clubController.approveClub);

module.exports = router;
