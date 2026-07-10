import logging
from django.contrib.auth.models import User
from core.models import Quest
from .quest_orchestrator import QuestOrchestrator
from .quest_cache_service import QuestCacheService

logger = logging.getLogger(__name__)

class QuestGenerationService:
    @classmethod
    def get_or_generate_daily_quest(cls, user: User) -> Quest:
        # 1. Check Cache
        cached_quest = QuestCacheService.get_cached_quest(user)
        if cached_quest:
            logger.info(f"QuestCache HIT: returning cached quest for user {user.username}")
            return cached_quest

        # 2. Cache Miss: Orchestrate core redesigned daily quest
        logger.info(f"QuestCache MISS: triggering core quest redesign generation pipeline for {user.username}")
        quest = QuestOrchestrator.generate_daily_quest(user)

        # 3. Cache Quest today
        QuestCacheService.cache_quest(user, quest)

        return quest
