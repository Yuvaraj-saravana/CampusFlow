const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema({
  recipient: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  sender: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  title: {
    type: String,
    required: [true, 'Notification title is required'],
    trim: true,
    maxlength: [200, 'Title cannot exceed 200 characters']
  },
  message: {
    type: String,
    required: [true, 'Notification message is required'],
    maxlength: [1000, 'Message cannot exceed 1000 characters']
  },
  type: {
    type: String,
    enum: [
      'event_approval',
      'event_rejection',
      'event_reminder',
      'event_update',
      'booking_approval',
      'booking_rejection',
      'booking_reminder',
      'club_approval',
      'club_rejection',
      'club_invite',
      'system_announcement',
      'payment_reminder',
      'deadline_reminder',
      'message',
      'mention',
      'achievement',
      'other'
    ],
    required: true
  },
  priority: {
    type: String,
    enum: ['low', 'medium', 'high', 'urgent'],
    default: 'medium'
  },
  category: {
    type: String,
    enum: ['events', 'bookings', 'clubs', 'system', 'messages', 'payments', 'other'],
    required: true
  },
  relatedEntity: {
    entityType: {
      type: String,
      enum: ['Event', 'Booking', 'Club', 'User', 'Message', 'Other']
    },
    entityId: {
      type: mongoose.Schema.Types.ObjectId
    }
  },
  actionUrl: {
    type: String
  },
  actionText: {
    type: String,
    maxlength: [50, 'Action text cannot exceed 50 characters']
  },
  isRead: {
    type: Boolean,
    default: false
  },
  readAt: {
    type: Date
  },
  deliveryMethods: {
    inApp: {
      type: Boolean,
      default: true
    },
    email: {
      type: Boolean,
      default: false
    },
    sms: {
      type: Boolean,
      default: false
    },
    push: {
      type: Boolean,
      default: true
    }
  },
  deliveryStatus: {
    inApp: {
      delivered: {
        type: Boolean,
        default: false
      },
      deliveredAt: Date
    },
    email: {
      delivered: {
        type: Boolean,
        default: false
      },
      deliveredAt: Date,
      error: String
    },
    sms: {
      delivered: {
        type: Boolean,
        default: false
      },
      deliveredAt: Date,
      error: String
    },
    push: {
      delivered: {
        type: Boolean,
        default: false
      },
      deliveredAt: Date,
      error: String
    }
  },
  metadata: {
    // Additional data that might be needed for the notification
    type: mongoose.Schema.Types.Mixed
  },
  expiresAt: {
    type: Date
  },
  scheduledFor: {
    type: Date
  },
  isScheduled: {
    type: Boolean,
    default: false
  },
  retryCount: {
    type: Number,
    default: 0
  },
  maxRetries: {
    type: Number,
    default: 3
  }
}, {
  timestamps: true
});

// Index for efficient querying
notificationSchema.index({ recipient: 1, isRead: 1 });
notificationSchema.index({ type: 1 });
notificationSchema.index({ category: 1 });
notificationSchema.index({ createdAt: -1 });
notificationSchema.index({ scheduledFor: 1 });
notificationSchema.index({ expiresAt: 1 });

// Pre-save middleware
notificationSchema.pre('save', function(next) {
  // Set expiration date if not provided (30 days from creation)
  if (!this.expiresAt) {
    this.expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
  }
  
  // Mark as read if readAt is set
  if (this.readAt && !this.isRead) {
    this.isRead = true;
  }
  
  next();
});

// Method to mark as read
notificationSchema.methods.markAsRead = function() {
  this.isRead = true;
  this.readAt = new Date();
  return this.save();
};

// Method to mark as unread
notificationSchema.methods.markAsUnread = function() {
  this.isRead = false;
  this.readAt = undefined;
  return this.save();
};

// Method to schedule notification
notificationSchema.methods.schedule = function(scheduledFor) {
  this.scheduledFor = scheduledFor;
  this.isScheduled = true;
  return this.save();
};

// Method to check if notification is expired
notificationSchema.methods.isExpired = function() {
  return this.expiresAt && new Date() > this.expiresAt;
};

// Method to get notification summary
notificationSchema.methods.getSummary = function() {
  return {
    id: this._id,
    title: this.title,
    message: this.message.length > 100 ? this.message.substring(0, 100) + '...' : this.message,
    type: this.type,
    priority: this.priority,
    isRead: this.isRead,
    createdAt: this.createdAt,
    actionUrl: this.actionUrl,
    actionText: this.actionText
  };
};

// Static method to create notification
notificationSchema.statics.createNotification = async function(data) {
  const notification = new this(data);
  
  // Schedule if scheduledFor is provided
  if (notification.scheduledFor && notification.scheduledFor > new Date()) {
    notification.isScheduled = true;
  }
  
  return await notification.save();
};

// Static method to get unread notifications count
notificationSchema.statics.getUnreadCount = async function(userId) {
  return await this.countDocuments({
    recipient: userId,
    isRead: false,
    expiresAt: { $gt: new Date() }
  });
};

// Static method to mark all as read for user
notificationSchema.statics.markAllAsRead = async function(userId) {
  return await this.updateMany(
    { recipient: userId, isRead: false },
    { isRead: true, readAt: new Date() }
  );
};

// Static method to cleanup expired notifications
notificationSchema.statics.cleanupExpired = async function() {
  return await this.deleteMany({
    expiresAt: { $lt: new Date() }
  });
};

// Static method to get scheduled notifications ready to send
notificationSchema.statics.getScheduledNotifications = async function() {
  return await this.find({
    isScheduled: true,
    scheduledFor: { $lte: new Date() },
    'deliveryStatus.inApp.delivered': false
  }).populate('recipient sender');
};

module.exports = mongoose.model('Notification', notificationSchema);
