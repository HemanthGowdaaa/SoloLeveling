from django.urls import path
from . import views, auth_views

urlpatterns = [
    # Authentication
    path('register/', auth_views.register, name='register'),
    path('login/', auth_views.login, name='login'),
    path('auth/google/', auth_views.google_login, name='google-login'),

    # Profile
    path('profile/', views.ProfileView.as_view(), name='profile'),

    # Quests
    path('quests/daily/', views.DailyQuestsView.as_view(), name='daily-quests'),
    path('quests/today/', views.today_quest, name='today-quest'),
    path('quests/complete/', views.complete_quest, name='complete-quest'),

    # Interests
    path('interests/', views.list_interests, name='list-interests'),
    path('interests/search/', views.search_interests, name='search-interests'),
    path('interests/add/', views.add_interest, name='add-interest'),
    path('interests/remove/', views.remove_interest, name='remove-interest'),
]