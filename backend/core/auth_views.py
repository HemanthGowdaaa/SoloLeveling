from rest_framework import status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response
from rest_framework.permissions import AllowAny
from rest_framework_simplejwt.tokens import RefreshToken
from django.contrib.auth.models import User
from .auth_serializers import UserRegistrationSerializer, GoogleAuthSerializer
from .models import Profile

@api_view(['POST'])
@permission_classes([AllowAny])
def register(request):
    """Register a new user and create profile."""
    serializer = UserRegistrationSerializer(data=request.data)

    if serializer.is_valid():
        user = serializer.save()

        refresh = RefreshToken.for_user(user)

        return Response(
            {
                'success': True,
                'message': 'Registration successful',
                'data': {
                    'user': {
                        'id': user.id,
                        'username': user.username,
                        'email': user.email,
                    },
                    'tokens': {
                        'access': str(refresh.access_token),
                        'refresh': str(refresh),
                    },
                },
            },
            status=status.HTTP_201_CREATED,
        )

    return Response(
        {
            'success': False,
            'message': 'Registration failed',
            'errors': serializer.errors,
        },
        status=status.HTTP_400_BAD_REQUEST,
    )

@api_view(['POST'])
@permission_classes([AllowAny])
def login(request):
    """Login with username/email and password."""
    from .auth_serializers import UserLoginSerializer

    serializer = UserLoginSerializer(data=request.data)

    if serializer.is_valid():
        return Response(
            {
                'success': True,
                'message': 'Login successful',
                'data': serializer.validated_data,
            },
            status=status.HTTP_200_OK,
        )

    return Response(
        {
            'success': False,
            'message': 'Login failed',
            'errors': serializer.errors,
        },
        status=status.HTTP_401_UNAUTHORIZED,
    )

@api_view(['POST'])
@permission_classes([AllowAny])
def google_login(request):
    """
    Google OAuth login endpoint.
    Accepts a Google credential token, verifies it, creates/gets user,
    and returns JWT tokens.
    
    POST /api/auth/google/
    Body: { "token": "<google_credential_token>" }
    """
    serializer = GoogleAuthSerializer(data=request.data)

    if serializer.is_valid():
        data = serializer.validated_data
        return Response(
            {
                'success': True,
                'message': 'Google login successful',
                'data': {
                    'access': data['access'],
                    'refresh': data['refresh'],
                    'user': data['user'],
                    'created': data.get('created', False),
                },
            },
            status=status.HTTP_200_OK,
        )

    return Response(
        {
            'success': False,
            'message': 'Google authentication failed',
            'errors': serializer.errors,
        },
        status=status.HTTP_401_UNAUTHORIZED,
    )
