# FraudSpotter - Comprehensive Project Explanation for Viva

## 1. PROJECT OVERVIEW

**FraudSpotter** is a full-stack fraud detection and anomaly monitoring web application designed to help financial institutions and businesses detect suspicious transaction patterns in real-time. The system allows users to upload transaction data, automatically detects anomalies using rule-based algorithms, and provides comprehensive reporting and analytics.

### Key Purpose:
- **Transaction Monitoring**: Track and analyze financial transactions
- **Anomaly Detection**: Automatically identify suspicious patterns (high amounts, unusual times, foreign vendors, etc.)
- **User Management**: Secure authentication and user-specific data isolation
- **Reporting**: Generate PDF and CSV reports with filtered data
- **Dashboard Analytics**: Visual representation of transaction trends and statistics

---

## 2. TECHNOLOGY STACK

### Frontend Stack:
- **React 18.3.1**: Modern UI library with hooks-based architecture
- **Vite 6.3.5**: Fast build tool and development server
- **TailwindCSS**: Utility-first CSS framework for styling
- **Radix UI**: Accessible, unstyled UI component primitives
- **Recharts 2.15.2**: Data visualization library (LineChart, BarChart, PieChart)
- **Axios 1.7.2**: HTTP client for API communication
- **Next-Themes 0.4.6**: Theme management (dark/light/system modes)
- **Sonner 2.0.3**: Toast notification library
- **React Hook Form + Zod**: Form validation

### Backend Stack:
- **Node.js**: JavaScript runtime environment
- **Express.js 4.19.2**: Web application framework
- **MongoDB**: NoSQL database for data storage
- **Mongoose 8.4.0**: MongoDB object modeling library
- **JWT (jsonwebtoken 9.0.2)**: Token-based authentication
- **bcryptjs 2.4.3**: Password hashing
- **Multer 1.4.5**: File upload middleware
- **csv-parse 5.5.6**: CSV file parsing
- **xlsx 0.18.5**: Excel file parsing
- **pdfkit 0.15.0**: PDF generation
- **json2csv 5.0.7**: CSV export generation

### Development Tools:
- **Nodemon**: Auto-restart server on file changes
- **Concurrently**: Run multiple scripts simultaneously
- **ES6 Modules**: Modern JavaScript module system

---

## 3. SYSTEM ARCHITECTURE

### 3.1 Overall Architecture:
```
┌─────────────────┐
│   Frontend      │
│   (React/Vite)  │
│   Port: 3000    │
└────────┬────────┘
         │ HTTP/REST API
         │ (Proxy: /api → localhost:5050)
         ▼
┌─────────────────┐
│   Backend       │
│   (Express.js)  │
│   Port: 5050    │
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│   MongoDB       │
│   Database      │
└─────────────────┘
```

### 3.2 Request Flow:
1. **User Action** → React Component
2. **API Call** → Axios Interceptor (adds JWT token)
3. **HTTP Request** → Vite Proxy → Express Server
4. **Authentication** → JWT Middleware (`protect`)
5. **Route Handler** → Database Query (Mongoose)
6. **Response** → JSON → Frontend State Update

---

## 4. DATABASE SCHEMA & MODELS

### 4.1 User Model (`server/models/User.js`):
```javascript
{
  name: String (required),
  email: String (required, unique, lowercase),
  password: String (required, minlength: 8, hashed with bcrypt),
  createdAt: Date,
  lastLogin: Date
}
```
- **Pre-save Hook**: Automatically hashes password before saving
- **Method**: `comparePassword()` - compares plain text with hashed password
- **Indexes**: Email is unique

### 4.2 Transaction Model (`server/models/Transaction.js`):
```javascript
{
  user: ObjectId (ref: User, indexed),
  externalId: String (indexed),
  transactionDate: Date (required, indexed),
  time: String,
  amount: Number (required),
  vendor: String (required),
  category: String (default: "Unknown"),
  status: Enum ["normal", "suspicious", "flagged"] (indexed),
  reviewStatus: Enum ["unreviewed", "confirmed_fraud", "false_positive"] (indexed),
  anomalyScore: Number (default: 0),
  reason: String,
  location: String,
  source: Enum ["upload", "manual", "system"],
  uploadedFile: ObjectId (ref: FileUpload),
  metadata: Map<Mixed>,
  createdAt: Date,
  updatedAt: Date
}
```
- **Compound Index**: `{user: 1, transactionDate: -1, amount: -1}` for efficient queries
- **Relationships**: Links to User and FileUpload

### 4.3 Anomaly Model (`server/models/Anomaly.js`):
```javascript
{
  user: ObjectId (ref: User, indexed),
  transaction: ObjectId (ref: Transaction, indexed),
  type: String (required),
  severity: Enum ["low", "medium", "high"] (indexed),
  reason: String,
  timestamp: Date (required, default: now),
  status: Enum ["open", "confirmed_fraud", "false_positive", "dismissed"],
  confirmed: Boolean (default: false),
  metadata: Map<Mixed>,
  createdAt: Date,
  updatedAt: Date
}
```
- **Index**: `{user: 1, createdAt: -1}` for efficient user-specific queries
- **Relationships**: Links to User and Transaction

### 4.4 FileUpload Model (`server/models/FileUpload.js`):
```javascript
{
  user: ObjectId (ref: User),
  type: String (csv, xlsx, pdf),
  originalName: String,
  storedFileName: String,
  size: Number,
  status: Enum ["processing", "completed", "failed"],
  processedTransactionCount: Number,
  rawData: Buffer (temporary storage),
  metadata: Object,
  createdAt: Date,
  updatedAt: Date
}
```

### 4.5 Notification Model (`server/models/Notification.js`):
```javascript
{
  user: ObjectId (ref: User, indexed),
  title: String,
  message: String,
  type: Enum ["info", "warning", "success", "error"],
  read: Boolean (default: false),
  metadata: Object,
  createdAt: Date
}
```

### 4.6 Preference Model (`server/models/Preference.js`):
```javascript
{
  user: ObjectId (ref: User, unique),
  theme: Enum ["light", "dark", "auto"],
  notificationSettings: {
    emailAlerts: Boolean,
    pushNotifications: Boolean,
    weeklyReports: Boolean,
    highSeverityOnly: Boolean
  },
  updatedAt: Date
}
```

---

## 5. AUTHENTICATION & SECURITY

### 5.1 Authentication Flow:

#### Signup Process:
1. User provides: name, email, password (min 8 chars)
2. Backend validates: email format, password length, duplicate email check
3. Password hashed with bcrypt (salt rounds: 10)
4. User document created in MongoDB
5. JWT token generated (expires in 30 days)
6. Token + user data returned to frontend
7. Frontend stores token in `localStorage`

#### Login Process:
1. User provides: email, password
2. Backend finds user by email (includes password field with `.select("+password")`)
3. Password compared using `bcrypt.compare()`
4. If match: `lastLogin` updated, JWT token generated
5. Token + user data returned
6. Frontend stores token

#### Protected Routes:
- **Middleware**: `protect` (`server/middleware/auth.js`)
- **Process**:
  1. Extract token from `Authorization: Bearer <token>` header
  2. Verify token with `jwt.verify()` using `JWT_SECRET`
  3. Find user by decoded `id`
  4. Attach `req.user` to request object
  5. Call `next()` to proceed to route handler

### 5.2 Security Features:
- **Password Hashing**: bcrypt with salt (10 rounds)
- **JWT Tokens**: Stateless authentication, 30-day expiry
- **Protected Routes**: All data routes require authentication
- **User Isolation**: All queries filtered by `user: req.user._id`
- **CORS**: Enabled for cross-origin requests
- **Input Validation**: Email regex, password length checks
- **Error Handling**: Generic error messages to prevent information leakage

---

## 6. FILE UPLOAD & PROCESSING

### 6.1 Upload Flow (`server/routes/uploads.js`):

1. **File Selection**: User selects CSV/Excel/PDF file (via `UploadModal` component)
2. **Multer Configuration**:
   - Storage: Disk storage in `server/uploads/` directory
   - Filename: UUID-generated with original extension
   - File size limit: 15MB
   - Allowed types: CSV, Excel (.xlsx, .xls), PDF

3. **File Upload**:
   - `POST /api/uploads`
   - `multer.single("file")` middleware handles file
   - Creates `FileUpload` document with status "processing"
   - Stores file buffer temporarily in database (for PDF) or on disk

4. **File Parsing** (`server/utils/transactionHelpers.js`):
   - **CSV**: Uses `csv-parse` library
   - **Excel**: Uses `xlsx` library to read first sheet
   - **PDF**: Stored without parsing (future: PDF text extraction)

5. **Data Normalization**:
   - **Header Mapping**: Flexible column name matching
     - Date: "date", "transaction date", "txn_date"
     - Amount: "amount", "transaction amount", "value"
     - Vendor: "vendor", "merchant", "description", "payee"
     - Category, Location, Status, Reason
   - **Date Parsing**: Handles multiple formats (MM/DD/YYYY, Excel serial dates)
   - **Time Parsing**: Handles 12-hour (AM/PM) and 24-hour formats
   - **Amount Parsing**: Removes currency symbols, converts to number

6. **Anomaly Detection** (`calculateAnomalyInsights`):
   - **High Amount**: >= $5,000 → Flagged, High severity, Score: 70-99
   - **Foreign Vendor**: Location contains "foreign"/"international" → Flagged, High severity, Score: 78
   - **Unusual Time**: Hour < 5 AM or > 10 PM + amount > $200 → Suspicious, Medium severity, Score: 68
   - **Large Transaction**: >= $1,500 → Suspicious, Medium severity, Score: 60
   - **Manual Status**: If CSV has status "flagged"/"suspicious" → Respects provided status

7. **Database Insertion**:
   - `Transaction.insertMany()` - Bulk insert (ordered: false to continue on errors)
   - `buildTransactionDocuments()` - Transforms parsed data to Mongoose documents
   - `buildAnomalyDocuments()` - Creates anomaly records for flagged transactions
   - `Anomaly.insertMany()` - Bulk insert anomalies

8. **File Upload Completion**:
   - Update `FileUpload` status to "completed"
   - Set `processedTransactionCount`
   - Create notification for user
   - Return response with preview data

### 6.2 CSV/Excel Parsing Logic:
```javascript
// Example normalization:
"Amount": "$1,234.56" → 1234.56
"Date": "10/26/2025" → Date object
"Time": "2:30 PM" → "14:30:00"
"Status": "flagged" → anomalyScore: 85, severity: "high"
```

---

## 7. ANOMALY DETECTION ALGORITHMS

### 7.1 Detection Rules (in `calculateAnomalyInsights`):

1. **High Amount Detection**:
   - **Threshold**: $5,000+
   - **Status**: `flagged`
   - **Severity**: `high`
   - **Score**: `70 + (amount / 100)`, capped at 99
   - **Reason**: "High Amount Transaction"

2. **Foreign Vendor Detection**:
   - **Condition**: Location contains "foreign" or "international"
   - **Status**: `flagged`
   - **Severity**: `high`
   - **Score**: 78
   - **Reason**: "Foreign Vendor Activity"

3. **Unusual Time Detection**:
   - **Condition**: Hour < 5 AM OR > 10 PM AND amount > $200
   - **Status**: `suspicious`
   - **Severity**: `medium`
   - **Score**: 68
   - **Reason**: "Unusual time of transaction"

4. **Large Transaction Detection**:
   - **Threshold**: $1,500 - $4,999
   - **Status**: `suspicious`
   - **Severity**: `medium`
   - **Score**: 60
   - **Reason**: "Large transaction detected"

5. **Manual Flagging**:
   - If CSV provides `status: "flagged"` or `status: "suspicious"`
   - Uses provided status and reason
   - Score: 85 (flagged) or 65 (suspicious)

### 7.2 Anomaly Score Calculation:
- **Range**: 0-99
- **Low**: 0-49 (normal transactions)
- **Medium**: 50-74 (suspicious)
- **High**: 75-99 (flagged)

---

## 8. API ENDPOINTS

### 8.1 Authentication Routes (`/api/auth`):
- **POST /auth/signup**: Register new user
  - Body: `{name, email, password}`
  - Returns: `{success, token, user}`

- **POST /auth/login**: Authenticate user
  - Body: `{email, password}`
  - Returns: `{success, token, user}`

- **GET /auth/verify**: Verify JWT token (protected)
  - Returns: `{success, user}`

### 8.2 Transaction Routes (`/api/transactions`):
- **GET /transactions**: List transactions (protected)
  - Query params: `status`, `reviewStatus`, `search`, `limit`, `sort`
  - Returns: `{success, data: [...], meta: {statusCounts, reviewCounts}}`

- **PATCH /transactions/:id**: Update transaction (protected)
  - Body: `{status?, reviewStatus?, reason?}`
  - Updates linked anomaly status if exists
  - Creates notification
  - Returns: `{success, data: transaction}`

### 8.3 Anomaly Routes (`/api/anomalies`):
- **GET /anomalies**: List anomalies (protected)
  - Query params: `severity`, `status`, `limit`, `sort`
  - Returns: `{success, data: [...], meta: {statistics}}`

- **PATCH /anomalies/:id**: Update anomaly (protected)
  - Body: `{status?, confirmed?}`
  - Updates transaction reviewStatus if status changes
  - Returns: `{success, data: anomaly}`

### 8.4 Upload Routes (`/api/uploads`):
- **GET /uploads**: List user's uploads (protected)
  - Returns: `{success, data: [...]}`

- **POST /uploads**: Upload file (protected)
  - FormData: `file`
  - Returns: `{success, file, transactionsInserted, anomaliesDetected, preview}`

- **GET /uploads/:id/download**: Download uploaded file (protected)
  - Returns: File download

### 8.5 Dashboard Routes (`/api/dashboard`):
- **GET /dashboard/stats**: Get statistics (protected)
  - Returns: `{success, data: {totalTransactions, flaggedAnomalies, avgTransactionAmount, lastSyncTime}}`

- **GET /dashboard/trends**: Get 7-day trends (protected)
  - Returns: `{success, data: [{date, transactions, anomalies, totalAmount}]}`

- **GET /dashboard/categories**: Get category spending (protected)
  - Returns: `{success, data: [{name, value}]}`

### 8.6 Notification Routes (`/api/notifications`):
- **GET /notifications**: List notifications (protected)
  - Query params: `limit`, `unreadOnly`
  - Returns: `{success, data: [...]}`

- **PATCH /notifications/:id/read**: Mark as read (protected)
  - Returns: `{success}`

- **PATCH /notifications/mark-all**: Mark all as read (protected)
  - Returns: `{success}`

### 8.7 Preference Routes (`/api/preferences`):
- **GET /preferences**: Get user preferences (protected)
  - Returns: `{success, data: {theme, notificationSettings}}`

- **PUT /preferences**: Update preferences (protected)
  - Body: `{theme?, notificationSettings?}`
  - Returns: `{success, data: preferences}`

### 8.8 Report Routes (`/api/reports`):
- **POST /reports/generate**: Generate report (protected)
  - Body: `{format: "pdf"|"csv", dateRange, startDate?, endDate?, anomalyType}`
  - Returns: PDF buffer or CSV string (blob response)

---

## 9. FRONTEND ARCHITECTURE

### 9.1 Component Structure:
```
src/
├── App.jsx                    # Main application router & state management
├── main.jsx                   # React entry point with ThemeProvider
├── components/
│   ├── LandingPage.jsx        # Public landing page
│   ├── LoginPage.jsx          # Login form
│   ├── SignupPage.jsx         # Registration form
│   ├── Sidebar.jsx            # Navigation sidebar
│   ├── TopBar.jsx             # Header with notifications & user menu
│   ├── DashboardPage.jsx       # Main dashboard with stats & charts
│   ├── TransactionsPage.jsx   # Transaction list with filters
│   ├── AnomaliesPage.jsx      # Anomaly list with actions
│   ├── ReportsPage.jsx        # Report generation UI
│   ├── SettingsPage.jsx       # User preferences & profile
│   ├── AboutPage.jsx          # About page
│   ├── UploadModal.jsx        # File upload modal
│   ├── StatCard.jsx           # Reusable stat card component
│   └── ui/                    # Shadcn UI components (30+ components)
└── utils/
    ├── api.js                 # Axios instance & API methods
    └── mockData.js            # Mock data (not used in production)
```

### 9.2 State Management:
- **React Hooks**: `useState`, `useEffect`, `useCallback`, `useMemo`
- **Local Storage**: JWT token and user data
- **Theme Context**: Next-themes for dark/light mode
- **No Global State Library**: Component-level state + props drilling

### 9.3 Routing Logic (`App.jsx`):
1. Check `localStorage` for token on mount
2. If authenticated: Show dashboard layout (Sidebar + TopBar)
3. If not authenticated: Show public pages (Landing/Login/Signup)
4. Page navigation via `currentPage` state
5. Protected routes handled by backend (401 redirects)

### 9.4 API Integration (`src/utils/api.js`):
- **Axios Instance**: Base URL `/api`, automatic token injection
- **Request Interceptor**: Adds `Authorization: Bearer <token>` header
- **Response Interceptor**: Handles 401 errors (clears localStorage)
- **API Methods**: Organized by feature (authAPI, transactionsAPI, etc.)

---

## 10. DASHBOARD FEATURES

### 10.1 Statistics Cards:
- **Total Transactions**: Count of all user transactions
- **Flagged Anomalies**: Count of non-normal transactions
- **Average Transaction**: Mean amount across all transactions
- **Last Sync Time**: Timestamp of most recent file upload

### 10.2 Charts:

#### Transaction & Anomaly Trends (LineChart):
- **Data Source**: `/api/dashboard/trends`
- **X-Axis**: Last 7 days (formatted as "MMM DD")
- **Y-Axis**: Count
- **Lines**: Transactions (blue), Anomalies (red)
- **Aggregation**: MongoDB aggregation by date

#### Spending by Category (PieChart):
- **Data Source**: `/api/dashboard/categories`
- **Processing**: 
  - Top 5 categories by amount
  - Others grouped into "Other" if < 5% of total
  - Percentages and dollar amounts in legend
- **Colors**: 6-color palette with rotation

### 10.3 Recent Anomalies:
- **Data Source**: `/api/anomalies?limit=5`
- **Display**: Severity badges, transaction details, timestamps
- **Actions**: Click to view full anomaly details

---

## 11. REPORT GENERATION

### 11.1 PDF Reports (`server/utils/reportGenerator.js`):
- **Library**: PDFKit
- **Content**:
  1. Header: "FraudSpotter Anomaly Report"
  2. User info & generation timestamp
  3. Applied filters
  4. Summary statistics (total transactions, anomalies, severities, false positives)
  5. Transaction list (first 50 entries)
  6. Anomaly list (first 50 entries, on new page)
- **Formatting**: Currency formatting, date/time formatting, pagination

### 11.2 CSV Reports:
- **Library**: json2csv
- **Fields**: Transaction ID, Date, Time, Vendor, Category, Amount, Status, Review Status, Anomaly Score, Reason, Location
- **Format**: Standard CSV with headers

### 11.3 Report Generation Flow:
1. User selects format (PDF/CSV), date range, anomaly type
2. Backend queries transactions and anomalies based on filters
3. Data transformed using helper functions
4. Report generated (PDF buffer or CSV string)
5. Response sent as blob with appropriate headers
6. Frontend creates download link and triggers download

---

## 12. TRANSACTION REVIEW WORKFLOW

### 12.1 Review Actions:
- **Mark as False Positive**:
  - Updates `transaction.reviewStatus = "false_positive"`
  - Updates linked `anomaly.status = "false_positive"`, `confirmed = false`
  - Creates notification

- **Confirm Fraud**:
  - Updates `transaction.reviewStatus = "confirmed_fraud"`
  - Updates linked `anomaly.status = "confirmed_fraud"`, `confirmed = true`
  - Creates notification

- **Update Status**:
  - Updates `transaction.status` (normal/suspicious/flagged)
  - Updates `anomaly.metadata.transactionStatus` (using Map API)

### 12.2 Data Consistency:
- Transactions and Anomalies stay synchronized
- Status changes propagate to both models
- Notifications created for all updates

---

## 13. THEME MANAGEMENT

### 13.1 Implementation:
- **Library**: next-themes
- **Provider**: Wraps app in `ThemeProvider` (main.jsx)
- **Modes**: light, dark, auto (system preference)
- **Storage**: Preference stored in MongoDB, synced with localStorage

### 13.2 Theme Flow:
1. User selects theme in Settings
2. `preferencesAPI.update({theme})` called
3. Backend saves to `Preference` model
4. Frontend `setTheme()` updates CSS variables
5. All components use Tailwind's `dark:` variant classes

---

## 14. NOTIFICATION SYSTEM

### 14.1 Notification Types:
- **Transaction Updated**: When transaction status/review status changes
- **Transactions Imported**: After file upload completion
- **Document Uploaded**: PDF upload confirmation
- **Anomaly Detected**: Created during file processing (future enhancement)

### 14.2 Notification Flow:
1. Backend creates `Notification` document
2. Frontend polls `/api/notifications` or refreshes on user actions
3. TopBar displays unread count
4. User clicks notification bell → shows list
5. Mark as read → updates `read: true`

---

## 15. ERROR HANDLING

### 15.1 Backend Error Handling:
- **Try-Catch Blocks**: All async routes wrapped
- **Error Middleware**: Global error handler (500 errors)
- **Validation Errors**: Mongoose schema validation
- **Custom Errors**: User-friendly error messages

### 15.2 Frontend Error Handling:
- **Axios Interceptors**: Catches 401 (logout), other errors (toast notification)
- **Try-Catch**: All async functions wrapped
- **User Feedback**: Sonner toast notifications for errors
- **Loading States**: Shows loading indicators during API calls

---

## 16. DATA FLOW EXAMPLES

### 16.1 File Upload Flow:
```
User selects CSV
  → UploadModal.onUpload()
  → uploadsAPI.upload(formData)
  → POST /api/uploads
  → Multer saves file to disk
  → parseTransactionFile(buffer)
  → normaliseRowValues(row)
  → calculateAnomalyInsights()
  → buildTransactionDocuments()
  → Transaction.insertMany()
  → buildAnomalyDocuments()
  → Anomaly.insertMany()
  → Notification.create()
  → Response to frontend
  → DashboardPage.loadDashboardData() [refetch]
```

### 16.2 Transaction Update Flow:
```
User clicks "Mark as False Positive"
  → TransactionsPage.handleReviewStatusChange()
  → transactionsAPI.update(id, {reviewStatus: "false_positive"})
  → PATCH /api/transactions/:id
  → protect middleware verifies JWT
  → Transaction.findOneAndUpdate()
  → Anomaly.findOne() + update
  → anomaly.metadata.set() [Map API]
  → anomaly.save()
  → Notification.create()
  → Response to frontend
  → Toast notification shown
  → TransactionsPage.refresh() [refetch]
```

---

## 17. KEY DESIGN DECISIONS

### 17.1 Why MongoDB?
- **Flexible Schema**: Transaction metadata varies (Map type)
- **Rich Queries**: Aggregation pipeline for dashboard stats
- **Fast Development**: No migrations needed
- **Document Model**: Natural fit for transaction data

### 17.2 Why JWT?
- **Stateless**: No server-side session storage
- **Scalable**: Works across multiple servers
- **Secure**: Signed with secret key
- **Client-Side Storage**: localStorage for simplicity

### 17.3 Why Map Type for Metadata?
- **Flexible**: Can store any key-value pairs
- **Type-Safe**: Mongoose validates structure
- **Efficient**: Better than nested objects for dynamic data

### 17.4 Why Separate Anomaly Model?
- **Normalization**: Avoids duplication
- **Query Efficiency**: Fast queries by severity/status
- **History**: Tracks anomaly lifecycle separately from transaction

---

## 18. TESTING CAPABILITIES

### 18.1 Sample Data:
- `sample-data/transactions-demo.csv`: Pre-populated CSV with various anomaly types
- Includes: High amounts, foreign vendors, unusual times, manual flags

### 18.2 Manual Testing Scenarios:
1. **Signup/Login**: Create account, authenticate
2. **File Upload**: Upload CSV, verify transactions created
3. **Anomaly Detection**: Verify flagged transactions create anomalies
4. **Transaction Review**: Mark transactions as false positive
5. **Dashboard**: Check stats and charts update
6. **Report Generation**: Generate PDF and CSV reports
7. **Theme Switch**: Change theme in settings
8. **Notifications**: Verify notifications appear after actions

---

## 19. DEPLOYMENT CONSIDERATIONS

### 19.1 Environment Variables:
- `MONGODB_URI`: MongoDB connection string
- `JWT_SECRET`: Secret key for JWT signing
- `PORT`: Server port (default: 5050)
- `NODE_ENV`: Environment (development/production)

### 19.2 Build Process:
- **Frontend**: `npm run build` → Creates `dist/` folder
- **Backend**: Runs directly with Node.js
- **Static Files**: Express can serve built frontend

### 19.3 Production Recommendations:
- Use MongoDB Atlas (cloud database)
- Set strong `JWT_SECRET`
- Enable HTTPS
- Add rate limiting
- Use environment-specific error messages
- Add logging (Winston/Morgan)
- File cleanup for old uploads

---

## 20. POTENTIAL IMPROVEMENTS

### 20.1 Short-term:
- Real-time anomaly detection (WebSockets)
- Email notifications
- Password reset functionality
- Advanced filtering (date ranges, amount ranges)
- Bulk actions on transactions

### 20.2 Long-term:
- Machine learning-based anomaly detection
- PDF text extraction for transaction import
- User roles and permissions (admin/user)
- Audit logs
- Data export in multiple formats (Excel, JSON)
- API rate limiting
- Two-factor authentication

---

## 21. TECHNICAL CHALLENGES SOLVED

### 21.1 Mongoose Map Issue:
- **Problem**: Spreading Mongoose Map introduced `$__parent` keys (invalid)
- **Solution**: Use Map API (`map.set()`) instead of object spread

### 21.2 Date Parsing:
- **Problem**: Multiple date formats in CSV/Excel
- **Solution**: Comprehensive parsing logic handling Excel serial dates, MM/DD/YYYY, etc.

### 21.3 Column Name Variations:
- **Problem**: Users may have different CSV column names
- **Solution**: Flexible header mapping with multiple candidate names

### 21.4 File Size Limits:
- **Problem**: Large files causing upload failures
- **Solution**: Multer configured with 15MB limit

---

## 22. VIVA TALKING POINTS

### 22.1 Strong Points to Highlight:
1. **Complete Full-Stack**: End-to-end implementation
2. **Real Data Integration**: No mock data, actual database
3. **Secure Authentication**: JWT + bcrypt password hashing
4. **Robust File Processing**: Handles CSV, Excel, PDF
5. **Intelligent Anomaly Detection**: Rule-based system with scoring
6. **Modern UI**: Dark mode, responsive, accessible components
7. **Comprehensive Reporting**: PDF and CSV generation
8. **User Isolation**: Multi-user support with data separation

### 22.2 Architecture Decisions:
- **Why React**: Component reusability, large ecosystem
- **Why Express**: Lightweight, flexible routing
- **Why MongoDB**: Schema flexibility for transaction metadata
- **Why JWT**: Stateless, scalable authentication

### 22.3 Algorithms:
- **Anomaly Detection**: Rule-based system (thresholds, patterns)
- **Score Calculation**: Dynamic scoring based on transaction attributes
- **Data Aggregation**: MongoDB aggregation pipeline for dashboard stats

### 22.4 Code Quality:
- **Modular Structure**: Separate models, routes, utilities
- **Error Handling**: Comprehensive try-catch blocks
- **Type Safety**: Mongoose schemas with validation
- **Code Reusability**: Helper functions for data transformation

---

## CONCLUSION

FraudSpotter is a production-ready fraud detection system with:
- **Secure User Management**: Authentication, authorization, preferences
- **Data Processing**: File upload, parsing, normalization
- **Intelligent Detection**: Rule-based anomaly identification
- **Visual Analytics**: Charts, statistics, trends
- **Reporting**: PDF and CSV export
- **Modern UX**: Theme switching, notifications, responsive design

The system demonstrates proficiency in:
- Full-stack development (React + Node.js + MongoDB)
- RESTful API design
- Database modeling and queries
- File processing and parsing
- Data visualization
- Security best practices
- User experience design

