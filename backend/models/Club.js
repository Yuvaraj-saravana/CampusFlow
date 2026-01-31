const mongoose = require('mongoose');

const clubSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Club name is required'],
    trim: true,
    maxlength: [100, 'Club name cannot exceed 100 characters']
  },
  description: {
    type: String,
    required: [true, 'Club description is required'],
    maxlength: [500, 'Description cannot exceed 500 characters']
  },
  category: {
    type: String,
    required: [true, 'Club category is required'],
    enum: ['academic', 'cultural', 'sports', 'technical', 'social', 'arts', 'other']
  },
  logo: {
    type: String,
    default: ''
  },
  banner: {
    type: String,
    default: ''
  },
  leader: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  members: [{
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    role: {
      type: String,
      enum: ['member', 'coordinator', 'leader'],
      default: 'member'
    },
    joinedAt: {
      type: Date,
      default: Date.now
    }
  }],
  events: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Event'
  }],
  status: {
    type: String,
    enum: ['pending', 'approved', 'rejected', 'active'],
    default: 'pending'
  },
  approvalStatus: {
    approvedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    approvedAt: Date,
    rejectionReason: String
  },
  socialLinks: {
    website: String,
    instagram: String,
    facebook: String,
    twitter: String,
    linkedin: String
  },
  contactInfo: {
    email: String,
    phone: String,
    meetingLocation: String
  },
  rules: [{
    type: String,
    maxlength: [200, 'Rule cannot exceed 200 characters']
  }],
  achievements: [{
    title: String,
    description: String,
    date: Date,
    type: {
      type: String,
      enum: ['award', 'competition', 'milestone', 'other'],
      default: 'other'
    }
  }],
  isActive: {
    type: Boolean,
    default: true
  },
  memberCount: {
    type: Number,
    default: 0
  },
  eventCount: {
    type: Number,
    default: 0
  }
}, {
  timestamps: true
});

// Index for searching clubs
clubSchema.index({ name: 'text', description: 'text' });
clubSchema.index({ category: 1 });
clubSchema.index({ status: 1 });

// Update member count when members are added/removed
clubSchema.pre('save', function(next) {
  this.memberCount = this.members.length;
  next();
});

// Method to add member
clubSchema.methods.addMember = function(userId, role = 'member') {
  const existingMember = this.members.find(member => 
    member.user.toString() === userId.toString()
  );
  
  if (!existingMember) {
    this.members.push({
      user: userId,
      role: role,
      joinedAt: new Date()
    });
    this.memberCount = this.members.length;
  }
  return this.save();
};

// Method to remove member
clubSchema.methods.removeMember = function(userId) {
  this.members = this.members.filter(member => 
    member.user.toString() !== userId.toString()
  );
  this.memberCount = this.members.length;
  return this.save();
};

// Method to check if user is member
clubSchema.methods.isMember = function(userId) {
  return this.members.some(member => 
    member.user.toString() === userId.toString()
  );
};

// Method to check if user is leader
clubSchema.methods.isLeader = function(userId) {
  return this.leader.toString() === userId.toString() ||
    this.members.some(member => 
      member.user.toString() === userId.toString() && 
      member.role === 'leader'
    );
};

module.exports = mongoose.model('Club', clubSchema);
