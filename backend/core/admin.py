from django.contrib import admin
from .models import Profile, Quest, UserQuest, Interest, UserInterest, DailyQuest


@admin.register(Profile)
class ProfileAdmin(admin.ModelAdmin):
    list_display = ('user', 'playerName', 'level', 'xp', 'streak', 'created_at')
    search_fields = ('user__username', 'playerName', 'display_name')
    list_filter = ('level',)
    readonly_fields = ('created_at', 'updated_at')


@admin.register(Quest)
class QuestAdmin(admin.ModelAdmin):
    list_display = ('title', 'category', 'difficulty', 'xp_reward', 'is_daily', 'is_ai_generated')
    search_fields = ('title', 'description')
    list_filter = ('category', 'difficulty', 'is_daily', 'is_ai_generated')


@admin.register(UserQuest)
class UserQuestAdmin(admin.ModelAdmin):
    list_display = ('user', 'quest', 'completed', 'assigned_date', 'completed_at')
    search_fields = ('user__username', 'quest__title')
    list_filter = ('completed',)


@admin.register(Interest)
class InterestAdmin(admin.ModelAdmin):
    list_display = ('name', 'slug', 'category', 'icon', 'popularity_score', 'created_at')
    search_fields = ('name', 'slug', 'category')
    list_filter = ('category',)
    prepopulated_fields = {'slug': ('name',)}


@admin.register(UserInterest)
class UserInterestAdmin(admin.ModelAdmin):
    list_display = ('user', 'interest', 'affinity_score', 'created_at')
    search_fields = ('user__username', 'interest__name')
    list_filter = ('interest__category',)


@admin.register(DailyQuest)
class DailyQuestAdmin(admin.ModelAdmin):
    list_display = ('user', 'quest', 'generated_date')
    search_fields = ('user__username', 'quest__title')
    list_filter = ('generated_date',)
