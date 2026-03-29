# 🚀 Quick Start - PHP Backend Integration

## What You Got

Your Life Planning Dashboard now stores data on the server (not just browser storage) using PHP! This means:
- ✅ Data persists even after clearing browser cache
- ✅ Works perfectly on Infinity Free hosting
- ✅ Falls back to localStorage if server unavailable
- ✅ Simple JSON file storage (easy to backup/export)

## 3-Step Setup

### Step 1: Test Locally
```bash
cd ~/Aston
php -S localhost:8000
```
Then open http://localhost:8000 and verify data saves when you refresh.

### Step 2: Upload to Infinity Free
1. **Upload files** via File Manager:
   - `index.html`
   - `script.js`
   - `api/storage.php` (in an `api/` folder)

2. **Create data folder**:
   - Create `api/data/` folder
   - Set permissions to `755`

3. **Test**:
   - Open your site
   - Create a countdown
   - Refresh page
   - Data should still be there!

### Step 3: Verify Data Files
In File Manager, check `api/data/` → you should see:
- countdowns.json
- notes.json
- transactions.json
- goals.json
- ideas.json
- propertyGoal.json
- vault.json
- darkMode.json

**Done!** Your data now syncs to the server. 🎉

## File Structure
```
~/Aston/
├── index.html           (unchanged)
├── script.js            (updated with async API calls)
├── api/
│   ├── storage.php      (NEW - the PHP backend)
│   └── data/            (NEW - creates files here automatically)
├── SETUP_GUIDE.md       (detailed setup instructions)
├── CHANGES.md           (what changed)
├── DATA_GUIDE.md        (JSON structure reference)
└── test-server.sh       (run local test)
```

## How It Works

**Before (localStorage only):**
```
User Input → Browser Memory
```

**After (Server + Backup):**
```
User Input → PHP API → JSON File
             → localStorage (backup)
```

If server is down, it automatically falls back to localStorage. No data loss!

## Quick Troubleshooting

| Problem | Solution |
|---------|----------|
| Data not saving | Check `api/data/` folder exists and has 755 permissions |
| API errors | Verify `api/storage.php` is uploaded correctly |
| Old data missing | Check File Manager - files might still be creating |
| localhost not working | Install PHP: `brew install php` (Mac) or `apt install php` (Linux) |

## File Purposes

| File | Purpose |
|------|---------|
| **storage.php** | Backend API that reads/writes JSON files |
| **script.js** | Frontend - now uses async/await for API calls |
| **SETUP_GUIDE.md** | Detailed Infinity Free deployment guide |
| **DATA_GUIDE.md** | JSON data structure reference |
| **CHANGES.md** | Technical changes documentation |
| **test-server.sh** | Local testing script |

## Key Improvements

🎯 **Reliability**
- Data survives browser cache clear
- Automatic offline backup
- JSON files easy to restore

⚡ **Performance**
- Fast JSON file access
- No database complexity
- Works on any hosting

🔒 **Control**
- Own your data (stored on your server)
- Easy to backup/export
- No third-party dependencies

## Next Steps

1. ✅ Run `php -S localhost:8000` to test locally
2. ✅ Create test data (countdown, note, goal)
3. ✅ Refresh page → data persists? ✅ Success!
4. ✅ Upload to Infinity Free using SETUP_GUIDE.md
5. ✅ Verify api/data/ folder has 755 permissions
6. ✅ Create data on live site → refresh → data persists?
7. ✅ Done! Your dashboard is online!

## Pro Tips

💡 **Backup your data regularly:**
- Download `api/data/` folder monthly
- Keep a safe copy on your computer

💡 **Monitor file sizes:**
- Check File Manager occasionally
- Delete old completed goals to keep files small

💡 **Use browser console:**
- Press F12 while using dashboard
- Check "Network" tab to see API calls
- Check "Console" for any errors

## Upgrading Later

Want more features?
- Add MySQL database (better for growth)
- Add authentication (protect access)
- Add cloud backup (Google Drive, Dropbox)
- All possible with existing setup!

## Support Resources

- **Infinity Free Help:** https://docs.infinityfree.net
- **PHP Manual:** https://www.php.net/manual
- **JSON Format:** https://www.json.org
- **Your files:** SETUP_GUIDE.md, DATA_GUIDE.md, CHANGES.md

---

**Questions?** Check the detailed guides:
- 📖 SETUP_GUIDE.md → Infinity Free deployment
- 📊 DATA_GUIDE.md → JSON data structures
- 🔧 CHANGES.md → Technical details

Your LifePlan dashboard is ready! 🚀
