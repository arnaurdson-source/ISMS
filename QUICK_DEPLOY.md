# Quick Deployment Guide

## Fastest Way to Deploy (5 Steps)

### 1. Update server.js PORT
✅ Already done - uses `process.env.PORT || 3000`

### 2. Push to GitHub
```bash
git init
git add .
git commit -m "Ready for deployment"
git remote add origin https://github.com/YOUR_USERNAME/paintshop-management.git
git push -u origin main
```

### 3. Deploy on Render
1. Go to https://render.com
2. Sign up with GitHub
3. Click "New +" → "Web Service"
4. Connect your GitHub repo
5. Settings:
   - **Name**: `paintshop-management`
   - **Build Command**: `npm install`
   - **Start Command**: `npm start`
6. Add Environment Variable:
   - **Key**: `MONGODB_URI`
   - **Value**: `mongodb+srv://arnaurdson_db_user:BIeD5rbaluQrnh1i@cluster0.pqlfxmo.mongodb.net/paintshop-management?retryWrites=true&w=majority`
7. Click "Create Web Service"
8. Wait 5-10 minutes

### 4. Get Your URL
After deployment, you'll get: `https://paintshop-management.onrender.com`

### 5. Update MongoDB Atlas
1. Go to MongoDB Atlas → Network Access
2. Add IP: `0.0.0.0/0` (if not already added)
3. Save

## Done! 🎉

Your app is now live and centralized. Access it from anywhere:
- **URL**: `https://paintshop-management.onrender.com`
- **Login**: `grandadmin` / `grandadmin123` or `admin` / `admin123`

## Important Notes

- **First request may be slow** (30-60 seconds) - this is normal on free tier
- **Change default passwords** immediately after first login
- **All data is centralized** in MongoDB Atlas
- **Users from anywhere** can access the same system

