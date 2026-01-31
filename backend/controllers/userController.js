const User = require('../models/User');
const Club = require('../models/Club');
const Event = require('../models/Event');

class UserController {
  async getAllUsers(req, res) {
    try {
      const page = parseInt(req.query.page) || 1;
      const limit = parseInt(req.query.limit) || 10;
      const skip = (page - 1) * limit;
      
      const { role, department, search } = req.query;
      
      // Build filter
      const filter = { isActive: true };
      
      if (role) filter.role = role;
      if (department) filter.department = new RegExp(department, 'i');
      if (search) {
        filter.$or = [
          { name: new RegExp(search, 'i') },
          { email: new RegExp(search, 'i') }
        ];
      }

      const users = await User.find(filter)
        .select('-password -emailVerificationOTP -resetPasswordOTP')
        .populate('clubs.club', 'name category')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit);

      const total = await User.countDocuments(filter);

      res.status(200).json({
        success: true,
        data: {
          users,
          pagination: {
            page,
            limit,
            total,
            pages: Math.ceil(total / limit)
          }
        }
      });
    } catch (error) {
      console.error('Get all users error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to get users',
        error: error.message
      });
    }
  }

  async getUserById(req, res) {
    try {
      const user = await User.findById(req.params.id)
        .select('-password -emailVerificationOTP -resetPasswordOTP')
        .populate('clubs.club', 'name category logo description')
        .populate('events.event', 'title startDate endDate type status');

      if (!user) {
        return res.status(404).json({
          success: false,
          message: 'User not found'
        });
      }

      res.status(200).json({
        success: true,
        data: user
      });
    } catch (error) {
      console.error('Get user by ID error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to get user',
        error: error.message
      });
    }
  }

  async getProfile(req, res) {
    try {
      const user = await User.findById(req.user._id)
        .select('-password -emailVerificationOTP -resetPasswordOTP')
        .populate('clubs.club', 'name category logo')
        .populate('events.event', 'title startDate endDate');

      res.status(200).json({
        success: true,
        data: user.getProfile()
      });
    } catch (error) {
      console.error('Get profile error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to get profile',
        error: error.message
      });
    }
  }

  async updateProfile(req, res) {
    try {
      const { name, department, academicYear, phone } = req.body;
      
      const user = await User.findById(req.user._id);
      
      if (name) user.name = name;
      if (department) user.department = department;
      if (academicYear) user.academicYear = academicYear;
      if (phone) user.phone = phone;

      await user.save();

      res.status(200).json({
        success: true,
        message: 'Profile updated successfully',
        data: user.getProfile()
      });
    } catch (error) {
      console.error('Update profile error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to update profile',
        error: error.message
      });
    }
  }

  async uploadProfilePicture(req, res) {
    try {
      if (!req.file) {
        return res.status(400).json({
          success: false,
          message: 'No file uploaded'
        });
      }

      const user = await User.findById(req.user._id);
      user.profilePicture = `/uploads/${req.file.filename}`;
      await user.save();

      res.status(200).json({
        success: true,
        message: 'Profile picture uploaded successfully',
        data: { profilePicture: user.profilePicture }
      });
    } catch (error) {
      console.error('Upload profile picture error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to upload profile picture',
        error: error.message
      });
    }
  }

  async updateUserRole(req, res) {
    try {
      const { role } = req.body;
      const userId = req.params.id;

      if (!['student', 'staff', 'admin'].includes(role)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid role'
        });
      }

      const user = await User.findById(userId);
      if (!user) {
        return res.status(404).json({
          success: false,
          message: 'User not found'
        });
      }

      user.role = role;
      await user.save();

      res.status(200).json({
        success: true,
        message: 'User role updated successfully',
        data: user.getProfile()
      });
    } catch (error) {
      console.error('Update user role error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to update user role',
        error: error.message
      });
    }
  }

  async deactivateUser(req, res) {
    try {
      const user = await User.findById(req.params.id);
      if (!user) {
        return res.status(404).json({
          success: false,
          message: 'User not found'
        });
      }

      user.isActive = false;
      await user.save();

      res.status(200).json({
        success: true,
        message: 'User deactivated successfully'
      });
    } catch (error) {
      console.error('Deactivate user error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to deactivate user',
        error: error.message
      });
    }
  }

  async activateUser(req, res) {
    try {
      const user = await User.findById(req.params.id);
      if (!user) {
        return res.status(404).json({
          success: false,
          message: 'User not found'
        });
      }

      user.isActive = true;
      await user.save();

      res.status(200).json({
        success: true,
        message: 'User activated successfully'
      });
    } catch (error) {
      console.error('Activate user error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to activate user',
        error: error.message
      });
    }
  }

  async getUserStats(req, res) {
    try {
      const totalUsers = await User.countDocuments({ isActive: true });
      const students = await User.countDocuments({ role: 'student', isActive: true });
      const staff = await User.countDocuments({ role: 'staff', isActive: true });
      const admins = await User.countDocuments({ role: 'admin', isActive: true });

      // Department-wise distribution
      const departmentStats = await User.aggregate([
        { $match: { isActive: true } },
        { $group: { _id: '$department', count: { $sum: 1 } } },
        { $sort: { count: -1 } }
      ]);

      // New users in last 30 days
      const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
      const newUsers = await User.countDocuments({
        createdAt: { $gte: thirtyDaysAgo },
        isActive: true
      });

      res.status(200).json({
        success: true,
        data: {
          totalUsers,
          students,
          staff,
          admins,
          newUsers,
          departmentStats
        }
      });
    } catch (error) {
      console.error('Get user stats error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to get user statistics',
        error: error.message
      });
    }
  }

  async searchUsers(req, res) {
    try {
      const { query, role, department } = req.query;
      
      if (!query) {
        return res.status(400).json({
          success: false,
          message: 'Search query is required'
        });
      }

      const filter = {
        isActive: true,
        $or: [
          { name: new RegExp(query, 'i') },
          { email: new RegExp(query, 'i') }
        ]
      };

      if (role) filter.role = role;
      if (department) filter.department = new RegExp(department, 'i');

      const users = await User.find(filter)
        .select('name email department role profilePicture')
        .limit(20);

      res.status(200).json({
        success: true,
        data: users
      });
    } catch (error) {
      console.error('Search users error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to search users',
        error: error.message
      });
    }
  }

  async getUserDashboard(req, res) {
    try {
      const userId = req.user._id;
      const userRole = req.user.role;

      let dashboardData = {
        user: req.user.getProfile()
      };

      if (userRole === 'student') {
        // Student dashboard data
        const registeredEvents = await Event.find({
          'participants.user': userId,
          status: { $in: ['approved', 'ongoing'] }
        }).populate('organizer', 'name').limit(5);

        const userClubs = await Club.find({
          'members.user': userId
        }).select('name category logo');

        dashboardData.studentData = {
          registeredEvents,
          userClubs,
          upcomingEvents: registeredEvents.filter(event => 
            event.startDate > new Date()
          ).length
        };
      } else if (userRole === 'staff') {
        // Staff dashboard data
        const managedClubs = await Club.find({
          leader: userId
        }).populate('members.user', 'name email');

        const clubEvents = await Event.find({
          organizer: { $in: managedClubs.map(club => club._id) }
        }).limit(10);

        dashboardData.staffData = {
          managedClubs,
          clubEvents,
          totalMembers: managedClubs.reduce((sum, club) => sum + club.members.length, 0)
        };
      } else if (userRole === 'admin') {
        // Admin dashboard data
        const totalUsers = await User.countDocuments({ isActive: true });
        const students = await User.countDocuments({ role: 'student', isActive: true });
        const staff = await User.countDocuments({ role: 'staff', isActive: true });
        const admins = await User.countDocuments({ role: 'admin', isActive: true });

        // Department-wise distribution
        const departmentStats = await User.aggregate([
          { $match: { isActive: true } },
          { $group: { _id: '$department', count: { $sum: 1 } } },
          { $sort: { count: -1 } }
        ]);

        // New users in last 30 days
        const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
        const newUsers = await User.countDocuments({
          createdAt: { $gte: thirtyDaysAgo },
          isActive: true
        });

        dashboardData.adminData = {
          totalUsers,
          students,
          staff,
          admins,
          newUsers,
          departmentStats
        };
      }

      res.status(200).json({
        success: true,
        data: dashboardData
      });
    } catch (error) {
      console.error('Get user dashboard error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to get dashboard data',
        error: error.message
      });
    }
  }
}

module.exports = new UserController();
