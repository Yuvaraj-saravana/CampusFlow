# CampusFlow - Unified Campus Resource & Event Management System

A comprehensive full-stack web application for managing campus resources, events, clubs, and community engagement.

## 🚀 Features

### Core Functionality
- **User Management**: Multi-role authentication (Student, Staff, Admin)
- **Event Management**: Complete event lifecycle with approval workflows
- **Club Management**: Club creation, membership, and collaboration
- **Resource Booking**: Room, lab, and equipment reservation system
- **Analytics & Insights**: Comprehensive dashboards and reporting
- **Communication**: In-app messaging and notifications
- **Real-time Updates**: Live status tracking and notifications

### Role-Based Access Control
- **Students**: Browse events, join clubs, register for activities
- **Staff/Organizers**: Create events, manage clubs, request resources
- **Admins**: Full system control, approvals, and analytics

## 🛠 Tech Stack

### Backend
- **Node.js** with Express.js
- **MongoDB** with Mongoose ODM
- **JWT Authentication** with OTP verification
- **Email Service** (Nodemailer)
- **File Uploads** (Multer)
- **Security** (Helmet, CORS, Rate Limiting)

### Frontend
- **React** with Vite
- **Tailwind CSS** for styling
- **Axios** for API calls
- **Lucide React** for icons
- **React Router** for navigation

## 📋 Prerequisites

- Node.js (v16 or higher)
- MongoDB (v4.4 or higher)
- npm or yarn

## 🚀 Quick Start

### 1. Clone the Repository
```bash
git clone <repository-url>
cd CampusFlow
```

### 2. Backend Setup

```bash
cd backend
npm install
```

### 3. Environment Configuration

Create a `.env` file in the `backend` directory:

```env
PORT=5001
NODE_ENV=development
MONGODB_URI=mongodb://localhost:27017/campusflow
JWT_SECRET=your_super_secret_jwt_key_here_change_in_production
JWT_EXPIRE=7d
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=your_email@gmail.com
EMAIL_PASS=your_app_password
FRONTEND_URL=http://localhost:3000
```

### 4. Database Setup

Make sure MongoDB is running, then seed the database:

```bash
node scripts/seed.js
```

### 5. Start Backend Server

```bash
npm start
```

The backend will be running on `http://localhost:5001`

### 6. Frontend Setup

For development (simple HTML version):
```bash
cd frontend
npx http-server -p 3000
```

Or for React development:
```bash
cd frontend
npm install
npm run dev
```

### 7. Access the Application

- Frontend: `http://localhost:3000`
- Backend API: `http://localhost:5001`
- API Health Check: `http://localhost:5001/api/health`

## 📁 Project Structure

```
CampusFlow/
├── backend/
│   ├── controllers/     # API controllers
│   ├── models/         # Database models
│   ├── routes/         # API routes
│   ├── middleware/     # Authentication & validation
│   ├── utils/          # Utility functions
│   ├── scripts/        # Database seeding
│   └── uploads/        # File upload directory
├── frontend/
│   ├── src/            # React source code
│   ├── public/         # Static assets
│   └── index.html      # Simple HTML version
└── README.md
```

## 🔐 Authentication

The application uses JWT-based authentication with email verification:

1. **Registration**: Users register with email and password
2. **Email Verification**: OTP sent to email for verification
3. **Login**: JWT tokens issued upon successful login
4. **Protected Routes**: All API endpoints protected by authentication middleware

## 📊 API Endpoints

### Authentication
- `POST /api/auth/register` - User registration
- `POST /api/auth/verify-email` - Email verification
- `POST /api/auth/login` - User login
- `POST /api/auth/forgot-password` - Password reset request
- `POST /api/auth/reset-password` - Password reset

### Users
- `GET /api/users/dashboard` - User dashboard
- `GET /api/users/profile` - Get user profile
- `PUT /api/users/profile` - Update profile
- `GET /api/users` - List all users (Admin only)

### Clubs
- `GET /api/clubs` - List all clubs
- `POST /api/clubs` - Create club
- `POST /api/clubs/:id/join` - Join club
- `PUT /api/clubs/:id/approve` - Approve club (Admin)

### Events
- `GET /api/events` - List events
- `POST /api/events` - Create event
- `POST /api/events/:id/register` - Register for event

### Resources
- `GET /api/resources` - List available resources
- `POST /api/bookings` - Create booking request

## 🎯 Default Login Credentials

After running the seed script:

### Admin
- Email: `admin@campusflow.com`
- Password: `admin123`

### Staff
- Email: `john@campusflow.com`
- Password: `staff123`
- Email: `sarah@campusflow.com`
- Password: `staff123`

### Students
- Email: `alice@campusflow.com`
- Password: `student123`
- Email: `bob@campusflow.com`
- Password: `student123`
- Email: `carol@campusflow.com`
- Password: `student123`

## 🔧 Development

### Running Tests
```bash
cd backend
npm test
```

### Code Style
The project follows ESLint configuration for consistent code style.

### Environment Variables
Make sure to update the following in production:
- `JWT_SECRET`: Use a strong, unique secret
- `EMAIL_USER` & `EMAIL_PASS`: Configure email service
- `MONGODB_URI`: Use production MongoDB connection

## 🚀 Deployment

### Backend Deployment
1. Set production environment variables
2. Build the application: `npm run build`
3. Start with PM2 or similar process manager
4. Configure reverse proxy (Nginx/Apache)

### Frontend Deployment
1. Build the React app: `npm run build`
2. Deploy to static hosting service
3. Update API base URL in production

## 📱 Features in Detail

### Event Management
- **Multi-day Events**: Support for events spanning multiple days
- **Collaborative Events**: Multiple clubs can organize events together
- **Budget Tracking**: Monitor event expenses and allocations
- **Registration Management**: Handle participant registration and limits
- **Approval Workflow**: Admin approval for event creation

### Resource Booking
- **Time-slot Booking**: Book resources for specific time periods
- **Conflict Detection**: Automatic detection of booking conflicts
- **Approval System**: Configurable approval workflows
- **Resource Categories**: Rooms, labs, equipment, sports facilities

### Analytics Dashboard
- **User Statistics**: Track user engagement and growth
- **Event Analytics**: Event participation and trends
- **Resource Utilization**: Monitor resource usage patterns
- **Club Activity**: Track club engagement and membership

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## 📄 License

This project is licensed under the MIT License.

## 🆘 Support

For support and questions:
- Create an issue in the repository
- Contact the development team
- Check the documentation

## 🔄 Version History

- **v1.0.0** - Initial release with core functionality
- User authentication and role management
- Event and club management
- Resource booking system
- Basic analytics dashboard

---

**CampusFlow** - Streamlining campus management, one event at a time! 🎓
