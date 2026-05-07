# Smart Campus Lost & Found System 2.0

A modern, full-stack web application designed to help university students and administration track, report, and claim lost and found items across the campus.

## Overview

The Complete Full-Stack layout includes two main components:
*   **Frontend**: React UI built with Vite and styled with Tailwind CSS.
*   **Backend**: Node.js REST API using Express and MongoDB.

The frontend makes real REST API calls, and the backend handles JWT authentication, database persistence, and all application state. 

## Features

- **User Authentication**: Secure sign-up and login with JWT.
- **Report Items**: Easily report items you have found or lost.
- **Claim Items**: Browse reported items and submit claims for items belonging to you.
- **Admin Dashboard**: Dedicated department administration tools to verify and approve/reject claims in real-time.

## Tech Stack

*   **Frontend**: React, Vite, Tailwind CSS, React Router, Lucide React
*   **Backend**: Node.js, Express, MongoDB, Mongoose, JWT (JSON Web Tokens)

## Getting Started

### Prerequisites
- Node.js (v18+)
- MongoDB (Local instance installed on port 27017, OR a remote MongoDB Atlas URI)

### Backend Setup
1. Navigate to the backend directory:
   ```bash
   cd backend
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Set up environment variables in `backend/.env` (e.g., `MONGO_URI`, `JWT_SECRET`).
4. Start the development server:
   ```bash
   npm run dev
   ```

### Frontend Setup
1. Navigate to the frontend directory:
   ```bash
   cd frontend
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Start the Vite development server:
   ```bash
   npm run dev
   ```
4. Access the application at `http://localhost:5173`.

## User Testing Flow

1. **Sign Up:** Create a basic account to test user flows (or choose "Administration" department to be setup as an `admin`).
2. **Report Item:** Head to the reporting tab and upload a test item to populate the database.
3. **Claim Item:** Log out, sign in with a different user, find the item, and click claim.
4. **Admin Verification:** Log back in as your admin account and browse to the Verification tab to see real-time claims and Approve/Reject them.

## License

This project is open-source and available for educational use.
