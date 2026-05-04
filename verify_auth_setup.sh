#!/bin/bash
# verify_auth_setup.sh
# Verify all authentication files are in place

echo "🔍 Verifying Authentication System Setup..."
echo ""

# Color codes
GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Function to check file
check_file() {
    if [ -f "$1" ]; then
        echo -e "${GREEN}✅${NC} $1"
        return 0
    else
        echo -e "${RED}❌${NC} $1 - NOT FOUND"
        return 1
    fi
}

# Function to check directory
check_dir() {
    if [ -d "$1" ]; then
        echo -e "${GREEN}✅${NC} $1/"
        return 0
    else
        echo -e "${RED}❌${NC} $1/ - NOT FOUND"
        return 1
    fi
}

echo "📦 BACKEND FILES:"
echo "─────────────────────────────────────────"
check_file "backend/backend/settings.py"
check_file "backend/backend/urls.py"
check_file "backend/core/auth_serializers.py"
check_file "backend/core/auth_views.py"
check_file "backend/core/auth_urls.py"

echo ""
echo "🎨 FRONTEND DIRECTORIES:"
echo "─────────────────────────────────────────"
check_dir "frontend/src/pages"
check_dir "frontend/src/styles"

echo ""
echo "📄 FRONTEND FILES:"
echo "─────────────────────────────────────────"
check_file "frontend/src/api/axios.js"
check_file "frontend/src/api/authService.js"
check_file "frontend/src/context/AuthContext.js"
check_file "frontend/src/pages/Login.jsx"
check_file "frontend/src/pages/Register.jsx"
check_file "frontend/src/styles/Auth.css"
check_file "frontend/src/Routes.jsx"
check_file "frontend/src/AppCore.jsx"
check_file "frontend/src/App.js"

echo ""
echo "📚 DOCUMENTATION:"
echo "─────────────────────────────────────────"
check_file "AUTHENTICATION.md"
check_file "AUTH_IMPLEMENTATION_CHECKLIST.md"
check_file "QUICK_START_AUTH.md"
check_file "AUTH_DELIVERY_SUMMARY.md"

echo ""
echo "🔧 DEPENDENCIES:"
echo "─────────────────────────────────────────"

# Check backend packages
echo "Backend packages:"
python -c "import rest_framework_simplejwt" 2>/dev/null && \
    echo -e "${GREEN}✅${NC} djangorestframework-simplejwt" || \
    echo -e "${YELLOW}⚠️${NC}  djangorestframework-simplejwt - NOT INSTALLED (run: pip install djangorestframework-simplejwt)"

python -c "import google.auth" 2>/dev/null && \
    echo -e "${GREEN}✅${NC} google-auth" || \
    echo -e "${YELLOW}⚠️${NC}  google-auth - NOT INSTALLED (run: pip install google-auth)"

# Check frontend packages (if npm installed)
if command -v npm &> /dev/null; then
    echo ""
    echo "Frontend packages:"
    npm list react-router-dom --prefix frontend &> /dev/null && \
        echo -e "${GREEN}✅${NC} react-router-dom" || \
        echo -e "${YELLOW}⚠️${NC}  react-router-dom - NOT INSTALLED (run: cd frontend && npm install react-router-dom)"
fi

echo ""
echo "✨ Setup Verification Complete!"
echo ""
echo "📝 Next Steps:"
echo "1. Install missing dependencies (shown above)"
echo "2. Run: python manage.py migrate"
echo "3. Run: python manage.py runserver (backend)"
echo "4. Run: npm start (frontend)"
echo "5. Visit: http://localhost:3000"
echo ""
