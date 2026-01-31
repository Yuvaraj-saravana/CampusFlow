const mongoose = require('mongoose');

const groupSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Group name is required'],
    trim: true,
    maxlength: [100, 'Group name cannot exceed 100 characters']
  },
  description: {
    type: String,
    maxlength: [500, 'Description cannot exceed 500 characters']
  },
  type: {
    type: String,
    enum: ['club', 'event', 'project', 'committee', 'class', 'other'],
    required: true
  },
  avatar: {
    type: String,
    default: ''
  },
  coverImage: {
    type: String,
    default: ''
  },
  admin: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  moderators: [{
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    addedAt: {
      type: Date,
      default: Date.now
    }
  }],
  members: [{
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    role: {
      type: String,
      enum: ['member', 'moderator', 'admin'],
      default: 'member'
    },
    joinedAt: {
      type: Date,
      default: Date.now
    },
    addedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    }
  }],
  relatedEntity: {
    entityType: {
      type: String,
      enum: ['Club', 'Event', 'Project', 'Committee']
    },
    entityId: {
      type: mongoose.Schema.Types.ObjectId
    }
  },
  privacy: {
    type: String,
    enum: ['public', 'private', 'invite_only'],
    default: 'private'
  },
  joinApproval: {
    type: String,
    enum: ['auto', 'admin_approval', 'moderator_approval'],
    default: 'admin_approval'
  },
  inviteLink: {
    type: String,
    unique: true,
    sparse: true
  },
  inviteLinkExpiry: {
    type: Date
  },
  settings: {
    allowMemberInvite: {
      type: Boolean,
      default: false
    },
    allowMemberAdd: {
      type: Boolean,
      default: false
    },
    allowMemberRemove: {
      type: Boolean,
      default: false
    },
    messageHistory: {
      type: String,
      enum: ['everyone', 'moderators', 'admin'],
      default: 'everyone'
    },
    fileSharing: {
      type: Boolean,
      default: true
    },
    maxFileSize: {
      type: Number, // in MB
      default: 10
    },
    allowedFileTypes: [{
      type: String,
      default: ['image', 'document', 'pdf', 'video', 'audio']
    }]
  },
  pinnedMessages: [{
    message: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Message'
    },
    pinnedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    pinnedAt: {
      type: Date,
      default: Date.now
    }
  }],
  announcements: [{
    title: {
      type: String,
      required: true,
      maxlength: [200, 'Announcement title cannot exceed 200 characters']
    },
    content: {
      type: String,
      required: true,
      maxlength: [1000, 'Announcement content cannot exceed 1000 characters']
    },
    author: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    priority: {
      type: String,
      enum: ['low', 'medium', 'high', 'urgent'],
      default: 'medium'
    },
    isActive: {
      type: Boolean,
      default: true
    },
    expiresAt: Date,
    createdAt: {
      type: Date,
      default: Date.now
    }
  }],
  polls: [{
    question: {
      type: String,
      required: true,
      maxlength: [300, 'Poll question cannot exceed 300 characters']
    },
    options: [{
      text: {
        type: String,
        required: true,
        maxlength: [100, 'Option text cannot exceed 100 characters']
      },
      votes: [{
        user: {
          type: mongoose.Schema.Types.ObjectId,
          ref: 'User'
        },
        votedAt: {
          type: Date,
          default: Date.now
        }
      }],
      voteCount: {
        type: Number,
        default: 0
      }
    }],
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    multipleChoice: {
      type: Boolean,
      default: false
    },
    anonymous: {
      type: Boolean,
      default: false
    },
    endsAt: Date,
    isActive: {
      type: Boolean,
      default: true
    },
    createdAt: {
      type: Date,
      default: Date.now
    }
  }],
  statistics: {
    messageCount: {
      type: Number,
      default: 0
    },
    memberCount: {
      type: Number,
      default: 0
    },
    activeMembers: {
      type: Number,
      default: 0
    },
    lastActivity: Date
  },
  isActive: {
    type: Boolean,
    default: true
  },
  archivedAt: Date
}, {
  timestamps: true
});

// Index for efficient querying
groupSchema.index({ name: 'text', description: 'text' });
groupSchema.index({ type: 1 });
groupSchema.index({ privacy: 1 });
groupSchema.index({ admin: 1 });
groupSchema.index({ 'members.user': 1 });

// Pre-save middleware
groupSchema.pre('save', function(next) {
  // Update member count
  this.statistics.memberCount = this.members.length;
  next();
});

// Generate unique invite link
groupSchema.methods.generateInviteLink = function() {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  let result = '';
  for (let i = 0; i < 10; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  this.inviteLink = result;
  
  // Set expiry to 7 days from now
  this.inviteLinkExpiry = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
  
  return this.save();
};

// Method to add member
groupSchema.methods.addMember = function(userId, role = 'member', addedBy) {
  const existingMember = this.members.find(member => 
    member.user.toString() === userId.toString()
  );
  
  if (!existingMember) {
    this.members.push({
      user: userId,
      role: role,
      joinedAt: new Date(),
      addedBy: addedBy
    });
    this.statistics.memberCount = this.members.length;
  }
  return this.save();
};

// Method to remove member
groupSchema.methods.removeMember = function(userId) {
  this.members = this.members.filter(member => 
    member.user.toString() !== userId.toString()
  );
  
  // Also remove from moderators if present
  this.moderators = this.moderators.filter(moderator => 
    moderator.user.toString() !== userId.toString()
  );
  
  this.statistics.memberCount = this.members.length;
  return this.save();
};

// Method to check if user is member
groupSchema.methods.isMember = function(userId) {
  return this.members.some(member => 
    member.user.toString() === userId.toString()
  );
};

// Method to check if user is admin
groupSchema.methods.isAdmin = function(userId) {
  return this.admin.toString() === userId.toString();
};

// Method to check if user is moderator
groupSchema.methods.isModerator = function(userId) {
  return this.moderators.some(moderator => 
    moderator.user.toString() === userId.toString()
  ) || this.isAdmin(userId);
};

// Method to get user role in group
groupSchema.methods.getUserRole = function(userId) {
  if (this.isAdmin(userId)) return 'admin';
  
  const moderator = this.moderators.find(m => 
    m.user.toString() === userId.toString()
  );
  if (moderator) return 'moderator';
  
  const member = this.members.find(m => 
    m.user.toString() === userId.toString()
  );
  if (member) return member.role;
  
  return null;
};

// Method to pin message
groupSchema.methods.pinMessage = function(messageId, userId) {
  // Remove existing pin if any
  this.pinnedMessages = this.pinnedMessages.filter(pin => 
    pin.message.toString() !== messageId.toString()
  );
  
  // Add new pin
  this.pinnedMessages.push({
    message: messageId,
    pinnedBy: userId,
    pinnedAt: new Date()
  });
  
  return this.save();
};

// Method to unpin message
groupSchema.methods.unpinMessage = function(messageId) {
  this.pinnedMessages = this.pinnedMessages.filter(pin => 
    pin.message.toString() !== messageId.toString()
  );
  return this.save();
};

// Method to create announcement
groupSchema.methods.createAnnouncement = function(title, content, authorId, priority = 'medium') {
  this.announcements.push({
    title,
    content,
    author: authorId,
    priority,
    createdAt: new Date()
  });
  return this.save();
};

// Method to create poll
groupSchema.methods.createPoll = function(question, options, createdBy, multipleChoice = false, anonymous = false) {
  const pollOptions = options.map(option => ({
    text: option,
    votes: [],
    voteCount: 0
  }));
  
  this.polls.push({
    question,
    options: pollOptions,
    createdBy,
    multipleChoice,
    anonymous,
    createdAt: new Date()
  });
  
  return this.save();
};

// Method to vote in poll
groupSchema.methods.voteInPoll = function(pollIndex, optionIndices, userId) {
  const poll = this.polls[pollIndex];
  if (!poll || !poll.isActive) {
    throw new Error('Poll not found or inactive');
  }
  
  // Remove existing votes from this user
  poll.options.forEach(option => {
    option.votes = option.votes.filter(vote => 
      vote.user.toString() !== userId.toString()
    );
    option.voteCount = option.votes.length;
  });
  
  // Add new votes
  const indicesToVote = Array.isArray(optionIndices) ? optionIndices : [optionIndices];
  
  if (!poll.multipleChoice && indicesToVote.length > 1) {
    throw new Error('Multiple choices not allowed in this poll');
  }
  
  indicesToVote.forEach(optionIndex => {
    if (optionIndex >= 0 && optionIndex < poll.options.length) {
      poll.options[optionIndex].votes.push({
        user: userId,
        votedAt: new Date()
      });
      poll.options[optionIndex].voteCount = poll.options[optionIndex].votes.length;
    }
  });
  
  return this.save();
};

module.exports = mongoose.model('Group', groupSchema);
