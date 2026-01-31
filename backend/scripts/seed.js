const mongoose = require('mongoose');
const User = require('../models/User');
const Club = require('../models/Club');
const bcrypt = require('bcryptjs');

require('dotenv').config();

const seedData = async () => {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('Connected to MongoDB');

    // Clear existing data
    await User.deleteMany({});
    await Club.deleteMany({});
    console.log('Cleared existing data');

    // Create admin user
    const adminPassword = await bcrypt.hash('admin123', 12);
    const admin = new User({
      name: 'Admin User',
      email: 'admin@campusflow.com',
      password: adminPassword,
      role: 'admin',
      department: 'Administration',
      isEmailVerified: true,
      isActive: true
    });
    await admin.save();
    console.log('Created admin user');

    // Create staff users
    const staffPassword = await bcrypt.hash('staff123', 12);
    const staff1 = new User({
      name: 'John Smith',
      email: 'john@campusflow.com',
      password: staffPassword,
      role: 'staff',
      department: 'Computer Science',
      isEmailVerified: true,
      isActive: true
    });
    await staff1.save();

    const staff2 = new User({
      name: 'Sarah Johnson',
      email: 'sarah@campusflow.com',
      password: staffPassword,
      role: 'staff',
      department: 'Electrical Engineering',
      isEmailVerified: true,
      isActive: true
    });
    await staff2.save();
    console.log('Created staff users');

    // Create student users
    const studentPassword = await bcrypt.hash('student123', 12);
    const students = [
      { name: 'Alice Chen', email: 'alice@campusflow.com', department: 'Computer Science', academicYear: '3rd Year' },
      { name: 'Bob Wilson', email: 'bob@campusflow.com', department: 'Mechanical Engineering', academicYear: '2nd Year' },
      { name: 'Carol Davis', email: 'carol@campusflow.com', department: 'Business Administration', academicYear: '4th Year' },
      { name: 'David Lee', email: 'david@campusflow.com', department: 'Computer Science', academicYear: '1st Year' },
      { name: 'Emma Brown', email: 'emma@campusflow.com', department: 'Electrical Engineering', academicYear: '3rd Year' }
    ];

    const createdStudents = [];
    for (const student of students) {
      const user = new User({
        ...student,
        password: studentPassword,
        role: 'student',
        isEmailVerified: true,
        isActive: true
      });
      const savedUser = await user.save();
      createdStudents.push(savedUser);
    }
    console.log('Created student users');

    // Create clubs
    const codingClub = new Club({
      name: 'Coding Club',
      description: 'A club for programming enthusiasts to learn and share coding skills',
      category: 'technical',
      leader: staff1._id,
      members: [
        { user: staff1._id, role: 'leader' },
        { user: createdStudents[0]._id, role: 'member' },
        { user: createdStudents[3]._id, role: 'member' }
      ],
      status: 'approved',
      approvalStatus: {
        approvedBy: admin._id,
        approvedAt: new Date()
      },
      socialLinks: {
        website: 'https://coding-club.campus.edu',
        github: 'https://github.com/campus-coding-club'
      },
      contactInfo: {
        email: 'coding@campus.edu',
        meetingLocation: 'Lab 301, CS Department'
      },
      rules: [
        'Attend at least 2 meetings per month',
        'Contribute to club projects',
        'Help junior members learn'
      ]
    });
    await codingClub.save();

    const roboticsClub = new Club({
      name: 'Robotics Club',
      description: 'Building and programming robots for competitions and projects',
      category: 'technical',
      leader: staff2._id,
      members: [
        { user: staff2._id, role: 'leader' },
        { user: createdStudents[1]._id, role: 'member' },
        { user: createdStudents[4]._id, role: 'member' }
      ],
      status: 'approved',
      approvalStatus: {
        approvedBy: admin._id,
        approvedAt: new Date()
      },
      contactInfo: {
        email: 'robotics@campus.edu',
        meetingLocation: 'Workshop B, Engineering Block'
      }
    });
    await roboticsClub.save();

    const dramaClub = new Club({
      name: 'Drama Club',
      description: 'Exploring theatrical arts and organizing cultural events',
      category: 'cultural',
      leader: createdStudents[2]._id,
      members: [
        { user: createdStudents[2]._id, role: 'leader' },
        { user: createdStudents[0]._id, role: 'member' }
      ],
      status: 'pending',
      contactInfo: {
        email: 'drama@campus.edu',
        meetingLocation: 'Auditorium'
      }
    });
    await dramaClub.save();

    console.log('Created clubs');

    // Update users with club memberships
    await User.findByIdAndUpdate(staff1._id, {
      $push: { clubs: { club: codingClub._id, role: 'leader', joinedAt: new Date() } }
    });

    await User.findByIdAndUpdate(staff2._id, {
      $push: { clubs: { club: roboticsClub._id, role: 'leader', joinedAt: new Date() } }
    });

    for (let i = 0; i < createdStudents.length; i++) {
      const student = createdStudents[i];
      const clubs = [];
      
      if (i === 0 || i === 3) clubs.push(codingClub._id);
      if (i === 1 || i === 4) clubs.push(roboticsClub._id);
      if (i === 0 || i === 2) clubs.push(dramaClub._id);

      for (const clubId of clubs) {
        await User.findByIdAndUpdate(student._id, {
          $push: { clubs: { club: clubId, role: 'member', joinedAt: new Date() } }
        });
      }
    }

    console.log('Updated user club memberships');
    console.log('Seed data created successfully!');

    // Log login credentials
    console.log('\n=== LOGIN CREDENTIALS ===');
    console.log('Admin: admin@campusflow.com / admin123');
    console.log('Staff: john@campusflow.com / staff123');
    console.log('Staff: sarah@campusflow.com / staff123');
    console.log('Student: alice@campusflow.com / student123');
    console.log('Student: bob@campusflow.com / student123');
    console.log('Student: carol@campusflow.com / student123');
    console.log('Student: david@campusflow.com / student123');
    console.log('Student: emma@campusflow.com / student123');
    console.log('========================\n');

  } catch (error) {
    console.error('Error seeding data:', error);
  } finally {
    await mongoose.disconnect();
  }
};

seedData();
