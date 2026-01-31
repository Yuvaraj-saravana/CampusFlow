const mongoose = require('mongoose');

const eventSchema = new mongoose.Schema({
  title: {
    type: String,
    required: [true, 'Event title is required'],
    trim: true,
    maxlength: [200, 'Title cannot exceed 200 characters']
  },
  description: {
    type: String,
    required: [true, 'Event description is required'],
    maxlength: [1000, 'Description cannot exceed 1000 characters']
  },
  type: {
    type: String,
    enum: ['workshop', 'seminar', 'competition', 'cultural', 'sports', 'social', 'academic', 'other'],
    required: true
  },
  category: {
    type: String,
    enum: ['technical', 'cultural', 'sports', 'academic', 'social', 'professional'],
    required: true
  },
  organizer: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Club',
    required: true
  },
  collaboratingClubs: [{
    club: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Club'
    },
    role: {
      type: String,
      enum: ['co-organizer', 'sponsor', 'partner'],
      default: 'co-organizer'
    }
  }],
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
  venue: {
    type: String,
    required: [true, 'Venue is required'],
    trim: true
  },
  maxParticipants: {
    type: Number,
    min: [1, 'Max participants must be at least 1'],
    default: 100
  },
  currentParticipants: {
    type: Number,
    default: 0
  },
  registrationDeadline: {
    type: Date,
    required: [true, 'Registration deadline is required'],
    validate: {
      validator: function(value) {
        return value < this.startDate;
      },
      message: 'Registration deadline must be before event start date'
    }
  },
  registrationFee: {
    type: Number,
    min: [0, 'Registration fee cannot be negative'],
    default: 0
  },
  budget: {
    allocated: {
      type: Number,
      min: [0, 'Allocated budget cannot be negative'],
      default: 0
    },
    spent: {
      type: Number,
      min: [0, 'Spent budget cannot be negative'],
      default: 0
    },
    breakdown: [{
      category: String,
      amount: Number,
      description: String
    }]
  },
  status: {
    type: String,
    enum: ['draft', 'pending_approval', 'approved', 'rejected', 'ongoing', 'completed', 'cancelled'],
    default: 'draft'
  },
  approvalStatus: {
    approvedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    approvedAt: Date,
    rejectionReason: String,
    feedback: String
  },
  visibility: {
    type: String,
    enum: ['public', 'members_only', 'invite_only'],
    default: 'public'
  },
  poster: {
    type: String,
    default: ''
  },
  images: [{
    type: String
  }],
  tags: [{
    type: String,
    trim: true
  }],
  requirements: [{
    type: String,
    maxlength: [200, 'Requirement cannot exceed 200 characters']
  }],
  schedule: [{
    time: Date,
    activity: String,
    speaker: String,
    duration: Number // in minutes
  }],
  participants: [{
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    registeredAt: {
      type: Date,
      default: Date.now
    },
    status: {
      type: String,
      enum: ['registered', 'attended', 'cancelled', 'no_show'],
      default: 'registered'
    },
    paymentStatus: {
      type: String,
      enum: ['pending', 'paid', 'refunded', 'waived'],
      default: 'pending'
    },
    paymentId: String
  }],
  feedback: [{
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    rating: {
      type: Number,
      min: 1,
      max: 5
    },
    comment: String,
    submittedAt: {
      type: Date,
      default: Date.now
    }
  }],
  resources: [{
    resource: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Resource'
    },
    booking: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Booking'
    },
    purpose: String
  }],
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  isActive: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true
});

// Index for searching events
eventSchema.index({ title: 'text', description: 'text' });
eventSchema.index({ status: 1 });
eventSchema.index({ startDate: 1 });
eventSchema.index({ organizer: 1 });
eventSchema.index({ type: 1 });
eventSchema.index({ category: 1 });

// Update current participants count
eventSchema.pre('save', function(next) {
  this.currentParticipants = this.participants.length;
  next();
});

// Method to register participant
eventSchema.methods.registerParticipant = function(userId) {
  const existingParticipant = this.participants.find(p => 
    p.user.toString() === userId.toString()
  );
  
  if (!existingParticipant && this.currentParticipants < this.maxParticipants) {
    this.participants.push({
      user: userId,
      registeredAt: new Date()
    });
    this.currentParticipants = this.participants.length;
  }
  return this.save();
};

// Method to unregister participant
eventSchema.methods.unregisterParticipant = function(userId) {
  this.participants = this.participants.filter(p => 
    p.user.toString() !== userId.toString()
  );
  this.currentParticipants = this.participants.length;
  return this.save();
};

// Method to check if user is registered
eventSchema.methods.isRegistered = function(userId) {
  return this.participants.some(p => 
    p.user.toString() === userId.toString()
  );
};

// Method to check if registration is open
eventSchema.methods.isRegistrationOpen = function() {
  return new Date() < this.registrationDeadline && 
         this.currentParticipants < this.maxParticipants &&
         ['approved', 'ongoing'].includes(this.status);
};

module.exports = mongoose.model('Event', eventSchema);
