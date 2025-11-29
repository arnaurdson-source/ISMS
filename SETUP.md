# Setup Instructions - Paint Shop Management System

## Quick Start Guide

### Step 1: Install Dependencies
```bash
npm install
```

This will install:
- Express (web server)
- Mongoose (MongoDB driver)
- Multer (file uploads)
- CORS (cross-origin support)
- dotenv (environment variables)

### Step 2: Set Up MongoDB

**Option A: Local MongoDB**
1. Download and install MongoDB from https://www.mongodb.com/try/download/community
2. Start MongoDB service
3. MongoDB will run on `mongodb://localhost:27017`

**Option B: MongoDB Atlas (Cloud - Recommended)**
1. Go to https://www.mongodb.com/cloud/atlas
2. Create a free account
3. Create a new cluster
4. Get your connection string (looks like: `mongodb+srv://username:password@cluster.mongodb.net/`)

### Step 3: Configure Environment

Create a `.env` file in the root directory:

**For Local MongoDB:**
```
MONGODB_URI=mongodb://localhost:27017/paintshop-management
```

**For MongoDB Atlas:**
```
MONGODB_URI=mongodb+srv://your-username:your-password@cluster0.xxxxx.mongodb.net/paintshop-management
```

Replace `your-username` and `your-password` with your Atlas credentials.

### Step 4: Start the Server

```bash
npm start
```

You should see:
```
MongoDB connected successfully
Default GrandAdmin created: grandadmin / admin123
Default MasterAdmin created: masteradmin / master123
Server running on http://localhost:3000
```

### Step 5: Access the Application

1. Open your browser and go to: `http://localhost:3000`
2. You'll see the login page
3. Use default credentials:
   - **GrandAdmin**: `grandadmin` / `admin123`
   - **MasterAdmin**: `masteradmin` / `master123`

## System Features

✅ **Centralized System**: All data stored in MongoDB, accessible from anywhere
✅ **Real-time Sync**: Changes are immediately available to all users
✅ **Role-Based Access**:
   - GrandAdmin: Full system control
   - MasterAdmin: Shop and user management
   - Shop Manager: Shop-specific transactions
   - Shop User: Transaction entry

✅ **Multi-Shop Management**: Manage unlimited shops from one location
✅ **Transaction Tracking**: Record purchases with invoices
✅ **Client Management**: Manage clients per shop
✅ **Excel Reports**: Generate filtered Excel reports

## Default Users

The system automatically creates these users on first run:
- `grandadmin` / `admin123` (GrandAdmin)
- `masteradmin` / `master123` (MasterAdmin)

**Important**: Change these passwords after first login!

## Troubleshooting

### MongoDB Connection Error
- Check if MongoDB is running
- Verify connection string in `.env` file
- For Atlas: Check IP whitelist (add `0.0.0.0/0` for all IPs)

### Port Already in Use
- Change PORT in `server.js` (line 5) to another port (e.g., 3001)
- Update browser URL accordingly

### Module Not Found
- Run `npm install` again
- Delete `node_modules` folder and `package-lock.json`, then run `npm install`

### File Upload Errors
- Ensure `uploads/purchases` directory exists
- Check file permissions

## Next Steps After Setup

1. **Change Default Passwords**: Log in as GrandAdmin and change passwords
2. **Create Shops**: Add your first shop through the GrandAdmin or MasterAdmin panel
3. **Create Users**: Create shop managers and shop users for each shop
4. **Start Recording Transactions**: Use the purchase form to record transactions

## Production Deployment

For production:
1. Use MongoDB Atlas (cloud) for reliability
2. Set strong passwords for all users
3. Use environment variables for sensitive data
4. Consider adding SSL/HTTPS
5. Set up regular database backups

## Support

If you encounter issues:
1. Check MongoDB connection
2. Check server console for error messages
3. Verify all dependencies are installed
4. Ensure `.env` file is properly configured

