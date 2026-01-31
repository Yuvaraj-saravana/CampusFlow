// Test authentication without database
const express = require('express');
const cors = require('cors');

const app = express();

app.use(cors({
  origin: 'http://localhost:8000',
  credentials: true
}));

app.use(express.json());

// Mock login endpoint for testing
app.post('/api/auth/login', (req, res) => {
  const { email, password } = req.body;
  
  // Default mock users
  const defaultUsers = {
    'admin@campusflow.com': { 
      name: 'Admin User', 
      role: 'admin', 
      department: 'Administration',
      email: 'admin@campusflow.com',
      tokenPrefix: 'admin'
    },
    'john@campusflow.com': { 
      name: 'John Smith', 
      role: 'staff', 
      department: 'Computer Science',
      email: 'john@campusflow.com',
      tokenPrefix: 'staff'
    },
    'alice@campusflow.com': { 
      name: 'Alice Chen', 
      role: 'student', 
      department: 'Computer Science',
      academicYear: '3rd Year',
      email: 'alice@campusflow.com',
      tokenPrefix: 'student'
    }
  };
  
  // Check default users first
  let user = defaultUsers[email];
  
  // If not found in default users, check hardcoded newly created users
  if (!user) {
    // Hardcoded newly created users (for demo purposes)
    const hardcodedNewUsers = [
      {
        name: 'Sarah Wilson',
        email: 'sarah@campusflow.com',
        role: 'staff',
        department: 'Business Administration',
        password: 'staff123',
        tokenPrefix: 'staff'
      },
      {
        name: 'Mike Brown',
        email: 'mike@campusflow.com',
        role: 'student',
        department: 'Mechanical Engineering',
        academicYear: '2nd Year',
        password: 'student123',
        tokenPrefix: 'student'
      },
      {
        name: 'Emily Davis',
        email: 'emily@campusflow.com',
        role: 'staff',
        department: 'Electrical Engineering',
        password: 'staff123',
        tokenPrefix: 'staff'
      },
      {
        name: 'James Wilson',
        email: 'james@campusflow.com',
        role: 'student',
        department: 'Physics',
        academicYear: '1st Year',
        password: 'student123',
        tokenPrefix: 'student'
      }
    ];
    
    user = hardcodedNewUsers.find(u => u.email === email);
  }
  
  // If still not found, check if it's a common pattern (for demo flexibility)
  if (!user) {
    // For demo purposes, accept any email with standard passwords
    // This simulates checking a database for newly created users
    if (password === 'staff123' || password === 'student123' || password === 'admin123') {
      // Extract role from email domain or use a default pattern
      let role = 'student'; // default
      if (email.includes('admin') || password === 'admin123') {
        role = 'admin';
      } else if (email.includes('staff') || password === 'staff123') {
        role = 'staff';
      }
      
      // Create a dynamic user based on email
      const nameParts = email.split('@')[0].split('.');
      const firstName = nameParts[0].charAt(0).toUpperCase() + nameParts[0].slice(1);
      const lastName = nameParts[1] ? nameParts[1].charAt(0).toUpperCase() + nameParts[1].slice(1) : '';
      const fullName = lastName ? `${firstName} ${lastName}` : firstName;
      
      user = {
        name: fullName,
        email: email,
        role: role,
        department: role === 'admin' ? 'Administration' : 'Computer Science',
        academicYear: role === 'student' ? '2nd Year' : undefined,
        password: password,
        tokenPrefix: role
      };
    }
  }
  
  if (user && (password === 'admin123' || password === 'staff123' || password === 'student123' || password === user.password)) {
    res.json({
      success: true,
      message: 'Login successful',
      data: {
        accessToken: user.tokenPrefix + '-mock-jwt-token-' + Date.now(),
        user: {
          ...user,
          clubs: [],
          events: []
        }
      }
    });
  } else {
    res.status(401).json({
      success: false,
      message: 'Invalid email or password'
    });
  }
});

// Endpoint to get newly created users (for demo)
app.get('/api/users/newly-created', (req, res) => {
  // In a real app, this would fetch from database
  // For demo, we'll return some sample newly created users
  const newlyCreatedUsers = [
    {
      name: 'Sarah Wilson',
      email: 'sarah@campusflow.com',
      role: 'staff',
      department: 'Business Administration',
      status: 'Active',
      createdAt: new Date().toISOString()
    },
    {
      name: 'Mike Brown',
      email: 'mike@campusflow.com',
      role: 'student',
      department: 'Mechanical Engineering',
      academicYear: '2nd Year',
      status: 'Active',
      createdAt: new Date().toISOString()
    },
    {
      name: 'Emily Davis',
      email: 'emily@campusflow.com',
      role: 'staff',
      department: 'Electrical Engineering',
      status: 'Active',
      createdAt: new Date().toISOString()
    },
    {
      name: 'James Wilson',
      email: 'james@campusflow.com',
      role: 'student',
      department: 'Physics',
      academicYear: '1st Year',
      status: 'Active',
      createdAt: new Date().toISOString()
    }
  ];
  
  res.json({
    success: true,
    data: newlyCreatedUsers
  });
});

// Mock dashboard endpoint
app.get('/api/users/dashboard', (req, res) => {
  // Get the token from Authorization header
  const authHeader = req.headers.authorization;
  const token = authHeader && authHeader.split(' ')[1];
  
  // Mock different dashboard data based on user role
  let dashboardData;
  
  if (token && token.startsWith('admin-')) {
    dashboardData = {
      user: {
        name: 'Admin User',
        email: 'admin@campusflow.com',
        role: 'admin',
        department: 'Administration',
        clubs: [],
        events: []
      },
      adminData: {
        totalUsers: 156,
        students: 120,
        staff: 25,
        admins: 11,
        newUsers: 8,
        totalClubs: 12,
        totalEvents: 45,
        pendingEvents: 8,
        approvedEvents: 25,
        completedEvents: 12,
        resourceUsage: 78,
        departmentStats: [
          { _id: 'Computer Science', count: 45 },
          { _id: 'Electrical Engineering', count: 32 },
          { _id: 'Mechanical Engineering', count: 28 },
          { _id: 'Business Administration', count: 25 },
          { _id: 'Physics', count: 26 }
        ],
        eventsPerMonth: [
          { month: 'Jan', count: 8 },
          { month: 'Feb', count: 12 },
          { month: 'Mar', count: 15 },
          { month: 'Apr', count: 10 },
          { month: 'May', count: 18 },
          { month: 'Jun', count: 22 }
        ],
        topClubs: [
          { name: 'Coding Club', members: 45, events: 8 },
          { name: 'Drama Club', members: 38, events: 6 },
          { name: 'Sports Club', members: 52, events: 12 },
          { name: 'Robotics Club', members: 28, events: 4 },
          { name: 'Music Club', members: 35, events: 7 }
        ]
      }
    };
  } else if (token && token.startsWith('staff-')) {
    dashboardData = {
      user: {
        name: 'John Smith',
        email: 'john@campusflow.com',
        role: 'staff',
        department: 'Computer Science',
        clubs: [
          { club: { name: 'Coding Club', category: 'technical' }, role: 'leader' }
        ],
        events: []
      },
      staffData: {
        managedClubs: [
          {
            _id: '1',
            name: 'Coding Club',
            category: 'technical',
            members: [
              { user: { name: 'Alice Chen', email: 'alice@campusflow.com' } },
              { user: { name: 'Bob Wilson', email: 'bob@campusflow.com' } },
              { user: { name: 'David Lee', email: 'david@campusflow.com' } }
            ]
          }
        ],
        clubEvents: [
          {
            _id: '1',
            title: 'Web Development Workshop',
            startDate: new Date('2024-12-15'),
            status: 'approved',
            budget: { allocated: 5000, spent: 3200 }
          },
          {
            _id: '2',
            title: 'Hackathon 2024',
            startDate: new Date('2024-12-20'),
            status: 'pending',
            budget: { allocated: 10000, spent: 0 }
          }
        ],
        totalMembers: 3,
        pendingApprovals: 2,
        upcomingEvents: 2,
        resourceBookings: [
          {
            resource: 'Conference Room A',
            date: '2024-12-15',
            status: 'approved'
          },
          {
            resource: 'Lab 301',
            date: '2024-12-20',
            status: 'pending'
          }
        ]
      }
    };
  } else if (token && token.startsWith('student-')) {
    dashboardData = {
      user: {
        name: 'Alice Chen',
        email: 'alice@campusflow.com',
        role: 'student',
        department: 'Computer Science',
        academicYear: '3rd Year',
        clubs: [
          { club: { name: 'Coding Club', category: 'technical' }, role: 'member' },
          { club: { name: 'Drama Club', category: 'cultural' }, role: 'member' }
        ],
        events: [
          { event: { title: 'Web Development Workshop', startDate: new Date('2024-12-15') } }
        ]
      },
      studentData: {
        registeredEvents: [
          {
            _id: '1',
            title: 'Web Development Workshop',
            startDate: new Date('2024-12-15'),
            organizer: { name: 'John Smith' },
            status: 'approved'
          },
          {
            _id: '2',
            title: 'Tech Talk: AI in Education',
            startDate: new Date('2024-12-18'),
            organizer: { name: 'Sarah Johnson' },
            status: 'approved'
          }
        ],
        userClubs: [
          { name: 'Coding Club', category: 'technical', logo: '', members: 45 },
          { name: 'Drama Club', category: 'cultural', logo: '', members: 38 }
        ],
        upcomingEvents: 2,
        notifications: [
          {
            title: 'Event Reminder',
            message: 'Web Development Workshop starts tomorrow',
            type: 'event_reminder',
            time: '2 hours ago'
          },
          {
            title: 'Club Update',
            message: 'Coding Club meeting this Friday',
            type: 'club_update',
            time: '1 day ago'
          }
        ]
      }
    };
  } else {
    // Default fallback
    dashboardData = {
      user: {
        name: 'Test User',
        email: 'test@campusflow.com',
        role: 'student',
        department: 'Computer Science',
        clubs: [],
        events: []
      },
      studentData: {
        registeredEvents: [],
        userClubs: [],
        upcomingEvents: 0,
        notifications: []
      }
    };
  }
  
  res.json({
    success: true,
    data: dashboardData
  });
});

// Mock clubs endpoint
app.get('/api/clubs', (req, res) => {
  res.json({
    success: true,
    data: {
      clubs: [
        {
          _id: '1',
          name: 'Coding Club',
          description: 'A club for programming enthusiasts',
          category: 'technical'
        },
        {
          _id: '2',
          name: 'Drama Club',
          description: 'Exploring theatrical arts',
          category: 'cultural'
        }
      ]
    }
  });
});

// Event Management Endpoints

// In-memory event storage
let events = [
  {
    _id: '1',
    title: 'Web Development Workshop',
    description: 'Learn modern web development technologies',
    club: 'Coding Club',
    organizer: { name: 'John Smith', email: 'john@campusflow.com' },
    startDate: new Date('2024-12-15'),
    endDate: new Date('2024-12-15'),
    status: 'approved',
    maxParticipants: 50,
    currentParticipants: 45,
    budget: { allocated: 5000, spent: 3200 },
    createdBy: 'john@campusflow.com',
    createdAt: new Date('2024-11-01')
  },
  {
    _id: '2',
    title: 'Tech Talk: AI in Education',
    description: 'Discussion on AI applications in education',
    club: 'Coding Club',
    organizer: { name: 'Sarah Johnson', email: 'sarah@campusflow.com' },
    startDate: new Date('2024-12-18'),
    endDate: new Date('2024-12-18'),
    status: 'approved',
    maxParticipants: 100,
    currentParticipants: 78,
    budget: { allocated: 2000, spent: 500 },
    createdBy: 'sarah@campusflow.com',
    createdAt: new Date('2024-11-05')
  }
];

// Create event (staff only)
app.post('/api/events', (req, res) => {
  const { title, description, club, startDate, endDate, maxParticipants, budget } = req.body;
  
  // Check if user is staff
  const authHeader = req.headers.authorization;
  const token = authHeader && authHeader.split(' ')[1];
  
  if (!token || !token.startsWith('staff-')) {
    return res.status(403).json({ success: false, message: 'Only staff can create events' });
  }
  
  const newEvent = {
    _id: String(events.length + 1),
    title,
    description,
    club,
    organizer: { name: 'Staff User', email: 'staff@campusflow.com' },
    startDate: new Date(startDate),
    endDate: new Date(endDate),
    status: 'pending',
    maxParticipants: parseInt(maxParticipants),
    currentParticipants: 0,
    budget: { allocated: parseFloat(budget) || 0, spent: 0 },
    createdBy: 'staff@campusflow.com',
    createdAt: new Date()
  };
  
  events.push(newEvent);
  res.json({ success: true, data: newEvent });
});

// Get all events (with role-based filtering)
app.get('/api/events', (req, res) => {
  const authHeader = req.headers.authorization;
  const token = authHeader && authHeader.split(' ')[1];
  
  let filteredEvents = [...events];
  
  if (token && token.startsWith('admin-')) {
    // Admin sees all events
    res.json({ success: true, data: { events: filteredEvents } });
  } else if (token && token.startsWith('staff-')) {
    // Staff sees their own events + approved events
    filteredEvents = events.filter(event => 
      event.createdBy === 'staff@campusflow.com' || event.status === 'approved'
    );
    res.json({ success: true, data: { events: filteredEvents } });
  } else {
    // Students only see approved events
    filteredEvents = events.filter(event => event.status === 'approved');
    res.json({ success: true, data: { events: filteredEvents } });
  }
});

// Get pending events (admin only)
app.get('/api/events/pending', (req, res) => {
  const authHeader = req.headers.authorization;
  const token = authHeader && authHeader.split(' ')[1];
  
  if (!token || !token.startsWith('admin-')) {
    return res.status(403).json({ success: false, message: 'Admin access required' });
  }
  
  const pendingEvents = events.filter(event => event.status === 'pending');
  res.json({ success: true, data: { events: pendingEvents } });
});

// Approve/Reject event (admin only)
app.put('/api/events/:id/status', (req, res) => {
  const authHeader = req.headers.authorization;
  const token = authHeader && authHeader.split(' ')[1];
  
  if (!token || !token.startsWith('admin-')) {
    return res.status(403).json({ success: false, message: 'Admin access required' });
  }
  
  const { status } = req.body;
  const eventId = req.params.id;
  
  const eventIndex = events.findIndex(event => event._id === eventId);
  if (eventIndex === -1) {
    return res.status(404).json({ success: false, message: 'Event not found' });
  }
  
  events[eventIndex].status = status;
  events[eventIndex].approvedAt = status === 'approved' ? new Date() : null;
  events[eventIndex].approvedBy = 'admin@campusflow.com';
  
  res.json({ success: true, data: events[eventIndex] });
});

// Register for event (student only)
app.post('/api/events/:id/register', (req, res) => {
  const authHeader = req.headers.authorization;
  const token = authHeader && authHeader.split(' ')[1];
  
  if (!token || !token.startsWith('student-')) {
    return res.status(403).json({ success: false, message: 'Only students can register for events' });
  }
  
  const eventId = req.params.id;
  const eventIndex = events.findIndex(event => event._id === eventId);
  
  if (eventIndex === -1) {
    return res.status(404).json({ success: false, message: 'Event not found' });
  }
  
  if (events[eventIndex].status !== 'approved') {
    return res.status(400).json({ success: false, message: 'Event is not approved yet' });
  }
  
  if (events[eventIndex].currentParticipants >= events[eventIndex].maxParticipants) {
    return res.status(400).json({ success: false, message: 'Event is full' });
  }
  
  events[eventIndex].currentParticipants++;
  res.json({ success: true, data: events[eventIndex] });
});

const PORT = 5002;
app.listen(PORT, () => {
  console.log(`Mock auth server running on port ${PORT}`);
});
