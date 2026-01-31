const mongoose = require('mongoose');

const resourceSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Resource name is required'],
    trim: true,
    maxlength: [100, 'Name cannot exceed 100 characters']
  },
  type: {
    type: String,
    enum: ['room', 'seminar_hall', 'lab', 'auditorium', 'equipment', 'sports_facility', 'other'],
    required: true
  },
  category: {
    type: String,
    enum: ['academic', 'administrative', 'sports', 'cultural', 'technical', 'general'],
    required: true
  },
  description: {
    type: String,
    maxlength: [500, 'Description cannot exceed 500 characters']
  },
  location: {
    building: {
      type: String,
      required: true
    },
    floor: {
      type: String
    },
    roomNumber: {
      type: String
    },
    coordinates: {
      latitude: Number,
      longitude: Number
    }
  },
  capacity: {
    type: Number,
    min: [1, 'Capacity must be at least 1'],
    required: function() { return ['room', 'seminar_hall', 'lab', 'auditorium', 'sports_facility'].includes(this.type); }
  },
  specifications: {
    // For rooms/halls
    hasProjector: {
      type: Boolean,
      default: false
    },
    hasWhiteboard: {
      type: Boolean,
      default: false
    },
    hasSoundSystem: {
      type: Boolean,
      default: false
    },
    hasAirConditioning: {
      type: Boolean,
      default: false
    },
    hasWiFi: {
      type: Boolean,
      default: true
    },
    // For equipment
    brand: String,
    model: String,
    serialNumber: String,
    purchaseDate: Date,
    warrantyExpiry: Date,
    // For labs
    computers: Number,
    software: [String],
    // For sports facilities
    sportType: String,
    surface: String,
    lighting: Boolean
  },
  availability: {
    // General availability rules
    availableDays: [{
      type: String,
      enum: ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday']
    }],
    startTime: {
      type: String,
      match: [/^([01]?[0-9]|2[0-3]):[0-5][0-9]$/, 'Please enter a valid time format (HH:MM)']
    },
    endTime: {
      type: String,
      match: [/^([01]?[0-9]|2[0-3]):[0-5][0-9]$/, 'Please enter a valid time format (HH:MM)']
    },
    // Blackout dates (when resource is unavailable)
    blackoutDates: [{
      startDate: Date,
      endDate: Date,
      reason: String
    }]
  },
  bookingRules: {
    requiresApproval: {
      type: Boolean,
      default: true
    },
    maxBookingDuration: {
      type: Number, // in hours
      default: 3
    },
    minBookingDuration: {
      type: Number, // in hours
      default: 0.5
    },
    maxAdvanceBooking: {
      type: Number, // in days
      default: 30
    },
    allowedRoles: [{
      type: String,
      enum: ['student', 'staff', 'admin']
    }],
    restrictedTo: [{
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Club'
    }]
  },
  pricing: {
    isFree: {
      type: Boolean,
      default: true
    },
    hourlyRate: {
      type: Number,
      min: 0,
      default: 0
    },
    depositRequired: {
      type: Number,
      min: 0,
      default: 0
    }
  },
  images: [{
    type: String
  }],
  documents: [{
    name: String,
    url: String,
    type: {
      type: String,
      enum: ['manual', 'policy', 'safety', 'other']
    }
  }],
  maintenance: {
    lastMaintenance: Date,
    nextMaintenance: Date,
    maintenanceInterval: {
      type: Number, // in days
      default: 30
    },
    maintenanceNotes: String
  },
  status: {
    type: String,
    enum: ['available', 'maintenance', 'unavailable', 'retired'],
    default: 'available'
  },
  managedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  statistics: {
    totalBookings: {
      type: Number,
      default: 0
    },
    utilizationRate: {
      type: Number,
      default: 0
    },
    averageRating: {
      type: Number,
      default: 0
    }
  },
  isActive: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true
});

// Index for searching resources
resourceSchema.index({ name: 'text', description: 'text' });
resourceSchema.index({ type: 1 });
resourceSchema.index({ category: 1 });
resourceSchema.index({ status: 1 });
resourceSchema.index({ 'location.building': 1 });

// Method to check availability for a time slot
resourceSchema.methods.isAvailable = function(startDate, endDate) {
  // Check if resource is currently available
  if (this.status !== 'available') {
    return false;
  }

  // Check blackout dates
  for (const blackout of this.availability.blackoutDates) {
    if (startDate <= blackout.endDate && endDate >= blackout.startDate) {
      return false;
    }
  }

  // Check day of week availability
  const dayOfWeek = startDate.toLocaleLowerCase().slice(0, 3);
  if (!this.availability.availableDays.includes(dayOfWeek)) {
    return false;
  }

  // Check time availability
  const startTime = startDate.toTimeString().slice(0, 5);
  const endTime = endDate.toTimeString().slice(0, 5);
  
  if (startTime < this.availability.startTime || endTime > this.availability.endTime) {
    return false;
  }

  return true;
};

// Method to get utilization statistics
resourceSchema.methods.getUtilizationStats = async function() {
  const Booking = mongoose.model('Booking');
  const now = new Date();
  const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
  
  const recentBookings = await Booking.find({
    resource: this._id,
    startDate: { $gte: thirtyDaysAgo },
    status: 'confirmed'
  });

  const totalHours = recentBookings.reduce((total, booking) => {
    const duration = (booking.endDate - booking.startDate) / (1000 * 60 * 60);
    return total + duration;
  }, 0);

  const possibleHours = 30 * 8; // 30 days * 8 hours per day
  const utilizationRate = possibleHours > 0 ? (totalHours / possibleHours) * 100 : 0;

  return {
    totalBookings: recentBookings.length,
    totalHours: Math.round(totalHours * 100) / 100,
    utilizationRate: Math.round(utilizationRate * 100) / 100
  };
};

module.exports = mongoose.model('Resource', resourceSchema);
