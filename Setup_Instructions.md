# Smart Campus Lost & Found System - Setup Instructions

The Complete Full-Stack layout includes two main components: the React UI (Frontend) and the Node.js API (Backend). The frontend was updated from mock data to make real REST API calls, and the backend handles JWT auth, database persistence via MongoDB, and all application state. 

## 1. Directory Structure

```text
Project 2.0/ 
│
├── backend/                     # Node.js REST API
│   ├── config/
│   │   └── db.js                # MongoDB connection config
│   ├── controllers/
│   │   ├── authController.js
│   │   ├── claimController.js
│   │   ├── itemController.js
│   │   └── notificationController.js
│   ├── middleware/
│   │   └── authMiddleware.js    # JWT authorization
│   ├── models/
│   │   ├── Claim.js
│   │   ├── Item.js
│   │   ├── Notification.js
│   │   └── User.js
│   ├── routes/
│   │   ├── authRoutes.js
│   │   ├── claimRoutes.js
│   │   ├── itemRoutes.js
│   │   └── notificationRoutes.js
│   ├── utils/
│   │   └── generateToken.js
│   ├── .env                     # Backend Environment secrets
│   ├── package.json
│   └── server.js                # Express entry point
│
└── Smart Campus Lost & Found UI/ # React + Tailwind Frontend
    ├── src/
    │   ├── app/
    │   │   ├── context/
    │   │   │   └── AuthContext.tsx    # Global auth & token state
    │   │   ├── pages/                 # Full integrated views
    │   │   └── utils/
    │   │       └── api.ts             # Wrapped fetcher with JWT injection
    │   ├── ...
    ├── package.json
    └── vite.config.ts
```

## 2. Prerequisites

- **Node.js** (v18+)
- **MongoDB** (Local instance installed on port 27017, OR a remote MongoDB Atlas URI)

## 3. Running the Backend

1. Navigate to the backend directory:
   ```bash
   cd "backend"
   ```
2. Verify dependencies are installed:
   ```bash
   npm install
   ```
3. Start the local server:
   ```bash
   # Starts Node.js on http://localhost:5000 
   npm start
   
   # For live-reloading during development
   npm run dev
   ```
> _Note: Ensure MongoDB is running locally before starting the server. If using an Atlas cluster, update `MONGO_URI` in `backend/.env` with your string._

## 4. Running the Frontend

1. Open a new terminal and navigate to the UI directory:
   ```bash
   cd "Smart Campus Lost & Found UI"
   ```
2. Make sure all package dependencies are installed (including `react-router`, `lucide-react`, etc.):
   ```bash
   npm install
   ```
3. Start the Vite development server:
   ```bash
   npm run dev
   ```
   
The application will usually be served at http://localhost:5173 or the port specified by Vite.

## 5. User Testing Flow

1. **Sign Up:** Create a basic account to test user flows (or choose "Administration" department to be setup as an `admin`).
2. **Report Item:** Head to the reporting tab and upload a test item to populate the database.
3. **Claim Item:** Log out, sign in with a different user, find the item, and click claim.
4. **Admin Verification:** Log back in as your admin account and browse to the Verification tab to see real-time claims and Approve/Reject them.
