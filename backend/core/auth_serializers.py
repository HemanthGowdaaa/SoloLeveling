"""
auth_serializers.py
─────────────────────────────────────────────────────────
Serializers for authentication (register, login, Google)
"""

from rest_framework import serializers
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer
from django.contrib.auth.models import User
from django.contrib.auth.hashers import make_password
from .models import Profile
import re
import os
from google.auth.transport import requests as google_requests
from google.oauth2 import id_token


class UserRegistrationSerializer(serializers.ModelSerializer):
    """Register a new user and create Profile."""
    
    password = serializers.CharField(
        write_only=True, 
        required=True,
        style={'input_type': 'password'},
        min_length=8,
        error_messages={
            'required': 'Password is required.',
            'min_length': 'Password must be at least 8 characters.'
        }
    )
    password_confirm = serializers.CharField(
        write_only=True,
        required=True,
        style={'input_type': 'password'},
        error_messages={'required': 'Confirm password is required.'}
    )
    email = serializers.EmailField(required=True)
    
    class Meta:
        model = User
        fields = ('username', 'email', 'password', 'password_confirm')
        extra_kwargs = {
            'username': {
                'required': True,
                'min_length': 3,
                'max_length': 150,
                'error_messages': {
                    'required': 'Username is required.',
                    'min_length': 'Username must be at least 3 characters.',
                }
            }
        }
    
    def validate_username(self, value):
        """Validate username is unique and alphanumeric."""
        if User.objects.filter(username=value).exists():
            raise serializers.ValidationError('Username already exists.')
        if not re.match(r'^[a-zA-Z0-9_]+$', value):
            raise serializers.ValidationError('Username can only contain letters, numbers, and underscores.')
        return value
    
    def validate_email(self, value):
        """Validate email is unique."""
        if User.objects.filter(email=value).exists():
            raise serializers.ValidationError('Email already registered.')
        return value
    
    def validate(self, data):
        """Validate passwords match."""
        password = data.get('password')
        password_confirm = data.get('password_confirm')
        
        if password != password_confirm:
            raise serializers.ValidationError({'password_confirm': 'Passwords do not match.'})
        
        return data
    
    def create(self, validated_data):
        """Create user and automatically create Profile."""
        validated_data.pop('password_confirm')
        password = validated_data.pop('password')
        
        # Create user
        user = User.objects.create_user(**validated_data, password=password)
        
        # Auto-create profile
        Profile.objects.create(
            user=user,
            display_name=user.username,
            playerName=user.username
        )
        
        return user


class UserLoginSerializer(TokenObtainPairSerializer):
    """
    Login with email or username + password.
    Returns access + refresh tokens.
    """
    
    username = serializers.CharField(required=True, write_only=True)
    password = serializers.CharField(required=True, write_only=True, style={'input_type': 'password'})
    
    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        # Remove default username validation since we accept email too
        if 'username' in self.fields:
            del self.fields['username']
        if 'password' in self.fields:
            del self.fields['password']
    
    def validate(self, attrs):
        """Validate email/username and password."""
        
        username_or_email = self.initial_data.get('username', '')
        password = self.initial_data.get('password', '')
        
        if not username_or_email or not password:
            raise serializers.ValidationError('Username/Email and password are required.')
        
        # Try to authenticate by username first, then by email
        user = None
        
        # Check if input is email
        if '@' in username_or_email:
            try:
                user = User.objects.get(email=username_or_email)
            except User.DoesNotExist:
                raise serializers.ValidationError('Invalid credentials.')
        else:
            # Try by username
            try:
                user = User.objects.get(username=username_or_email)
            except User.DoesNotExist:
                raise serializers.ValidationError('Invalid credentials.')
        
        # Verify password
        if not user.check_password(password):
            raise serializers.ValidationError('Invalid credentials.')
        
        # Get tokens
        refresh = self.get_token(user)
        
        return {
            'refresh': str(refresh),
            'access': str(refresh.access_token),
            'user': {
                'id': user.id,
                'username': user.username,
                'email': user.email,
            }
        }


class GoogleAuthSerializer(serializers.Serializer):
    """
    Google OAuth login.
    Accept Google token from frontend, return JWT.
    """
    
    token = serializers.CharField(required=True, write_only=True)
    
    def validate_token(self, value):
        """Verify Google token and get user info."""
        try:
            google_client_id = os.getenv('GOOGLE_OAUTH_CLIENT_ID')
            if not google_client_id:
                raise ValueError('GOOGLE_OAUTH_CLIENT_ID environment variable not set')

            # Verify token with Google
            idinfo = id_token.verify_oauth2_token(
                value,
                google_requests.Request(),
                audience=google_client_id
            )

            if idinfo['iss'] not in ['accounts.google.com', 'https://accounts.google.com']:
                raise ValueError('Invalid issuer.')

            return idinfo

        except ValueError as e:
            raise serializers.ValidationError(f'Invalid Google token: {str(e)}')
    
    def validate(self, data):
        """Create or get user from Google info."""
        idinfo = data.get('token')
        
        email = idinfo.get('email')
        name = idinfo.get('name', 'GoogleUser')
        google_id = idinfo.get('sub')
        
        if not email:
            raise serializers.ValidationError('Email not provided by Google.')
        
        # Get or create user
        user, created = User.objects.get_or_create(
            email=email,
            defaults={
                'username': email.split('@')[0],  # Use email prefix as username
                'first_name': name.split()[0] if name else '',
                'last_name': ' '.join(name.split()[1:]) if len(name.split()) > 1 else '',
            }
        )
        
        # Create profile if doesn't exist
        if not hasattr(user, 'profile'):
            Profile.objects.create(
                user=user,
                display_name=name,
                playerName=name
            )
        
        # Generate JWT tokens
        from rest_framework_simplejwt.tokens import RefreshToken
        refresh = RefreshToken.for_user(user)
        
        return {
            'refresh': str(refresh),
            'access': str(refresh.access_token),
            'user': {
                'id': user.id,
                'username': user.username,
                'email': user.email,
                'name': name,
            },
            'created': created
        }


class UserDetailSerializer(serializers.ModelSerializer):
    """Get current user profile info."""
    
    profile = serializers.SerializerMethodField()
    
    class Meta:
        model = User
        fields = ('id', 'username', 'email', 'first_name', 'last_name', 'profile')
    
    def get_profile(self, obj):
        """Include profile data if exists."""
        try:
            profile = obj.profile
            return {
                'display_name': profile.display_name,
                'avatar': profile.avatar,
                'level': profile.level,
                'total_xp': profile.total_xp,
                'streak': profile.streak,
            }
        except:
            return None


class ProfileSerializer(serializers.ModelSerializer):
    """Serialize Profile with both old and new fields."""
    
    username = serializers.SerializerMethodField()
    email = serializers.SerializerMethodField()
    interests = serializers.SerializerMethodField()
    
    class Meta:
        model = Profile
        fields = (
            'id', 'user',
            'username', 'email',
            # Old fields (backward compat)
            'playerName', 'buffer_used', 'totalXp',
            # New fields
            'display_name', 'avatar', 'total_xp',
            'level', 'xp', 'streak', 'last_active_date',
            'streak_frozen', 'freeze_date',
            'created_at', 'updated_at', 'interests'
        )
        read_only_fields = ('id', 'user', 'created_at', 'updated_at')
    
    def get_username(self, obj):
        return obj.user.username
    
    def get_email(self, obj):
        return obj.user.email

    def get_interests(self, obj):
        from .serializers import UserInterestSerializer
        user_interests = obj.user.user_interests.all()
        return UserInterestSerializer(user_interests, many=True).data
