"""
auth_views.py
─────────────────────────────────────────────────────────
API views for authentication (register, login, Google)
"""

from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.decorators import api_view, permission_classes
from django.contrib.auth.models import User

from .auth_serializers import (
    UserRegistrationSerializer,
    UserLoginSerializer,
    GoogleAuthSerializer,
    UserDetailSerializer,
    ProfileSerializer
)
from .models import Profile


# ──────────────────────────────────────────────────────────
# REGISTER - POST /api/auth/register/
# ──────────────────────────────────────────────────────────
class RegisterView(APIView):
    """
    Register a new user.
    
    POST /api/auth/register/
    {
        "username": "john_doe",
        "email": "john@example.com",
        "password": "SecurePass123!",
        "password_confirm": "SecurePass123!"
    }
    """
    
    permission_classes = (AllowAny,)
    
    def post(self, request, *args, **kwargs):
        serializer = UserRegistrationSerializer(data=request.data)
        
        if serializer.is_valid():
            user = serializer.save()
            
            return Response({
                'success': True,
                'message': 'Registration successful. Please login.',
                'user': {
                    'id': user.id,
                    'username': user.username,
                    'email': user.email,
                }
            }, status=status.HTTP_201_CREATED)
        
        return Response({
            'success': False,
            'errors': serializer.errors
        }, status=status.HTTP_400_BAD_REQUEST)


# ──────────────────────────────────────────────────────────
# LOGIN - POST /api/auth/login/
# ──────────────────────────────────────────────────────────
class LoginView(APIView):
    """
    Login with email or username + password.
    Returns JWT access and refresh tokens.
    
    POST /api/auth/login/
    {
        "username": "john@example.com",  // or "john_doe"
        "password": "SecurePass123!"
    }
    """
    
    permission_classes = (AllowAny,)
    
    def post(self, request, *args, **kwargs):
        serializer = UserLoginSerializer(data=request.data)
        
        if serializer.is_valid():
            data = serializer.validated_data
            
            return Response({
                'success': True,
                'message': 'Login successful.',
                'access': data['access'],
                'refresh': data['refresh'],
                'user': data['user']
            }, status=status.HTTP_200_OK)
        
        return Response({
            'success': False,
            'errors': serializer.errors
        }, status=status.HTTP_400_BAD_REQUEST)


# ──────────────────────────────────────────────────────────
# GOOGLE AUTH - POST /api/auth/google/
# ──────────────────────────────────────────────────────────
class GoogleAuthView(APIView):
    """
    Login with Google OAuth token.
    Returns JWT tokens and user info.
    
    POST /api/auth/google/
    {
        "token": "google_id_token_from_frontend"
    }
    """
    
    permission_classes = (AllowAny,)
    
    def post(self, request, *args, **kwargs):
        serializer = GoogleAuthSerializer(data=request.data)
        
        if serializer.is_valid():
            data = serializer.validated_data
            
            return Response({
                'success': True,
                'message': 'Google login successful.',
                'access': data['access'],
                'refresh': data['refresh'],
                'user': data['user'],
                'created': data['created']  # True if new user
            }, status=status.HTTP_200_OK)
        
        return Response({
            'success': False,
            'errors': serializer.errors
        }, status=status.HTTP_400_BAD_REQUEST)


# ──────────────────────────────────────────────────────────
# GET CURRENT USER - GET /api/auth/me/
# ──────────────────────────────────────────────────────────
class UserMeView(APIView):
    """
    Get current authenticated user info and profile.
    
    GET /api/auth/me/
    Headers: Authorization: Bearer <access_token>
    """
    
    permission_classes = (IsAuthenticated,)
    
    def get(self, request, *args, **kwargs):
        serializer = UserDetailSerializer(request.user)
        
        return Response({
            'success': True,
            'user': serializer.data
        }, status=status.HTTP_200_OK)


# ──────────────────────────────────────────────────────────
# GET PROFILE - GET /api/auth/profile/
# ──────────────────────────────────────────────────────────
class UserProfileView(APIView):
    """
    Get current user's game profile (detailed).
    
    GET /api/auth/profile/
    Headers: Authorization: Bearer <access_token>
    """
    
    permission_classes = (IsAuthenticated,)
    
    def get(self, request, *args, **kwargs):
        try:
            profile = request.user.profile
            serializer = ProfileSerializer(profile)
            
            return Response({
                'success': True,
                'profile': serializer.data
            }, status=status.HTTP_200_OK)
        
        except Profile.DoesNotExist:
            return Response({
                'success': False,
                'error': 'Profile not found.'
            }, status=status.HTTP_404_NOT_FOUND)


# ──────────────────────────────────────────────────────────
# LOGOUT - POST /api/auth/logout/ (optional)
# ──────────────────────────────────────────────────────────
class LogoutView(APIView):
    """
    Logout (optional - mainly for frontend state clearing).
    Refresh token blacklist can be added with rest_framework_simplejwt.
    
    POST /api/auth/logout/
    Headers: Authorization: Bearer <access_token>
    """
    
    permission_classes = (IsAuthenticated,)
    
    def post(self, request, *args, **kwargs):
        # SimpleJWT handles token invalidation on frontend
        # Optional: blacklist refresh token here if using TokenBlacklist
        
        return Response({
            'success': True,
            'message': 'Logged out successfully.'
        }, status=status.HTTP_200_OK)


# ──────────────────────────────────────────────────────────
# REFRESH TOKEN - POST /api/auth/token/refresh/
# ──────────────────────────────────────────────────────────
from rest_framework_simplejwt.views import TokenRefreshView as SimpleJWTTokenRefreshView

class TokenRefreshView(SimpleJWTTokenRefreshView):
    """
    Refresh access token using refresh token.
    
    POST /api/auth/token/refresh/
    {
        "refresh": "refresh_token"
    }
    """
    pass
