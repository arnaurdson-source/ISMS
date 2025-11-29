# MongoDB Atlas Setup - Step by Step Guide

## Step 1: Create MongoDB Atlas Account

1. Go to: https://www.mongodb.com/cloud/atlas/register
2. Fill in the registration form:
   - **First Name**: Your first name
   - **Last Name**: Your last name
   - **Email**: Your email address
   - **Password**: Create a strong password
3. Click **"Create your Atlas account"**
4. Check your email and verify your account (click the verification link)

## Step 2: Create Your First Project

1. After logging in, you'll see a welcome screen
2. Click **"New Project"** button
3. **Project Name**: Enter a name (e.g., "Paint Shop Management")
4. **Tags** (Optional): You can skip this or add tags like "production", "development" - **Just click "Next" to skip**
5. Click **"Create Project"**

## Step 3: Create a Free Cluster

1. You'll see "Deploy a cloud database" screen
2. **Choose the FREE option** (M0 - Free tier)
3. **Cloud Provider**: Choose any (AWS, Google Cloud, or Azure) - **AWS is recommended**
4. **Region**: Choose the closest region to you (e.g., if you're in Rwanda, choose a nearby region like "eu-west-1" or "eu-central-1")
5. **Cluster Name**: Leave default "Cluster0" or change it (e.g., "paintshop-cluster")
6. Click **"Create Cluster"** (bottom right)
7. Wait 3-5 minutes for cluster to be created (you'll see a progress bar)

## Step 4: Create Database User

1. While cluster is creating, you'll see a security setup screen
2. **Username**: Create a username (e.g., "paintshopadmin" or "admin")
   - **Important**: Remember this username!
3. **Password**: Click "Autogenerate Secure Password" or create your own
   - **IMPORTANT**: Click "Copy" to save the password - you'll need it!
   - **Save this password somewhere safe!**
4. Click **"Create Database User"**
5. Click **"Finish and Close"** (if it appears)

## Step 5: Set Up Network Access (Whitelist IP)

1. You'll see "Where would you like to connect from?" screen
2. **Option 1 - Allow Access from Anywhere (Easier for testing)**:
   - Click **"Add My Current IP Address"** button
   - Then click **"Add IP Address"** button again
   - In the IP address field, type: `0.0.0.0/0`
   - **Comment**: "Allow from anywhere" (optional)
   - Click **"Confirm"**
   - **Note**: This allows access from any IP address (less secure but easier for development)

3. **Option 2 - More Secure (Recommended for production)**:
   - Click **"Add My Current IP Address"** - this adds your current IP
   - Click **"Finish and Close"**

4. Click **"Finish and Close"** when done

## Step 6: Get Your Connection String

1. After setup, you'll see your cluster dashboard
2. Click the **"Connect"** button (green button)
3. Choose **"Connect your application"** (first option)
4. **Driver**: Select "Node.js"
5. **Version**: Select the latest version (usually "5.5 or later")
6. You'll see a connection string that looks like:
   ```
   mongodb+srv://<username>:<password>@cluster0.xxxxx.mongodb.net/?retryWrites=true&w=majority
   ```
7. **Copy this connection string** (click the copy icon)

## Step 7: Update Your Connection String

1. Replace `<username>` with your database username (from Step 4)
2. Replace `<password>` with your database password (from Step 4)
3. Add your database name at the end. Your final string should look like:
   ```
   mongodb+srv://paintshopadmin:YourPassword123@cluster0.xxxxx.mongodb.net/paintshop-management?retryWrites=true&w=majority
   ```
   **Note**: Replace `paintshop-management` with your desired database name

## Step 8: Create .env File

1. In your project root folder, create a file named `.env`
2. Open it in a text editor
3. Add this line:
   ```
   MONGODB_URI=mongodb+srv://paintshopadmin:YourPassword123@cluster0.xxxxx.mongodb.net/paintshop-management?retryWrites=true&w=majority
   ```
4. **Replace with your actual connection string** from Step 7
5. Save the file

## Step 9: Test Your Connection

1. Open terminal/command prompt in your project folder
2. Run:
   ```bash
   npm start
   ```
3. You should see:
   ```
   MongoDB connected successfully
   Default GrandAdmin created: grandadmin / admin123
   Default MasterAdmin created: masteradmin / master123
   Server running on http://localhost:3000
   ```

## Troubleshooting

### Error: "Authentication failed"
- Check your username and password in the connection string
- Make sure there are no extra spaces
- Password might have special characters - make sure they're URL-encoded (or use Autogenerate password)

### Error: "IP not whitelisted"
- Go back to Atlas → Network Access
- Add `0.0.0.0/0` to allow all IPs (for testing)
- Or add your current IP address

### Error: "Connection timeout"
- Check your internet connection
- Verify the connection string is correct
- Make sure your cluster is running (check Atlas dashboard)

### Can't find connection string
- Go to Atlas dashboard
- Click "Connect" button on your cluster
- Choose "Connect your application"
- Copy the connection string

## Security Notes

⚠️ **Important**:
- Never commit your `.env` file to Git
- Keep your database password secure
- For production, use specific IP whitelisting instead of `0.0.0.0/0`
- The `.env` file is already in `.gitignore` (if you have one)

## Next Steps

Once connected:
1. Your database is ready!
2. Default users are automatically created
3. Start the server: `npm start`
4. Open browser: `http://localhost:3000`
5. Login with: `grandadmin` / `admin123`

## Quick Reference

- **Atlas Dashboard**: https://cloud.mongodb.com/
- **Your Cluster**: Check "Clusters" section
- **Database Users**: Security → Database Access
- **Network Access**: Security → Network Access
- **Connection String**: Clusters → Connect → Connect your application

