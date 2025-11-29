# Hosting Guide - Centralized Paint Shop Management System

## Overview
To keep your system centralized, you need to:
1. Deploy your Node.js server to a cloud platform
2. Keep MongoDB Atlas (already done)
3. Update frontend to use the hosted server URL

## Recommended Platforms

### Option 1: Render (Recommended - Free Tier Available)
- **Free tier**: Yes (with limitations)
- **Easy setup**: Very easy
- **Auto-deploy**: From GitHub
- **URL**: Your app gets a free `.onrender.com` URL

### Option 2: Railway
- **Free tier**: Limited free credits
- **Easy setup**: Very easy
- **Auto-deploy**: From GitHub
- **URL**: Your app gets a free `.railway.app` URL

### Option 3: Heroku
- **Free tier**: No longer available (paid only)
- **Easy setup**: Easy
- **URL**: Your app gets a `.herokuapp.com` URL

---

## Step-by-Step: Deploy to Render (Recommended)

### Step 1: Prepare Your Code for GitHub

1. **Create a `.gitignore` file** (if not exists):
   ```
   node_modules/
   .env
   uploads/
   *.log
   .DS_Store
   database.json
   ```

2. **Initialize Git** (if not done):
   ```bash
   git init
   git add .
   git commit -m "Initial commit - Paint Shop Management System"
   ```

3. **Create GitHub Repository**:
   - Go to https://github.com
   - Click "New repository"
   - Name: `paintshop-management`
   - Make it **Private** (recommended)
   - Click "Create repository"

4. **Push to GitHub**:
   ```bash
   git remote add origin https://github.com/YOUR_USERNAME/paintshop-management.git
   git branch -M main
   git push -u origin main
   ```

### Step 2: Create `render.yaml` Configuration

Create a file named `render.yaml` in your project root:

```yaml
services:
  - type: web
    name: paintshop-management
    env: node
    plan: free
    buildCommand: npm install
    startCommand: npm start
    envVars:
      - key: MONGODB_URI
        sync: false
      - key: NODE_ENV
        value: production
```

### Step 3: Deploy on Render

1. **Sign up for Render**:
   - Go to https://render.com
   - Sign up with GitHub (recommended)

2. **Create New Web Service**:
   - Click "New +" → "Web Service"
   - Connect your GitHub repository
   - Select your `paintshop-management` repository

3. **Configure Service**:
   - **Name**: `paintshop-management`
   - **Region**: Choose closest to you
   - **Branch**: `main`
   - **Root Directory**: (leave empty)
   - **Runtime**: `Node`
   - **Build Command**: `npm install`
   - **Start Command**: `npm start`

4. **Add Environment Variables**:
   - Click "Advanced" → "Add Environment Variable"
   - **Key**: `MONGODB_URI`
   - **Value**: Your MongoDB Atlas connection string
     ```
     mongodb+srv://arnaurdson_db_user:BIeD5rbaluQrnh1i@cluster0.pqlfxmo.mongodb.net/paintshop-management?retryWrites=true&w=majority
     ```
   - Click "Add"

5. **Deploy**:
   - Click "Create Web Service"
   - Wait 5-10 minutes for deployment
   - Your app will be available at: `https://paintshop-management.onrender.com`

### Step 4: Update Frontend to Use Hosted URL

Update `data.js` to use your hosted server:

```javascript
// Change this line in data.js:
const API_BASE = 'https://paintshop-management.onrender.com/api';

// Or make it dynamic:
const API_BASE = window.location.hostname === 'localhost' 
  ? 'http://localhost:3000/api' 
  : 'https://paintshop-management.onrender.com/api';
```

### Step 5: Update MongoDB Atlas Network Access

1. Go to MongoDB Atlas Dashboard
2. Click "Network Access"
3. Add IP Address: `0.0.0.0/0` (allows from anywhere)
   - Or add Render's IP ranges if you want more security

---

## Alternative: Deploy to Railway

### Step 1: Sign Up
- Go to https://railway.app
- Sign up with GitHub

### Step 2: Create New Project
- Click "New Project"
- Select "Deploy from GitHub repo"
- Choose your repository

### Step 3: Add Environment Variable
- Go to "Variables" tab
- Add: `MONGODB_URI` = your connection string

### Step 4: Deploy
- Railway auto-detects Node.js
- Click "Deploy"
- Get your URL: `https://your-app.railway.app`

---

## Important Notes

### 1. Update PORT in server.js
Render and Railway provide PORT via environment variable. Update `server.js`:

```javascript
const PORT = process.env.PORT || 3000;
```

### 2. CORS Configuration
Your CORS is already set to allow all origins, which is good for hosting.

### 3. Static Files
Your `app.use(express.static(__dirname))` will serve HTML files correctly.

### 4. File Uploads
- Uploads folder will be created automatically
- For production, consider using cloud storage (AWS S3, Cloudinary) instead of local storage

### 5. Environment Variables
Never commit `.env` file to GitHub. Render/Railway will use their own environment variables.

---

## Quick Deployment Checklist

- [ ] Code pushed to GitHub
- [ ] `.gitignore` includes `.env` and `node_modules`
- [ ] MongoDB Atlas connection string ready
- [ ] MongoDB Atlas allows connections from anywhere (0.0.0.0/0)
- [ ] Server PORT uses `process.env.PORT || 3000`
- [ ] Deployed to Render/Railway
- [ ] Environment variable `MONGODB_URI` set in hosting platform
- [ ] Frontend `data.js` updated with hosted URL
- [ ] Test login and functionality

---

## After Deployment

1. **Access your app**: `https://your-app.onrender.com`
2. **Login**: Use default credentials
3. **Change passwords**: Immediately change default passwords
4. **Test all features**: Create shops, clients, transactions
5. **Share URL**: Give the URL to users in different locations

---

## Troubleshooting

### App won't start
- Check build logs in Render/Railway dashboard
- Verify `MONGODB_URI` is set correctly
- Check server logs for errors

### Can't connect to MongoDB
- Verify MongoDB Atlas network access allows `0.0.0.0/0`
- Check connection string is correct
- Verify database user credentials

### 404 errors
- Ensure `app.use(express.static(__dirname))` is in server.js
- Check file paths are correct

### Timeout errors
- Free tier has cold starts (first request takes 30-60 seconds)
- Consider upgrading to paid tier for better performance

---

## Security Recommendations

1. **Change default passwords** immediately after deployment
2. **Use HTTPS** (Render/Railway provide this automatically)
3. **Limit MongoDB IP access** if possible (use specific IPs)
4. **Regular backups** of MongoDB data
5. **Monitor access logs** in MongoDB Atlas

---

## Cost Estimate

- **Render Free Tier**: Free (with limitations)
- **Railway Free Tier**: $5 free credits/month
- **MongoDB Atlas**: Free (M0 cluster)
- **Total**: $0/month for small-scale use

---

## Next Steps After Hosting

1. Test from different locations/devices
2. Set up custom domain (optional)
3. Configure email notifications (optional)
4. Set up automated backups
5. Monitor usage and performance

