from rest_framework import serializers
from .models import Profile, Quest, UserQuest, Interest, UserInterest

class InterestSerializer(serializers.ModelSerializer):
    class Meta:
        model = Interest
        fields = ('id', 'name', 'slug', 'category', 'icon', 'popularity_score', 'created_at')

class UserInterestSerializer(serializers.ModelSerializer):
    interest = InterestSerializer(read_only=True)
    interest_id = serializers.IntegerField(write_only=True)

    class Meta:
        model = UserInterest
        fields = ('id', 'interest', 'interest_id', 'affinity_score', 'created_at')

class ProfileSerializer(serializers.ModelSerializer):
    username = serializers.CharField(source='user.username', read_only=True)
    email = serializers.CharField(source='user.email', read_only=True)
    lastCompleted = serializers.DateField(source='last_active_date', allow_null=True, required=False)
    interests = serializers.SerializerMethodField()

    class Meta:
        model = Profile
        fields = ('id', 'username', 'email', 'playerName', 'display_name', 'avatar',
                  'level', 'xp', 'totalXp', 'total_xp', 'streak', 'lastCompleted',
                  'skills', 'catXp', 'achievements', 'interests')
        read_only_fields = ('id',)

    def get_interests(self, obj):
        user_interests = obj.user.user_interests.all()
        return UserInterestSerializer(user_interests, many=True).data

class QuestSerializer(serializers.ModelSerializer):
    cat = serializers.CharField(source='category')
    desc = serializers.CharField(source='description')
    diff = serializers.CharField(source='difficulty')
    xp = serializers.IntegerField(source='xp_reward')
    completed = serializers.SerializerMethodField()

    class Meta:
        model = Quest
        fields = ('id', 'title', 'desc', 'cat', 'diff', 'xp', 'is_daily', 'completed',
                  'archetype', 'modifier', 'required_artifact', 'verification_observation')

    def get_completed(self, obj):
        request = self.context.get('request')
        if request and request.user and request.user.is_authenticated:
            return UserQuest.objects.filter(user=request.user, quest=obj, completed=True).exists()
        return False

class UserQuestSerializer(serializers.ModelSerializer):
    quest = QuestSerializer(read_only=True)
    quest_id = serializers.IntegerField(write_only=True)

    class Meta:
        model = UserQuest
        fields = ('id', 'quest', 'quest_id', 'completed', 'assigned_date', 'completed_at')
        read_only_fields = ('id', 'assigned_date', 'completed_at')