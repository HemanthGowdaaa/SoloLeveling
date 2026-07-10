from datetime import date
from django.contrib.auth.models import User
from core.models import DailyQuest, Quest

class QuestCacheService:
    @staticmethod
    def get_cached_quest(user: User) -> Quest:
        today_date = date.today()
        daily_quest = DailyQuest.objects.filter(user=user, generated_date=today_date).select_related('quest').first()
        if daily_quest:
            return daily_quest.quest
        return None

    @staticmethod
    def cache_quest(user: User, quest: Quest) -> DailyQuest:
        today_date = date.today()
        # Clean existing cache record for today if present
        DailyQuest.objects.filter(user=user, generated_date=today_date).delete()
        
        daily_quest = DailyQuest.objects.create(
            user=user,
            quest=quest,
            generated_date=today_date
        )
        return daily_quest
