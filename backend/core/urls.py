from django.urls import path
from . import views

urlpatterns = [
    # Profile endpoints
    path('profile/', views.ProfileView.as_view(), name='profile'),
    
    # Quest endpoints
    path('quests/daily/', views.DailyQuestsView.as_view(), name='daily-quests'),
    path('quests/complete/', views.complete_quest, name='complete-quest'),
    
    # Interest endpoints (NEW)
    path('interests/', views.get_user_interests, name='user-interests'),
    path('interests/add/', views.add_user_interest, name='add-interest'),
]