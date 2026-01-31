const { body, param, query, validationResult } = require('express-validator');

const handleValidationErrors = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors: errors.array().map(error => ({
        field: error.path,
        message: error.msg,
        value: error.value
      }))
    });
  }
  next();
};

// User validation rules
const validateUserRegistration = [
  body('name')
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Name must be between 2 and 100 characters'),
  body('email')
    .isEmail()
    .normalizeEmail()
    .withMessage('Please provide a valid email address'),
  body('password')
    .isLength({ min: 6 })
    .withMessage('Password must be at least 6 characters long')
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/)
    .withMessage('Password must contain at least one uppercase letter, one lowercase letter, and one number'),
  body('department')
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Department must be between 2 and 100 characters'),
  body('academicYear')
    .optional()
    .trim()
    .isLength({ min: 1, max: 20 })
    .withMessage('Academic year must be between 1 and 20 characters'),
  body('phone')
    .optional()
    .isMobilePhone()
    .withMessage('Please provide a valid phone number'),
  handleValidationErrors
];

const validateUserLogin = [
  body('email')
    .isEmail()
    .normalizeEmail()
    .withMessage('Please provide a valid email address'),
  body('password')
    .notEmpty()
    .withMessage('Password is required'),
  handleValidationErrors
];

const validateUserUpdate = [
  body('name')
    .optional()
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Name must be between 2 and 100 characters'),
  body('department')
    .optional()
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Department must be between 2 and 100 characters'),
  body('academicYear')
    .optional()
    .trim()
    .isLength({ min: 1, max: 20 })
    .withMessage('Academic year must be between 1 and 20 characters'),
  body('phone')
    .optional()
    .isMobilePhone()
    .withMessage('Please provide a valid phone number'),
  handleValidationErrors
];

// Club validation rules
const validateClubCreation = [
  body('name')
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Club name must be between 2 and 100 characters'),
  body('description')
    .trim()
    .isLength({ min: 10, max: 500 })
    .withMessage('Description must be between 10 and 500 characters'),
  body('category')
    .isIn(['academic', 'cultural', 'sports', 'technical', 'social', 'arts', 'other'])
    .withMessage('Invalid club category'),
  handleValidationErrors
];

const validateClubUpdate = [
  body('name')
    .optional()
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Club name must be between 2 and 100 characters'),
  body('description')
    .optional()
    .trim()
    .isLength({ min: 10, max: 500 })
    .withMessage('Description must be between 10 and 500 characters'),
  body('category')
    .optional()
    .isIn(['academic', 'cultural', 'sports', 'technical', 'social', 'arts', 'other'])
    .withMessage('Invalid club category'),
  handleValidationErrors
];

// Event validation rules
const validateEventCreation = [
  body('title')
    .trim()
    .isLength({ min: 3, max: 200 })
    .withMessage('Event title must be between 3 and 200 characters'),
  body('description')
    .trim()
    .isLength({ min: 10, max: 1000 })
    .withMessage('Description must be between 10 and 1000 characters'),
  body('type')
    .isIn(['workshop', 'seminar', 'competition', 'cultural', 'sports', 'social', 'academic', 'other'])
    .withMessage('Invalid event type'),
  body('category')
    .isIn(['technical', 'cultural', 'sports', 'academic', 'social', 'professional'])
    .withMessage('Invalid event category'),
  body('startDate')
    .isISO8601()
    .withMessage('Please provide a valid start date'),
  body('endDate')
    .isISO8601()
    .withMessage('Please provide a valid end date'),
  body('venue')
    .trim()
    .isLength({ min: 2, max: 200 })
    .withMessage('Venue must be between 2 and 200 characters'),
  body('maxParticipants')
    .isInt({ min: 1, max: 1000 })
    .withMessage('Max participants must be between 1 and 1000'),
  body('registrationDeadline')
    .isISO8601()
    .withMessage('Please provide a valid registration deadline'),
  body('registrationFee')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Registration fee must be a positive number'),
  handleValidationErrors
];

// Resource validation rules
const validateResourceCreation = [
  body('name')
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Resource name must be between 2 and 100 characters'),
  body('type')
    .isIn(['room', 'seminar_hall', 'lab', 'auditorium', 'equipment', 'sports_facility', 'other'])
    .withMessage('Invalid resource type'),
  body('category')
    .isIn(['academic', 'administrative', 'sports', 'cultural', 'technical', 'general'])
    .withMessage('Invalid resource category'),
  body('location.building')
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Building name must be between 2 and 100 characters'),
  body('capacity')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Capacity must be at least 1'),
  handleValidationErrors
];

// Booking validation rules
const validateBookingCreation = [
  body('resource')
    .isMongoId()
    .withMessage('Invalid resource ID'),
  body('title')
    .trim()
    .isLength({ min: 3, max: 200 })
    .withMessage('Booking title must be between 3 and 200 characters'),
  body('description')
    .optional()
    .trim()
    .isLength({ max: 500 })
    .withMessage('Description cannot exceed 500 characters'),
  body('startDate')
    .isISO8601()
    .withMessage('Please provide a valid start date'),
  body('endDate')
    .isISO8601()
    .withMessage('Please provide a valid end date'),
  body('purpose')
    .isIn(['event', 'meeting', 'class', 'practice', 'maintenance', 'other'])
    .withMessage('Invalid booking purpose'),
  body('expectedAttendees')
    .optional()
    .isInt({ min: 1, max: 1000 })
    .withMessage('Expected attendees must be between 1 and 1000'),
  handleValidationErrors
];

// Message validation rules
const validateMessageCreation = [
  body('content')
    .trim()
    .isLength({ min: 1, max: 2000 })
    .withMessage('Message content must be between 1 and 2000 characters'),
  body('type')
    .optional()
    .isIn(['text', 'image', 'file', 'link', 'system'])
    .withMessage('Invalid message type'),
  body('recipient')
    .optional()
    .isMongoId()
    .withMessage('Invalid recipient ID'),
  body('group')
    .optional()
    .isMongoId()
    .withMessage('Invalid group ID'),
  handleValidationErrors
];

// Notification validation rules
const validateNotificationCreation = [
  body('title')
    .trim()
    .isLength({ min: 2, max: 200 })
    .withMessage('Notification title must be between 2 and 200 characters'),
  body('message')
    .trim()
    .isLength({ min: 2, max: 1000 })
    .withMessage('Notification message must be between 2 and 1000 characters'),
  body('type')
    .isIn(['event_approval', 'event_rejection', 'event_reminder', 'event_update', 'booking_approval', 'booking_rejection', 'booking_reminder', 'club_approval', 'club_rejection', 'club_invite', 'system_announcement', 'payment_reminder', 'deadline_reminder', 'message', 'mention', 'achievement', 'other'])
    .withMessage('Invalid notification type'),
  body('priority')
    .optional()
    .isIn(['low', 'medium', 'high', 'urgent'])
    .withMessage('Invalid priority level'),
  handleValidationErrors
];

// OTP validation rules
const validateOTPVerification = [
  body('email')
    .isEmail()
    .normalizeEmail()
    .withMessage('Please provide a valid email address'),
  body('otp')
    .isLength({ min: 6, max: 6 })
    .isNumeric()
    .withMessage('OTP must be a 6-digit number'),
  handleValidationErrors
];

const validateOTPSend = [
  body('email')
    .isEmail()
    .normalizeEmail()
    .withMessage('Please provide a valid email address'),
  handleValidationErrors
];

// Password reset validation
const validatePasswordReset = [
  body('email')
    .isEmail()
    .normalizeEmail()
    .withMessage('Please provide a valid email address'),
  body('otp')
    .isLength({ min: 6, max: 6 })
    .isNumeric()
    .withMessage('OTP must be a 6-digit number'),
  body('newPassword')
    .isLength({ min: 6 })
    .withMessage('Password must be at least 6 characters long')
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/)
    .withMessage('Password must contain at least one uppercase letter, one lowercase letter, and one number'),
  handleValidationErrors
];

// Parameter validation
const validateMongoId = (paramName = 'id') => [
  param(paramName)
    .isMongoId()
    .withMessage(`Invalid ${paramName}`),
  handleValidationErrors
];

// Query validation
const validatePagination = [
  query('page')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Page must be a positive integer'),
  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('Limit must be between 1 and 100'),
  query('sort')
    .optional()
    .isIn(['createdAt', '-createdAt', 'name', '-name', 'startDate', '-startDate'])
    .withMessage('Invalid sort field'),
  handleValidationErrors
];

module.exports = {
  validateUserRegistration,
  validateUserLogin,
  validateUserUpdate,
  validateClubCreation,
  validateClubUpdate,
  validateEventCreation,
  validateResourceCreation,
  validateBookingCreation,
  validateMessageCreation,
  validateNotificationCreation,
  validateOTPVerification,
  validateOTPSend,
  validatePasswordReset,
  validateMongoId,
  validatePagination
};
