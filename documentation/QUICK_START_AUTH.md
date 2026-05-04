# 🚀 Quick Start - Authentication Setup

## One-Time Setup (5 minutes)

### 1️⃣ Backend Dependencies

```bash
cd backend

# Install JWT and Google auth packages
pip install djangorestframework-simplejwt google-auth

# Alternative: Update requirements.txt
echo "djangorestframework-simplejwt==5.2.2" >> requirements.txt
echo "google-auth==2.16.0" >> requirements.txt
pip install -r requirements.txt

# Run migrations
python manage.py migrate

# Start backend server
python manage.py runserver
```

### 2️⃣ Frontend Dependencies

```bash
cd frontend

# Install React Router
npm install react-router-dom

# Start frontend
npm start
```

### 3️⃣ Google OAuth Setup (Optional but Recommended)

1. Go to [Google Cloud Console](https://console.cloud.google.com)
2. Create new project or select existing
3. Enable Google+ API
4. Create OAuth 2.0 credentials
5. Get Client ID
6. Add redirect URI: `http://localhost:3000`

### 4️⃣ Environment Variables (Optional)

**Backend** - `backend/.env`:
```env
GOOGLE_CLIENT_ID=YOUR_CLIENT_ID_HERE
```

**Frontend** - `frontend/.env`:
```env
REACT_APP_API_URL=http://localhost:8000/api
REACT_APP_GOOGLE_CLIENT_ID=YOUR_CLIENT_ID_HERE
```

---

## ✅ Verification (2 minutes)

### Test Backend API

```bash
# 1. Register
curl -X POST http://localhost:8000/api/auth/register/ \
  -H "Content-Type: application/json" \
  -d '{
    "username": "testuser",
    "email": "test@example.com",
    "password": "TestPass123!",
    "password_confirm": "TestPass123!"
  }'

# 2. Login
curl -X POST http://localhost:8000/api/auth/login/ \
  -H "Content-Type: application/json" \
  -d '{
    "username": "testuser",
    "password": "TestPass123!"
  }'
# Copy the "access" token from response

# 3. Test Authenticated Endpoint (replace TOKEN)
curl -X GET http://localhost:8000/api/auth/me/ \
  -H "Authorization: Bearer TOKEN"
```

### Test Frontend UI

1. Open http://localhost:3000
2. Should see **Login** page
3. Click **"Sign Up Here"**
4. Fill in form:
   - Username: `testuser`
   - Email: `test@example.com`
   - Password: `TestPass123!`
   - Confirm: `TestPass123!`
5. Click **Register** → Should redirect to login
6. Login with credentials → Should see **Dashboard**

---

## 🔧 Common Issues & Fixes

### Issue: "Module not found: rest_framework_simplejwt"
```bash
pip install djangorestframework-simplejwt
# OR update requirements.txt and run: pip install -r requirements.txt
```

### Issue: "Module not found: react-router-dom"
```bash
npm install react-router-dom
```

### Issue: "CORS Error"
- Check `CORS_ALLOWED_ORIGINS` in `backend/settings.py`
- Should include `http://localhost:3000`
- Restart Django server

### Issue: "Invalid Google token"
- Update `REACT_APP_GOOGLE_CLIENT_ID` in frontend `.env`
- Update client ID in `backend/core/auth_serializers.py` line ~115
- Set up OAuth in Google Cloud Console

### Issue: "Can't login"
- Check database migrations ran: `python manage.py migrate`
- Check user was created: `python manage.py shell`
- ```python
  from django.contrib.auth.models import User
  User.objects.all()
  ```

---

## 📝 File Locations Reference

### Backend Files Created
```
backend/
├── backend/
│   ├── settings.py .................... ✅ Updated (JWT config)
│   └── urls.py ....................... ✅ Updated (auth URLs)
└── core/
    ├── auth_serializers.py ........... ✅ Created (serializers)
    ├── auth_views.py ................ ✅ Created (endpoints)
    └── auth_urls.py ................. ✅ Created (routes)
```

### Frontend Files Created
```
frontend/src/
├── api/
│   ├── axios.js ..................... ✅ Updated (JWT interceptor)
│   └── authService.js .............. ✅ Created (API service)
├── context/
│   └── AuthContext.js .............. ✅ Updated (JWT state)
├── pages/ (NEW FOLDER)
│   ├── Login.jsx ................... ✅ Created
│   └── Register.jsx ............... ✅ Created
├── styles/ (NEW FOLDER)
│   └── Auth.css ................... ✅ Created
├── App.js ......................... ✅ Updated (routing)
├── AppCore.jsx ................... ✅ Created (game UI)
└── Routes.jsx ................... ✅ Created (routing setup)
```

---

## 🎯 What Now Works

✅ **User Registration**
- Sign up with username, email, password
- Automatic Profile creation
- Email validation

✅ **User Login**
- Login with username OR email
- JWT tokens (access + refresh)
- Token refresh flow

✅ **Google OAuth**
- Single-click Google login
- Auto-creates account if new user
- Returns JWT tokens

✅ **Protected Routes**
- Dashboard only visible when logged in
- Auto-redirect to login if not authenticated
- Token refresh on 401

✅ **Responsive UI**
- Login page styled like game theme
- Animations and effects
- Mobile-friendly

---

## 📚 Documentation

- **Full Guide:** See `AUTHENTICATION.md`
- **Checklist:** See `AUTH_IMPLEMENTATION_CHECKLIST.md`
- **API Docs:** In `AUTHENTICATION.md` → API Endpoints section

---

## 🎓 Key Features Explained

### JWT Tokens
- **Access Token**: Used to authenticate requests (1 hour)
- **Refresh Token**: Used to get new access token (7 days)
- Stored in localStorage
- Automatically attached to API requests

### Protected Routes
- `/login` → Anyone (redirects to dashboard if logged in)
- `/register` → Anyone (redirects to dashboard if logged in)
- `/dashboard` → Only logged in users

### Auto-Redirect
- After login → Dashboard
- After logout → Login page
- If no token → Login page

---

## 💡 Tips

1. **Keep tokens secure:**
   - In production, consider httpOnly cookies
   - Never expose tokens in URLs

2. **Test Google OAuth:**
   - Requires valid Client ID
   - Requires redirect URI setup
   - Test in browser console for errors

3. **Database:**
   - Run migrations after code changes
   - Profile auto-created on register

4. **Debugging:**
   - Check browser DevTools → Application → LocalStorage
   - Check browser Console for errors
   - Check Django terminal for backend errors
   - Use `curl` to test API endpoints

---

## ❓ Need Help?

1. Check `AUTHENTICATION.md` → Troubleshooting
2. Check backend logs: `python manage.py runserver`
3. Check frontend console: F12 → Console
4. Check Network tab for API calls
5. Verify all dependencies installed

---

**Ready to go!** 🚀

After dependencies are installed and migrations run, both servers should work perfectly.
