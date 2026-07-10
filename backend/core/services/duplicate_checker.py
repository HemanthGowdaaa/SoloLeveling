from difflib import SequenceMatcher
from django.contrib.auth.models import User
from core.models import UserQuest

class DuplicateChecker:
    SIMILARITY_THRESHOLD = 0.8

    @staticmethod
    def is_similar(str1: str, str2: str) -> bool:
        if not str1 or not str2:
            return False
        return SequenceMatcher(None, str1.lower().strip(), str2.lower().strip()).ratio() >= DuplicateChecker.SIMILARITY_THRESHOLD

    @classmethod
    def is_duplicate(cls, user: User, title: str, description: str) -> bool:
        # Fetch active quests
        active_quests = UserQuest.objects.filter(
            user=user, 
            completed=False
        ).select_related('quest')
        
        # Fetch last 50 completed quests
        completed_quests = UserQuest.objects.filter(
            user=user, 
            completed=True
        ).select_related('quest').order_by('-completed_at')[:50]
        
        all_user_quests = list(active_quests) + list(completed_quests)
        
        for uq in all_user_quests:
            q = uq.quest
            if q.title.lower().strip() == title.lower().strip() or cls.is_similar(q.title, title):
                return True
            if cls.is_similar(q.description, description):
                return True
                
        return False
