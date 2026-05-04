"""
auth_urls.py
─────────────────────────────────────────────────────────
Auth endpoint URLs
"""

from django.urls import path
from .auth_views import (
    RegisterView,
    LoginView,
    GoogleAuthView,
    UserMeView,
    UserProfileView,
    LogoutView,
    TokenRefreshView,
)

urlpatterns = [
    # Auth endpoints
    path('auth/register/', RegisterView.as_view(), name='register'),
    path('auth/login/', LoginView.as_view(), name='login'),
    path('auth/google/', GoogleAuthView.as_view(), name='google-auth'),
    path('auth/me/', UserMeView.as_view(), name='user-me'),
    path('auth/profile/', UserProfileView.as_view(), name='user-profile'),
    path('auth/logout/', LogoutView.as_view(), name='logout'),
    path('auth/token/refresh/', TokenRefreshView.as_view(), name='token-refresh'),
]
