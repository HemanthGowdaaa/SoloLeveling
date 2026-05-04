from rest_framework import serializers
from django.contrib.auth.models import User
from .models import Profile, Quest, UserQuest, Interest, UserInterest


# =========================
# INTEREST SERIALIZER
# =========================
class InterestSerializer(serializers.ModelSerializer):
    class Meta:
        model = Interest
        fields = ['id', 'name', 'created_at']
        read_only_fields = ['created_at']


# =========================
# USER INTEREST SERIALIZER
# =========================
class UserInterestSerializer(serializers.ModelSerializer):
    interest = InterestSerializer(read_only=True)
    interest_id = serializers.PrimaryKeyRelatedField(
        write_only=True,
        queryset=Interest.objects.all(),
        source='interest'
    )

    class Meta:
        model = UserInterest
        fields = ['id', 'interest', 'interest_id', 'added_at']
        read_only_fields = ['added_at']


# =========================
# PROFILE SERIALIZER (UPDATED)
# =========================
class ProfileSerializer(serializers.ModelSerializer):
    """
    Serializes Profile model with both old and new fields.
    Backward compatible: accepts/returns all existing fields.
    """
    user_id = serializers.IntegerField(source='user.id', read_only=True)
    username = serializers.CharField(source='user.username', read_only=True)

    class Meta:
        model = Profile
        fields = [
            # User reference
            'id', 'user_id', 'username',
            
            # Old fields (backward compat)
            'playerName', 'buffer_used',
            
            # New fields
            'display_name', 'avatar',
            'level', 'xp', 'totalXp', 'total_xp',
            'streak', 'last_active_date',
            'streak_frozen', 'freeze_date',
            'created_at', 'updated_at'
        ]
        read_only_fields = ['user_id', 'username', 'created_at', 'updated_at']


# =========================
# QUEST SERIALIZER (UPDATED)
# =========================
class QuestSerializer(serializers.ModelSerializer):
    """
    Serializes Quest model with both old and new fields.
    """
    interest_name = serializers.CharField(source='interest.name', read_only=True)
    created_by_username = serializers.CharField(source='created_by.username', read_only=True, allow_null=True)

    class Meta:
        model = Quest
        fields = [
            'id',
            'title', 'description',
            
            # Old fields (backward compat)
            'category', 'is_daily',
            
            # New fields
            'interest', 'interest_name',
            'difficulty', 'xp_reward',
            'type',
            'is_active', 'is_ai_generated',
            'created_by', 'created_by_username',
            'created_at', 'updated_at'
        ]
        read_only_fields = ['created_at', 'updated_at']


# =========================
# USER QUEST SERIALIZER (UPDATED)
# =========================
class UserQuestSerializer(serializers.ModelSerializer):
    """
    Serializes UserQuest model tracking user progress on quests.
    """
    quest = QuestSerializer(read_only=True)
    quest_id = serializers.PrimaryKeyRelatedField(
        write_only=True,
        queryset=Quest.objects.all(),
        source='quest'
    )
    user_id = serializers.IntegerField(source='user.id', read_only=True)

    class Meta:
        model = UserQuest
        fields = [
            'id',
            'user_id',
            'quest', 'quest_id',
            
            # Old fields (backward compat)
            'completed',
            
            # New fields
            'status', 'progress',
            'assigned_date', 'started_at', 'completed_at',
            'is_streak_recovery',
            'created_at', 'updated_at'
        ]
        read_only_fields = ['user_id', 'created_at', 'updated_at']