from django.urls import path
from . import views

urlpatterns = [
    path('profile/', views.ProfileView.as_view(), name='profile'),
    path('quests/daily/', views.DailyQuestsView.as_view(), name='daily-quests'),
    path('quests/complete/', views.complete_quest, name='complete-quest'),
]