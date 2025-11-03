# Quick Setup Guide for FraudSpotter

## Step-by-Step Setup

### 1. Install MongoDB

**Option A: Local MongoDB (Recommended for Development)**

**On macOS:**
```bash
brew tap mongodb/brew
brew install mongodb-community@7.0
brew services start mongodb-community@7.0
```

**On Ubuntu/Debian:**
```bash
wget -qO - https://www.mongodb.org/static/pgp/server-7.0.asc | sudo apt-key add -
echo "deb [ arch=amd64,arm64 ] https://repo.mongodb.org/apt/ubuntu focal/mongodb-org/7.0 multiverse" | sudo tee /etc/apt/sources.list.d/mongodb-org-7.0.list
sudo apt-get update
sudo apt-get install -y mongodb-org
sudo systemctl start mongod
sudo systemctl enable mongod
```

**On Windows:**
1. Download MongoDB installer from https://www.mongodb.com/try/download/community
2. Run the installer and follow the setup wizard
3. MongoDB will start automatically as a service

**Option B: MongoDB Atlas (Cloud)**
1. Go to https://www.mongodb.com/cloud/atlas
2. Sign up for a free account
3. Create a new cluster
4. Get your connection string
5. Update `.env` with the connection string

### 2. Install Dependencies

```bash
npm install
```

### 3. Configure Environment Variables

The `.env` file has already been created with default values. If you need to modify:

```bash
# For local MongoDB (default)
MONGODB_URI=mongodb://localhost:27017/fraudspotter

# For MongoDB Atlas
MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/fraudspotter

# Change JWT secret for production
JWT_SECRET=your_secure_random_string_here

# Server port (default: 5000)
PORT=5000

# Environment
NODE_ENV=development
```

### 4. Verify MongoDB is Running

**Local MongoDB:**
```bash
# On macOS
brew services list

# On Linux
sudo systemctl status mongod

# Test connection
mongosh
```

**MongoDB Atlas:**
- Ensure your IP address is whitelisted in Atlas
- Test connection with the connection string

### 5. Start the Application

**Development Mode (Recommended):**
```bash
npm run dev
```
This starts both frontend (port 3000) and backend (port 5000)

**Frontend Only:**
```bash
npm run client
```

**Backend Only:**
```bash
npm run server
```

### 6. Access the Application

Open your browser and navigate to:
```
http://localhost:3000
```

### 7. Test Authentication

1. Click "Sign Up" to create a new account
2. Fill in the form with:
   - Name: Your Name
   - Email: test@example.com
   - Password: Test1234 (must have uppercase, lowercase, and number)
   - Confirm Password: Test1234
   - Accept terms
3. Click "Create Account"
4. You should be redirected to the dashboard

## Troubleshooting

### MongoDB Connection Failed

**Error:** `MongoServerError: connect ECONNREFUSED`

**Solution:**
```bash
# Check if MongoDB is running
brew services list  # macOS
sudo systemctl status mongod  # Linux
net start MongoDB  # Windows

# Start MongoDB if not running
brew services start mongodb-community@7.0  # macOS
sudo systemctl start mongod  # Linux
net start MongoDB  # Windows
```

### Port Already in Use

**Error:** `EADDRINUSE: address already in use :::5000`

**Solution:**
```bash
# Find and kill the process using the port
lsof -ti:5000 | xargs kill -9  # macOS/Linux
netstat -ano | findstr :5000  # Windows (then use taskkill)

# Or change the port in .env
PORT=5001
```

### Module Not Found

**Error:** `Cannot find module 'express'`

**Solution:**
```bash
# Clean install dependencies
rm -rf node_modules package-lock.json
npm install
```

### Vite Build Issues

**Error:** `Failed to resolve import`

**Solution:**
```bash
# Clear Vite cache
rm -rf node_modules/.vite
npm run dev
```

### JWT Token Issues

**Error:** `jwt must be provided` or `invalid signature`

**Solution:**
- Clear browser localStorage
- Make sure JWT_SECRET is the same in `.env`
- Log out and log back in

## Database Management

### View MongoDB Data

**Using MongoDB Compass (GUI):**
1. Download from https://www.mongodb.com/products/compass
2. Connect to `mongodb://localhost:27017`
3. Select `fraudspotter` database
4. View `users` collection

**Using MongoDB Shell:**
```bash
mongosh
use fraudspotter
db.users.find()  # View all users
db.users.countDocuments()  # Count users
```

### Reset Database

```bash
mongosh
use fraudspotter
db.users.drop()  # Delete all users
```

## Development Workflow

1. **Make changes to backend** → Server auto-restarts (nodemon)
2. **Make changes to frontend** → Page auto-reloads (Vite HMR)
3. **Add new dependencies:**
   ```bash
   npm install package-name
   ```
4. **Backend dependencies only:**
   ```bash
   npm install package-name
   ```

## Testing API Endpoints

### Using cURL

**Signup:**
```bash
curl -X POST http://localhost:5000/api/auth/signup \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Test User",
    "email": "test@example.com",
    "password": "Test1234"
  }'
```

**Login:**
```bash
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "password": "Test1234"
  }'
```

**Verify Token:**
```bash
curl -X GET http://localhost:5000/api/auth/verify \
  -H "Authorization: Bearer YOUR_TOKEN_HERE"
```

### Using Postman

1. Download Postman
2. Import the collection:
   - POST `http://localhost:5000/api/auth/signup`
   - POST `http://localhost:5000/api/auth/login`
   - GET `http://localhost:5000/api/auth/verify`
3. Set Authorization header with JWT token

## Production Deployment

### Build for Production

```bash
npm run build
```

### Environment Variables for Production

Update `.env` with production values:
```env
MONGODB_URI=your_production_mongodb_uri
JWT_SECRET=very_secure_random_string_for_production
PORT=5000
NODE_ENV=production
```

### Start Production Server

```bash
npm start
```

## Need Help?

- Check the main README.md for detailed documentation
- Open an issue on GitHub
- Check MongoDB logs: `tail -f /usr/local/var/log/mongodb/mongo.log` (macOS)

## Next Steps

After successful setup:
1. ✅ Create an account
2. ✅ Test login/logout
3. ✅ Explore the dashboard
4. 📊 Add fraud detection features
5. 📈 Integrate real transaction data
6. 🔔 Set up anomaly alerts

