#!/bin/bash
# Quick test script for LifePlan PHP Backend
# Run this to verify everything works before uploading

echo "🚀 LifePlan Backend Test Script"
echo "================================"
echo ""

# Check if PHP is installed
echo "✓ Checking PHP installation..."
if ! command -v php &> /dev/null; then
    echo "❌ PHP not found! Install PHP first"
    exit 1
fi
echo "  PHP version: $(php -v | head -n 1)"
echo ""

# Check if files exist
echo "✓ Checking files..."
FILES=("index.html" "script.js" "api/storage.php")
for file in "${FILES[@]}"; do
    if [ -f "$file" ]; then
        echo "  ✓ $file exists"
    else
        echo "  ❌ $file missing!"
    fi
done
echo ""

# Create data directory if it doesn't exist
echo "✓ Setting up data directory..."
mkdir -p api/data
chmod 755 api/data
echo "  Data directory: api/data/"
echo ""

# Start PHP server
echo "⚡ Starting PHP server..."
echo "  URL: http://localhost:8000"
echo "  Press Ctrl+C to stop"
echo ""
echo "Next steps:"
echo "1. Open http://localhost:8000 in your browser"
echo "2. Create a countdown or note"
echo "3. Refresh the page - data should still be there"
echo "4. Check api/data/ folder for JSON files"
echo ""

php -S localhost:8000
