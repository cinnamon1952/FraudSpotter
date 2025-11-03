# FraudSpotter - Fraud Detection Dashboard

A full-stack fraud detection and anomaly monitoring application built with React, Node.js, Express, and MongoDB.

## Features

- 🔐 User Authentication (Login/Signup) with JWT
- 📊 Dashboard with fraud statistics
- 💳 Transaction monitoring
- ⚠️ Anomaly detection and alerts
- 📈 Reports and analytics
- ⚙️ Settings management
- 🌙 Modern, responsive UI

## Tech Stack

### Frontend
- React 18
- TypeScript
- Vite
- TailwindCSS
- Radix UI Components
- Recharts (for data visualization)
- Axios (for API calls)
- React Hook Form + Zod (for form validation)

### Backend
- Node.js
- Express.js
- MongoDB with Mongoose
- JWT for authentication
- bcryptjs for password hashing

## Prerequisites

Before running this application, make sure you have:

- Node.js (v16 or higher)
- MongoDB installed and running locally, or a MongoDB Atlas account

## Installation

1. **Clone the repository**
```bash
git clone <your-repo-url>
cd FraudSpotter
```

2. **Install dependencies**
```bash
npm install
```

3. **Set up environment variables**

Copy the example environment file and update it with your configuration:
```bash
cp .env.example .env
```

Edit `.env` file with your settings:
```env
MONGODB_URI=mongodb://localhost:27017/fraudspotter
JWT_SECRET=your_jwt_secret_key_change_this_in_production
PORT=5000
NODE_ENV=development
```

4. **Make sure MongoDB is running**

If using local MongoDB:
```bash
# On macOS with Homebrew
brew services start mongodb-community

# On Linux
sudo systemctl start mongod

# On Windows
net start MongoDB
```

Or use MongoDB Atlas (cloud database) by updating the `MONGODB_URI` in `.env`

## Running the Application

### Development Mode (runs both frontend and backend concurrently)

```bash
npm run dev
```

This will start:
- Frontend (Vite) on http://localhost:3000
- Backend (Express) on http://localhost:5000

### Run Frontend Only

```bash
npm run client
```

### Run Backend Only

```bash
npm run server
```

### Production Build

```bash
npm run build
npm start
```

## Project Structure

```
FraudSpotter/
├── server/                 # Backend code
│   ├── config/            # Database configuration
│   ├── middleware/        # Express middleware (auth, etc.)
│   ├── models/            # Mongoose models
│   ├── routes/            # API routes
│   └── index.js           # Express server entry point
├── src/                   # Frontend code
│   ├── components/        # React components
│   │   ├── ui/           # Reusable UI components
│   │   ├── LoginPage.tsx
│   │   ├── SignupPage.tsx
│   │   ├── DashboardPage.tsx
│   │   └── ...
│   ├── utils/            # Utility functions
│   │   ├── api.ts        # API client and endpoints
│   │   └── mockData.ts   # Mock data for development
│   ├── App.tsx           # Main App component
│   └── main.tsx          # React entry point
├── .env                  # Environment variables
├── .env.example          # Example environment variables
├── package.json          # Dependencies and scripts
├── vite.config.ts        # Vite configuration
└── README.md            # This file
```

## API Endpoints

### Authentication

- `POST /api/auth/signup` - Register a new user
- `POST /api/auth/login` - Login user
- `GET /api/auth/verify` - Verify JWT token (protected route)

### Request Examples

**Signup:**
```json
POST /api/auth/signup
{
  "name": "John Doe",
  "email": "john@example.com",
  "password": "SecurePass123"
}
```

**Login:**
```json
POST /api/auth/login
{
  "email": "john@example.com",
  "password": "SecurePass123"
}
```

## Authentication Flow

1. User signs up or logs in
2. Backend validates credentials and returns JWT token
3. Frontend stores token in localStorage
4. Token is attached to all API requests via axios interceptor
5. Protected routes verify token before granting access

## Database Schema

### User Model
```javascript
{
  name: String (required),
  email: String (required, unique),
  password: String (required, hashed),
  createdAt: Date,
  lastLogin: Date
}
```

## Security Features

- Passwords hashed with bcryptjs
- JWT token-based authentication
- Protected API routes
- Input validation with Zod
- CORS enabled
- Secure HTTP headers

## Development Tips

1. **Hot Reload**: Both frontend and backend support hot reload in development mode
2. **API Proxy**: Vite is configured to proxy `/api` requests to the backend
3. **Mock Data**: The frontend includes mock data for development in `src/utils/mockData.ts`
4. **Toast Notifications**: Uses Sonner for user feedback on actions

## Troubleshooting

### MongoDB Connection Issues
- Make sure MongoDB is running: `brew services list` or `sudo systemctl status mongod`
- Check the connection string in `.env`
- For MongoDB Atlas, ensure your IP is whitelisted

### Port Already in Use
- Change the port in `.env` (backend) or `vite.config.ts` (frontend)

### Dependencies Issues
```bash
rm -rf node_modules package-lock.json
npm install
```

## Future Enhancements

- [ ] Email verification
- [ ] Password reset functionality
- [ ] Two-factor authentication
- [ ] Real-time fraud detection algorithms
- [ ] CSV/Excel data import
- [ ] Advanced analytics and reporting
- [ ] User roles and permissions
- [ ] Audit logs
- [ ] API rate limiting
- [ ] Email notifications for anomalies

## Contributing

1. Fork the repository
2. Create a feature branch
3. Commit your changes
4. Push to the branch
5. Open a Pull Request

## License

This project is licensed under the MIT License.

## Support

For issues and questions, please open an issue on GitHub.
