from django.contrib import admin
from .models import Interest, UserInterest, Profile, Quest, UserQuest


# =========================
# INTEREST ADMIN
# =========================
@admin.register(Interest)
class InterestAdmin(admin.ModelAdmin):
    list_display = ['name', 'created_at']
    search_fields = ['name']
    list_filter = ['created_at']


# =========================
# USER INTEREST ADMIN
# =========================
@admin.register(UserInterest)
class UserInterestAdmin(admin.ModelAdmin):
    list_display = ['user', 'interest', 'added_at']
    list_filter = ['added_at', 'interest']
    search_fields = ['user__username', 'interest__name']
    readonly_fields = ['added_at']


# =========================
# PROFILE ADMIN (UPDATED)
# =========================
@admin.register(Profile)
class ProfileAdmin(admin.ModelAdmin):
    list_display = ['display_name', 'user', 'level', 'total_xp', 'streak', 'streak_frozen', 'created_at']
    list_filter = ['level', 'streak_frozen', 'created_at']
    search_fields = ['user__username', 'display_name', 'playerName']
    readonly_fields = ['created_at', 'updated_at']
    
    fieldsets = (
        ('User Reference', {
            'fields': ('user',)
        }),
        ('Display Info', {
            'fields': ('display_name', 'playerName', 'avatar'),
            'description': 'playerName is deprecated - use display_name instead'
        }),
        ('Level & XP', {
            'fields': ('level', 'xp', 'total_xp', 'totalXp'),
            'description': 'totalXp is deprecated - use total_xp instead'
        }),
        ('Streak System', {
            'fields': ('streak', 'last_active_date', 'streak_frozen', 'freeze_date')
        }),
        ('Legacy Fields', {
            'fields': ('buffer_used',),
            'classes': ('collapse',),
            'description': 'Deprecated fields - kept for backward compatibility'
        }),
        ('Metadata', {
            'fields': ('created_at', 'updated_at'),
            'classes': ('collapse',)
        }),
    )


# =========================
# QUEST ADMIN (UPDATED)
# =========================
@admin.register(Quest)
class QuestAdmin(admin.ModelAdmin):
    list_display = ['title', 'interest', 'difficulty', 'type', 'xp_reward', 'is_active', 'is_ai_generated', 'created_at']
    list_filter = ['difficulty', 'type', 'is_active', 'is_ai_generated', 'created_at']
    search_fields = ['title', 'description', 'category']
    readonly_fields = ['created_at', 'updated_at']
    
    fieldsets = (
        ('Quest Info', {
            'fields': ('title', 'description')
        }),
        ('Categorization', {
            'fields': ('interest', 'category'),
            'description': 'category is deprecated - use interest instead'
        }),
        ('Difficulty & Rewards', {
            'fields': ('difficulty', 'xp_reward')
        }),
        ('Type', {
            'fields': ('type', 'is_daily'),
            'description': 'is_daily is deprecated - use type field instead'
        }),
        ('Status', {
            'fields': ('is_active', 'is_ai_generated')
        }),
        ('Creator', {
            'fields': ('created_by',)
        }),
        ('Metadata', {
            'fields': ('created_at', 'updated_at'),
            'classes': ('collapse',)
        }),
    )


# =========================
# USER QUEST ADMIN (UPDATED)
# =========================
@admin.register(UserQuest)
class UserQuestAdmin(admin.ModelAdmin):
    list_display = ['user', 'quest', 'status', 'progress', 'assigned_date', 'is_streak_recovery']
    list_filter = ['status', 'is_streak_recovery', 'assigned_date', 'created_at']
    search_fields = ['user__username', 'quest__title']
    readonly_fields = ['created_at', 'updated_at']
    
    fieldsets = (
        ('Assignment', {
            'fields': ('user', 'quest')
        }),
        ('Status & Progress', {
            'fields': ('status', 'progress', 'completed'),
            'description': 'completed is deprecated - use status field instead'
        }),
        ('Timestamps', {
            'fields': ('assigned_date', 'started_at', 'completed_at')
        }),
        ('Streak Recovery', {
            'fields': ('is_streak_recovery',)
        }),
        ('Metadata', {
            'fields': ('created_at', 'updated_at'),
            'classes': ('collapse',)
        }),
    )
