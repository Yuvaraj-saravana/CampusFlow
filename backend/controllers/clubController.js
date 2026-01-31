const Club = require('../models/Club');
const User = require('../models/User');
const Event = require('../models/Event');
const Notification = require('../models/Notification');

class ClubController {
  async createClub(req, res) {
    try {
      const { name, description, category, socialLinks, contactInfo, rules } = req.body;

      const club = new Club({
        name,
        description,
        category,
        leader: req.user._id,
        socialLinks,
        contactInfo,
        rules,
        members: [{
          user: req.user._id,
          role: 'leader',
          joinedAt: new Date()
        }]
      });

      await club.save();

      // Add club to user's clubs
      await User.findByIdAndUpdate(req.user._id, {
        $push: {
          clubs: {
            club: club._id,
            role: 'leader',
            joinedAt: new Date()
          }
        }
      });

      // Create notification for admin approval
      await Notification.createNotification({
        recipient: (await User.findOne({ role: 'admin' }))._id,
        title: 'New Club Registration',
        message: `${req.user.name} has registered a new club: ${name}`,
        type: 'club_approval',
        category: 'clubs',
        relatedEntity: {
          entityType: 'Club',
          entityId: club._id
        },
        actionUrl: `/admin/clubs/${club._id}`
      });

      res.status(201).json({
        success: true,
        message: 'Club created successfully. Pending admin approval.',
        data: club
      });
    } catch (error) {
      console.error('Create club error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to create club',
        error: error.message
      });
    }
  }

  async getAllClubs(req, res) {
    try {
      const page = parseInt(req.query.page) || 1;
      const limit = parseInt(req.query.limit) || 10;
      const skip = (page - 1) * limit;
      
      const { category, status, search } = req.query;
      
      // Build filter
      const filter = { isActive: true };
      
      if (category) filter.category = category;
      if (status) filter.status = status;
      if (search) {
        filter.$text = { $search: search };
      }

      const clubs = await Club.find(filter)
        .populate('leader', 'name profilePicture')
        .populate('members.user', 'name profilePicture')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit);

      const total = await Club.countDocuments(filter);

      res.status(200).json({
        success: true,
        data: {
          clubs,
          pagination: {
            page,
            limit,
            total,
            pages: Math.ceil(total / limit)
          }
        }
      });
    } catch (error) {
      console.error('Get all clubs error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to get clubs',
        error: error.message
      });
    }
  }

  async getClubById(req, res) {
    try {
      const club = await Club.findById(req.params.id)
        .populate('leader', 'name profilePicture email')
        .populate('members.user', 'name profilePicture email')
        .populate('events', 'title startDate endDate status')
        .populate('achievements');

      if (!club) {
        return res.status(404).json({
          success: false,
          message: 'Club not found'
        });
      }

      res.status(200).json({
        success: true,
        data: club
      });
    } catch (error) {
      console.error('Get club by ID error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to get club',
        error: error.message
      });
    }
  }

  async updateClub(req, res) {
    try {
      const { name, description, category, socialLinks, contactInfo, rules } = req.body;
      
      const club = await Club.findById(req.params.id);
      
      if (!club) {
        return res.status(404).json({
          success: false,
          message: 'Club not found'
        });
      }

      // Check if user is leader or admin
      if (club.leader.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
        return res.status(403).json({
          success: false,
          message: 'Access denied. Only club leaders can update club information.'
        });
      }

      if (name) club.name = name;
      if (description) club.description = description;
      if (category) club.category = category;
      if (socialLinks) club.socialLinks = socialLinks;
      if (contactInfo) club.contactInfo = contactInfo;
      if (rules) club.rules = rules;

      await club.save();

      res.status(200).json({
        success: true,
        message: 'Club updated successfully',
        data: club
      });
    } catch (error) {
      console.error('Update club error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to update club',
        error: error.message
      });
    }
  }

  async joinClub(req, res) {
    try {
      const clubId = req.params.id;
      const userId = req.user._id;

      const club = await Club.findById(clubId);
      if (!club) {
        return res.status(404).json({
          success: false,
          message: 'Club not found'
        });
      }

      if (club.status !== 'approved') {
        return res.status(400).json({
          success: false,
          message: 'Club is not approved yet'
        });
      }

      if (club.isMember(userId)) {
        return res.status(400).json({
          success: false,
          message: 'You are already a member of this club'
        });
      }

      // Add member to club
      await club.addMember(userId, 'member');

      // Add club to user's clubs
      await User.findByIdAndUpdate(userId, {
        $push: {
          clubs: {
            club: clubId,
            role: 'member',
            joinedAt: new Date()
          }
        }
      });

      // Create notification for club leader
      await Notification.createNotification({
        recipient: club.leader,
        title: 'New Club Member',
        message: `${req.user.name} has joined your club: ${club.name}`,
        type: 'club_invite',
        category: 'clubs',
        relatedEntity: {
          entityType: 'Club',
          entityId: club._id
        }
      });

      res.status(200).json({
        success: true,
        message: 'Successfully joined the club'
      });
    } catch (error) {
      console.error('Join club error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to join club',
        error: error.message
      });
    }
  }

  async leaveClub(req, res) {
    try {
      const clubId = req.params.id;
      const userId = req.user._id;

      const club = await Club.findById(clubId);
      if (!club) {
        return res.status(404).json({
          success: false,
          message: 'Club not found'
        });
      }

      if (!club.isMember(userId)) {
        return res.status(400).json({
          success: false,
          message: 'You are not a member of this club'
        });
      }

      // Remove member from club
      await club.removeMember(userId);

      // Remove club from user's clubs
      await User.findByIdAndUpdate(userId, {
        $pull: {
          clubs: { club: clubId }
        }
      });

      res.status(200).json({
        success: true,
        message: 'Successfully left the club'
      });
    } catch (error) {
      console.error('Leave club error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to leave club',
        error: error.message
      });
    }
  }

  async approveClub(req, res) {
    try {
      const { status, rejectionReason } = req.body;
      const clubId = req.params.id;

      const club = await Club.findById(clubId);
      if (!club) {
        return res.status(404).json({
          success: false,
          message: 'Club not found'
        });
      }

      club.status = status;
      club.approvalStatus = {
        approvedBy: req.user._id,
        approvedAt: new Date(),
        rejectionReason: status === 'rejected' ? rejectionReason : undefined
      };

      await club.save();

      // Create notification for club leader
      await Notification.createNotification({
        recipient: club.leader,
        title: `Club ${status === 'approved' ? 'Approved' : 'Rejected'}`,
        message: `Your club "${club.name}" has been ${status}${status === 'rejected' ? `: ${rejectionReason}` : ''}`,
        type: status === 'approved' ? 'club_approval' : 'club_rejection',
        category: 'clubs',
        relatedEntity: {
          entityType: 'Club',
          entityId: club._id
        }
      });

      res.status(200).json({
        success: true,
        message: `Club ${status} successfully`,
        data: club
      });
    } catch (error) {
      console.error('Approve club error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to approve club',
        error: error.message
      });
    }
  }

  async removeMember(req, res) {
    try {
      const { memberId } = req.body;
      const clubId = req.params.id;

      const club = await Club.findById(clubId);
      if (!club) {
        return res.status(404).json({
          success: false,
          message: 'Club not found'
        });
      }

      // Check if user is leader or admin
      if (club.leader.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
        return res.status(403).json({
          success: false,
          message: 'Access denied. Only club leaders can remove members.'
        });
      }

      // Cannot remove the leader
      if (club.leader.toString() === memberId) {
        return res.status(400).json({
          success: false,
          message: 'Cannot remove club leader'
        });
      }

      // Remove member from club
      await club.removeMember(memberId);

      // Remove club from user's clubs
      await User.findByIdAndUpdate(memberId, {
        $pull: {
          clubs: { club: clubId }
        }
      });

      res.status(200).json({
        success: true,
        message: 'Member removed successfully'
      });
    } catch (error) {
      console.error('Remove member error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to remove member',
        error: error.message
      });
    }
  }

  async getClubStats(req, res) {
    try {
      const totalClubs = await Club.countDocuments({ isActive: true });
      const approvedClubs = await Club.countDocuments({ status: 'approved', isActive: true });
      const pendingClubs = await Club.countDocuments({ status: 'pending', isActive: true });

      // Category-wise distribution
      const categoryStats = await Club.aggregate([
        { $match: { isActive: true } },
        { $group: { _id: '$category', count: { $sum: 1 } } },
        { $sort: { count: -1 } }
      ]);

      // Total members across all clubs
      const totalMembers = await Club.aggregate([
        { $match: { isActive: true } },
        { $project: { memberCount: { $size: '$members' } } },
        { $group: { _id: null, total: { $sum: '$memberCount' } } }
      ]);

      res.status(200).json({
        success: true,
        data: {
          totalClubs,
          approvedClubs,
          pendingClubs,
          categoryStats,
          totalMembers: totalMembers[0]?.total || 0
        }
      });
    } catch (error) {
      console.error('Get club stats error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to get club statistics',
        error: error.message
      });
    }
  }

  async getMyClubs(req, res) {
    try {
      const userId = req.user._id;
      
      const clubs = await Club.find({
        'members.user': userId,
        isActive: true
      })
      .populate('leader', 'name profilePicture')
      .populate('members.user', 'name profilePicture')
      .sort({ createdAt: -1 });

      res.status(200).json({
        success: true,
        data: clubs
      });
    } catch (error) {
      console.error('Get my clubs error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to get your clubs',
        error: error.message
      });
    }
  }
}

module.exports = new ClubController();
