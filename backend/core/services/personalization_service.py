from django.contrib.auth.models import User
from core.models import Profile, UserInterest, UserQuest

class QuestPersonalizationService:
    @staticmethod
    def get_personalization_context(user: User) -> dict:
        # Load profile
        try:
            profile = user.profile
        except AttributeError:
            profile, _ = Profile.objects.get_or_create(user=user)
        
        # Load user interests
        user_interests = UserInterest.objects.filter(user=user).select_related('interest')
        interests = [ui.interest.name for ui in user_interests]
        
        # Load skill levels (skills is a JSONField in Profile)
        skills = profile.skills or {}
        
        # Load streak data
        streak = profile.streak
        
        # Load last 50 completed quests
        completed_user_quests = UserQuest.objects.filter(
            user=user, 
            completed=True
        ).select_related('quest').order_by('-completed_at')[:50]
        
        history = [uq.quest.title for uq in completed_user_quests]
        
        # Static top rated quests fallback
        top_rated = ["Read a book for 30 minutes", "Do 50 pushups", "Code a feature"]
        
        return {
            "player_name": profile.playerName,
            "level": profile.level,
            "streak": streak,
            "interests": interests,
            "skills": skills,
            "history": history,
            "top_rated": top_rated
        }
