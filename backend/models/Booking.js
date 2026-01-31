const mongoose = require('mongoose');

const bookingSchema = new mongoose.Schema({
  resource: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Resource',
    required: true
  },
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  event: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Event'
  },
  club: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Club'
  },
  title: {
    type: String,
    required: [true, 'Booking title is required'],
    trim: true,
    maxlength: [200, 'Title cannot exceed 200 characters']
  },
  description: {
    type: String,
    maxlength: [500, 'Description cannot exceed 500 characters']
  },
  startDate: {
    type: Date,
    required: [true, 'Start date is required']
  },
  endDate: {
    type: Date,
    required: [true, 'End date is required'],
    validate: {
      validator: function(value) {
        return value > this.startDate;
      },
      message: 'End date must be after start date'
    }
  },
  duration: {
    type: Number, // in hours
    required: true,
    min: [0.5, 'Minimum booking duration is 30 minutes']
  },
  status: {
    type: String,
    enum: ['pending', 'confirmed', 'rejected', 'cancelled', 'completed'],
    default: 'pending'
  },
  approvalStatus: {
    approvedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    approvedAt: Date,
    rejectionReason: String,
    autoApproved: {
      type: Boolean,
      default: false
    }
  },
  priority: {
    type: String,
    enum: ['low', 'medium', 'high', 'urgent'],
    default: 'medium'
  },
  purpose: {
    type: String,
    enum: ['event', 'meeting', 'class', 'practice', 'maintenance', 'other'],
    required: true
  },
  expectedAttendees: {
    type: Number,
    min: [1, 'Expected attendees must be at least 1'],
    max: 1000
  },
  requirements: [{
    type: String,
    maxlength: [200, 'Requirement cannot exceed 200 characters']
  }],
  specialRequests: [{
    type: String,
    maxlength: [300, 'Special request cannot exceed 300 characters']
  }],
  cost: {
    bookingFee: {
      type: Number,
      min: 0,
      default: 0
    },
    deposit: {
      type: Number,
      min: 0,
      default: 0
    },
    totalCost: {
      type: Number,
      min: 0,
      default: 0
    },
    paymentStatus: {
      type: String,
      enum: ['pending', 'paid', 'refunded', 'waived'],
      default: 'pending'
    },
    paymentId: String,
    paidAt: Date
  },
  setup: {
    needsSetup: {
      type: Boolean,
      default: false
    },
    setupTime: {
      type: Number, // in minutes before start
      default: 0
    },
    cleanupTime: {
      type: Number, // in minutes after end
      default: 0
    },
    setupRequirements: [String]
  },
  recurring: {
    isRecurring: {
      type: Boolean,
      default: false
    },
    frequency: {
      type: String,
      enum: ['daily', 'weekly', 'monthly'],
      default: 'weekly'
    },
    endDate: Date,
    occurrences: [{
      startDate: Date,
      endDate: Date,
      status: {
        type: String,
        enum: ['pending', 'confirmed', 'cancelled'],
        default: 'pending'
      }
    }]
  },
  conflictResolution: {
    hasConflict: {
      type: Boolean,
      default: false
    },
    conflictingBookings: [{
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Booking'
    }],
    resolution: String,
    resolvedAt: Date
  },
  feedback: {
    rating: {
      type: Number,
      min: 1,
      max: 5
    },
    comment: String,
    issues: [String],
    submittedAt: Date
  },
  usage: {
    actualStartTime: Date,
    actualEndTime: Date,
    actualAttendees: Number,
    issues: [String],
    notes: String
  },
  reminders: [{
    type: {
      type: String,
      enum: ['email', 'sms', 'notification'],
      default: 'notification'
    },
    sent: {
      type: Boolean,
      default: false
    },
    scheduledFor: Date,
    sentAt: Date
  }],
  cancellation: {
    cancelledBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    cancelledAt: Date,
    reason: String,
    refundProcessed: {
      type: Boolean,
      default: false
    }
  },
  modificationHistory: [{
    modifiedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    modifiedAt: {
      type: Date,
      default: Date.now
    },
    changes: [{
      field: String,
      oldValue: mongoose.Schema.Types.Mixed,
      newValue: mongoose.Schema.Types.Mixed
    }]
  }],
  isActive: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true
});

// Index for searching bookings
bookingSchema.index({ resource: 1, startDate: 1 });
bookingSchema.index({ user: 1 });
bookingSchema.index({ status: 1 });
bookingSchema.index({ startDate: 1, endDate: 1 });
bookingSchema.index({ event: 1 });
bookingSchema.index({ club: 1 });

// Pre-save middleware to calculate duration
bookingSchema.pre('save', function(next) {
  if (this.startDate && this.endDate) {
    this.duration = (this.endDate - this.startDate) / (1000 * 60 * 60);
  }
  next();
});

// Pre-save middleware to calculate total cost
bookingSchema.pre('save', function(next) {
  if (this.cost.bookingFee !== undefined && this.cost.deposit !== undefined) {
    this.cost.totalCost = this.cost.bookingFee + this.cost.deposit;
  }
  next();
});

// Method to check for conflicts
bookingSchema.methods.checkConflicts = async function() {
  const Booking = mongoose.model('Booking');
  
  const conflictingBookings = await Booking.find({
    _id: { $ne: this._id },
    resource: this.resource,
    status: { $in: ['pending', 'confirmed'] },
    $or: [
      {
        startDate: { $lt: this.endDate },
        endDate: { $gt: this.startDate }
      }
    ]
  }).populate('resource');

  return conflictingBookings;
};

// Method to approve booking
bookingSchema.methods.approve = function(approvedBy, autoApproved = false) {
  this.status = 'confirmed';
  this.approvalStatus.approvedBy = approvedBy;
  this.approvalStatus.approvedAt = new Date();
  this.approvalStatus.autoApproved = autoApproved;
  return this.save();
};

// Method to reject booking
bookingSchema.methods.reject = function(approvedBy, reason) {
  this.status = 'rejected';
  this.approvalStatus.approvedBy = approvedBy;
  this.approvalStatus.approvedAt = new Date();
  this.approvalStatus.rejectionReason = reason;
  return this.save();
};

// Method to cancel booking
bookingSchema.methods.cancel = function(cancelledBy, reason) {
  this.status = 'cancelled';
  this.cancellation.cancelledBy = cancelledBy;
  this.cancellation.cancelledAt = new Date();
  this.cancellation.reason = reason;
  return this.save();
};

// Method to check if booking can be modified
bookingSchema.methods.canModify = function(userId, userRole) {
  // Admin can modify any booking
  if (userRole === 'admin') return true;
  
  // User can modify their own pending bookings
  if (this.user.toString() === userId.toString() && this.status === 'pending') {
    return true;
  }
  
  // Staff can modify bookings for their clubs
  if (userRole === 'staff' && this.club) {
    // Check if user is leader of the club
    // This would need to be implemented based on club membership logic
    return true;
  }
  
  return false;
};

// Method to add modification history
bookingSchema.methods.addModification = function(modifiedBy, changes) {
  this.modificationHistory.push({
    modifiedBy,
    modifiedAt: new Date(),
    changes
  });
  return this.save();
};

module.exports = mongoose.model('Booking', bookingSchema);
