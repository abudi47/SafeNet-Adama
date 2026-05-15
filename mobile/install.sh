#!/bin/bash

echo "🚀 SafeNet Mobile - Installation Script"
echo "========================================"
echo ""

# Check if Node.js is installed
if ! command -v node &> /dev/null; then
    echo "❌ Node.js is not installed. Please install Node.js 18+ first."
    echo "   Download from: https://nodejs.org/"
    exit 1
fi

echo "✅ Node.js version: $(node --version)"
echo ""

# Check if npm is installed
if ! command -v npm &> /dev/null; then
    echo "❌ npm is not installed."
    exit 1
fi

echo "✅ npm version: $(npm --version)"
echo ""

# Install dependencies
echo "📦 Installing dependencies..."
npm install

if [ $? -ne 0 ]; then
    echo "❌ Failed to install dependencies"
    exit 1
fi

echo ""
echo "✅ Dependencies installed successfully!"
echo ""

# Get local IP address
echo "🌐 Detecting your local IP address..."
if [[ "$OSTYPE" == "darwin"* ]]; then
    # macOS
    LOCAL_IP=$(ipconfig getifaddr en0 2>/dev/null || ipconfig getifaddr en1 2>/dev/null)
elif [[ "$OSTYPE" == "linux-gnu"* ]]; then
    # Linux
    LOCAL_IP=$(hostname -I | awk '{print $1}')
else
    # Windows (Git Bash)
    LOCAL_IP=$(ipconfig | grep -oP '(?<=IPv4 Address.*: )[\d.]+' | head -1)
fi

if [ -z "$LOCAL_IP" ]; then
    echo "⚠️  Could not detect IP address automatically"
    echo "   Please update manually in:"
    echo "   - src/lib/api.js (line 4)"
    echo "   - src/lib/socket.js (line 3)"
else
    echo "✅ Your local IP: $LOCAL_IP"
    echo ""
    echo "📝 Update these files with your IP:"
    echo "   1. src/lib/api.js - Line 4:"
    echo "      const API_URL = 'http://$LOCAL_IP:5000/api';"
    echo ""
    echo "   2. src/lib/socket.js - Line 3:"
    echo "      const SOCKET_URL = 'http://$LOCAL_IP:5000';"
fi

echo ""
echo "========================================"
echo "✅ Installation Complete!"
echo "========================================"
echo ""
echo "📋 Next Steps:"
echo ""
echo "1. Update API URLs (see above)"
echo "2. Start backend server:"
echo "   cd ../backend && npm run dev"
echo ""
echo "3. Start mobile app:"
echo "   npm start"
echo ""
echo "4. Scan QR code with Expo Go app"
echo ""
echo "📖 For detailed instructions, see:"
echo "   - QUICKSTART.md (5-minute guide)"
echo "   - SETUP.md (full setup guide)"
echo ""
echo "🔐 Test credentials:"
echo "   Badge: POL-042"
echo "   Password: password123"
echo ""
