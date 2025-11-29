# Fix GitHub Push Permission Error

## The Problem
You're logged in as `songacodes` but trying to push to `arnaurdson-source/ISMS.git`

## Solutions

### Option 1: Use Personal Access Token (Recommended)

1. **Generate a Personal Access Token**:
   - Go to GitHub.com → Settings → Developer settings → Personal access tokens → Tokens (classic)
   - Click "Generate new token (classic)"
   - Name: "Paintshop Deployment"
   - Select scopes: `repo` (full control)
   - Click "Generate token"
   - **COPY THE TOKEN** (you won't see it again!)

2. **Push using token**:
   ```bash
   git remote set-url origin https://YOUR_TOKEN@github.com/arnaurdson-source/ISMS.git
   git push -u origin main
   ```
   Replace `YOUR_TOKEN` with the token you copied.

### Option 2: Use SSH (Alternative)

1. **Check if you have SSH key**:
   ```bash
   ls ~/.ssh
   ```

2. **If no SSH key, generate one**:
   ```bash
   ssh-keygen -t ed25519 -C "your_email@example.com"
   ```

3. **Add SSH key to GitHub**:
   - Copy public key: `cat ~/.ssh/id_ed25519.pub`
   - Go to GitHub → Settings → SSH and GPG keys → New SSH key
   - Paste the key and save

4. **Change remote to SSH**:
   ```bash
   git remote set-url origin git@github.com:arnaurdson-source/ISMS.git
   git push -u origin main
   ```

### Option 3: Login with Correct Account

1. **Update Git credentials**:
   ```bash
   git config --global user.name "arnaurdson-source"
   git config --global user.email "your-email@example.com"
   ```

2. **Clear cached credentials**:
   ```bash
   git credential-manager-core erase
   ```
   Or on Windows:
   - Go to Control Panel → Credential Manager → Windows Credentials
   - Find GitHub credentials and remove them

3. **Try pushing again**:
   ```bash
   git push -u origin main
   ```
   It will prompt for username/password - use your GitHub credentials

## Quick Fix (Easiest)

Just use a Personal Access Token:

1. Get token from GitHub (see Option 1)
2. Run:
   ```bash
   git remote set-url origin https://YOUR_TOKEN@github.com/arnaurdson-source/ISMS.git
   git push -u origin main
   ```

