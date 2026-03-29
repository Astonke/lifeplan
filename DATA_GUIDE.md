# LifePlan Data Storage Guide

## Quick Reference

Your data is stored in simple JSON files on the server.

### Where Data Lives

```
api/
├── storage.php      ← API backend
└── data/            ← Data folder (contains JSON files)
    ├── countdowns.json
    ├── notes.json
    ├── transactions.json
    ├── goals.json
    ├── ideas.json
    ├── propertyGoal.json
    ├── vault.json
    └── darkMode.json
```

## Data Structures

### Countdowns
```json
[
  {
    "id": 1704067200000,
    "title": "Birthday",
    "date": "2024-12-25",
    "color": "indigo",
    "created": "2024-01-01T00:00:00.000Z"
  }
]
```

### Notes
```json
[
  {
    "id": 1704067200000,
    "title": "Meeting notes",
    "category": "work",
    "content": "Discussed project timeline...",
    "created": "2024-01-01T00:00:00.000Z",
    "updated": "2024-01-02T00:00:00.000Z"
  }
]
```

### Transactions
```json
[
  {
    "id": 1704067200000,
    "desc": "Salary",
    "amount": 5000,
    "type": "income",
    "date": "2024-01-01T00:00:00.000Z"
  }
]
```

### Goals
```json
[
  {
    "id": 1704067200000,
    "title": "Learn Spanish",
    "category": "education",
    "date": "2024-12-31",
    "desc": "Become fluent in Spanish",
    "milestones": [],
    "progress": 45,
    "created": "2024-01-01T00:00:00.000Z"
  }
]
```

### Ideas
```json
[
  {
    "id": 1704067200000,
    "title": "Mobile app idea",
    "category": "app",
    "desc": "An app to help track habits...",
    "created": "2024-01-01T00:00:00.000Z"
  }
]
```

### Property Goal
```json
{
  "target": 500000,
  "current": 150000,
  "monthly": 2000,
  "date": "2027-12-31"
}
```

### Vault (encrypted)
```json
{
  "passwordHash": "12345",
  "entries": [
    {
      "id": 1704067200000,
      "title": "Gmail",
      "username": "myemail@gmail.com",
      "password": "b2JmdXNjYXRlZA==",
      "created": "2024-01-01T00:00:00.000Z"
    }
  ]
}
```

### Dark Mode
```json
false
```

## API Endpoints

### GET - Retrieve Data
```bash
curl "http://localhost:8000/api/storage.php?action=get&key=countdowns"
```

Response:
```json
{
  "success": true,
  "data": [...]
}
```

### POST - Save Data
```bash
curl -X POST "http://localhost:8000/api/storage.php?action=set&key=countdowns" \
  -H "Content-Type: application/json" \
  -d '[{"id": 123, "title": "Event", ...}]'
```

Response:
```json
{
  "success": true,
  "message": "Data saved successfully"
}
```

### GET - Delete Data
```bash
curl "http://localhost:8000/api/storage.php?action=delete&key=countdowns"
```

Response:
```json
{
  "success": true,
  "message": "Data deleted successfully"
}
```

### GET - List All Keys
```bash
curl "http://localhost:8000/api/storage.php?action=list"
```

Response:
```json
{
  "success": true,
  "keys": ["countdowns", "notes", "transactions", ...]
}
```

## Backup & Recovery

### Manual Backup
1. Go to File Manager (Infinity Free)
2. Download the entire `api/data/` folder
3. Save it somewhere safe

### Restore from Backup
1. Upload JSON files to `api/data/` folder
2. Set folder permissions to 755
3. Refresh your dashboard - data restored!

## Exporting Data

### Export as ZIP
```bash
cd api/data
zip -r backup.zip *.json
# Download backup.zip
```

### Convert to CSV (Excel)
You can open JSON files in Excel:
1. Download a JSON file (e.g., transactions.json)
2. Open in Excel → Data → From Text
3. Choose JSON format

### Export Everything
```bash
curl "http://localhost:8000/api/storage.php?action=list" \
  > all_keys.json
```

Then download each file individually.

## Modifying Data Directly

You can edit JSON files directly in File Manager:

1. Open `api/data/countdowns.json`
2. Edit the JSON (be careful with syntax!)
3. Save changes
4. Refresh dashboard

Example: Changing a countdown date
```json
// Before
{
  "id": 1704067200000,
  "title": "Birthday",
  "date": "2024-12-25",
}

// After
{
  "id": 1704067200000,
  "title": "Birthday",
  "date": "2024-12-31",  // Changed!
}
```

⚠️ **Careful:** Invalid JSON will break your app!

## Troubleshooting

### Data not saving
- Check `api/data/` folder exists
- Verify folder permissions are 755
- Check console (F12) for errors
- Verify `storage.php` is readable

### Files are empty
- They're probably still being created
- Refresh after a few seconds
- Check that PHP has write permissions

### Can't see my old data
- Files might be in wrong location
- Check spelling: `api/data/` not `api/Data/` or `api/data_`
- Download a fresh copy and re-upload

### API returns error
- Check storage.php is copied completely
- Verify no special characters in filenames
- Make sure CORS is enabled (handled automatically)

## Advanced: Custom API Usage

You can use the API from other apps/scripts:

```javascript
// Create new countdown
fetch('api/storage.php?action=get&key=countdowns')
  .then(r => r.json())
  .then(data => {
    const countdowns = data.data || [];
    countdowns.push({
      id: Date.now(),
      title: "New Event",
      date: "2024-12-31",
      color: "indigo",
      created: new Date().toISOString()
    });
    
    return fetch('api/storage.php?action=set&key=countdowns', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(countdowns)
    });
  })
  .then(r => r.json())
  .then(data => console.log('Saved!', data));
```

## File Limits

- Individual JSON file size: Usually < 1MB (plenty for personal use)
- Total storage: Usually 10GB+ on Infinity Free
- Max countdowns: ~50,000 (before file gets large)
- Practical limit: Focus on organization, not quantity

## Best Practices

✅ **Do:**
- Keep JSON files organized and clean
- Regularly backup important data
- Use meaningful titles and descriptions
- Archive old completed goals

❌ **Don't:**
- Edit JSON files without backing up first
- Use special characters in filenames
- Store sensitive data in vault without unique passwords
- Rely solely on server (use browser backup too)

## Questions?

If something isn't working:
1. Check browser console (F12) for errors
2. Verify files are in correct locations
3. Check file permissions
4. Look at server error logs
5. Test with curl commands above

Everything is local to your server - you have full control! 🎉
