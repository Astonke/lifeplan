# LifePlan - Server Setup Guide

Your LifePlan dashboard now uses PHP to store data in JSON files on the server instead of just localStorage!

## Setup Instructions

### Local Testing (Before Uploading to Infinity Free)

1. **Have a local PHP server running**:
   ```bash
   cd /path/to/your/Aston/folder
   php -S localhost:8000
   ```

2. **Open in browser**: 
   ```
   http://localhost:8000
   ```

3. **Check console**: If there are any errors, they'll appear in the browser's developer console (F12).

### Deploying to Infinity Free Hosting

#### Step 1: Create an Infinity Free Account
- Go to https://www.infinityfree.net
- Sign up and create a new account

#### Step 2: Create a Website
- Click "Create Website"
- Choose a domain name (or use their free subdomain)
- Select any template (we'll replace it)

#### Step 3: Access File Manager
- From your control panel, click "File Manager"
- Navigate to the `public_html` folder (this is your root directory)

#### Step 4: Upload Files
Delete the existing files and upload yours:
- `index.html` (your main HTML file)
- `script.js` (your JavaScript file)  
- Create a folder called `api` and upload `storage.php` inside it

**Folder structure should be:**
```
public_html/
├── index.html
├── script.js
└── api/
    └── storage.php
```

#### Step 5: Create Data Directory
- In File Manager, navigate to the directory where you want to store data
- Create a new folder called `data` in the same directory as `storage.php` 
- **Important**: Set folder permissions to `755` (right-click → Permissions)

Your structure:
```
public_html/
├── index.html
├── script.js
└── api/
    ├── storage.php
    └── data/  (create this folder and set to 755)
```

#### Step 6: Test Your Setup
- Open your Infinity Free domain in a browser
- Create a countdown, note, or transaction
- Refresh the page - **your data should still be there!**
- Check File Manager → `api/data/` folder - you should see JSON files (countdowns.json, notes.json, etc.)

### Troubleshooting

**Data not saving?**
- Check browser console for errors (F12)
- Verify the `api/data` folder exists and has permissions `755`
- Make sure `storage.php` is readable

**Getting "Server error" messages?**
- Check that `api/storage.php` is uploaded correctly
- Verify file permissions (should be `644`)
- Check Infinity Free PHP error logs

**Files stuck in localStorage?**
- The app falls back to localStorage if the server is unreachable
- This is intentional - your data won't be lost!
- Once server is back online, data will sync

### File Descriptions

| File | Purpose |
|------|---------|
| `index.html` | Your dashboard UI (unchanged) |
| `script.js` | Updated with async/await for server API calls |
| `api/storage.php` | Backend API that saves/loads JSON files |
| `api/data/` | Folder where JSON files are stored |

### API Reference

The PHP API supports:

**Get Data:**
```
GET api/storage.php?action=get&key=countdowns
```

**Save Data:**
```
POST api/storage.php?action=set&key=countdowns
Body: [{"id": 123, "title": "Event", ...}]
```

**Delete:**
```
GET api/storage.php?action=delete&key=countdowns
```

**List All:**
```
GET api/storage.php?action=list
```

### Features & Data Types

Your app stores:
- **countdowns** - Track important dates
- **notes** - Write and organize notes
- **transactions** - Record income/expenses
- **goals** - Track progress on goals
- **ideas** - Capture brainstorms
- **propertyGoal** - Real estate savings goal
- **vault** - Password-protected entries
- **darkMode** - Your theme preference

All data is stored in JSON files on your server, completely under your control!

### Tips for Infinity Free

✅ **Works great for:**
- Small to medium personal projects
- Individual users (not high-traffic)
- Learning and testing

⚠️ **Keep in mind:**
- Free hosting may have uptime limits
- Always keep a backup of important data
- Test thoroughly before relying on it

### Upgrading Later

If you want more features:
1. **Add database** - Upgrade to a hosting plan that includes MySQL
2. **Better security** - Add authentication to the API
3. **Export data** - Use `api/storage.php?action=list` to backup all files

Enjoy your Life Planning Dashboard! 🎉
