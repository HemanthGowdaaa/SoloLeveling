import json
import logging
from datetime import date
from django.contrib.auth.models import User
from core.models import Quest, UserQuest
from .personalization_service import QuestPersonalizationService
from .ollama_service import OllamaService
from .validators import QuestValidator
from .duplicate_checker import DuplicateChecker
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

        # 2. Cache Miss: Personalized AI Pipeline
        context = QuestPersonalizationService.get_personalization_context(user)
        prompt = cls._build_prompt(context)
        
        quest_data = None
        max_retries = 3
        for attempt in range(1, max_retries + 1):
            logger.info(f"Ollama generation attempt {attempt}/3 for {user.username}")
            raw_response = OllamaService.generate_text(prompt)
            
            try:
                # Basic markdown tag stripping
                clean_response = raw_response.strip()
                if clean_response.startswith("```json"):
                    clean_response = clean_response[7:]
                if clean_response.endswith("```"):
                    clean_response = clean_response[:-3]
                clean_response = clean_response.strip()

                parsed_data = QuestValidator.validate_quest_json(clean_response)
                
                # Check for duplicates
                if DuplicateChecker.is_duplicate(user, parsed_data["title"], parsed_data["description"]):
                    logger.warning(f"Ollama generated duplicate quest on attempt {attempt}. Retrying.")
                    continue
                
                quest_data = parsed_data
                break
            except ValueError as e:
                logger.warning(f"Ollama output validation failed on attempt {attempt}: {e}")
                continue

        # Fallback if AI generation failed/exhausted retries
        if not quest_data:
            logger.warning("Ollama quest generation failed or returned duplicates. Using static fallback.")
            quest_data = cls._get_fallback_quest(context)

        # 3. Store Quest
        quest = Quest.objects.create(
            title=quest_data["title"],
            description=quest_data["description"],
            category=quest_data["category"],
            difficulty=quest_data["difficulty"],
            xp_reward=quest_data["xp_reward"],
            is_daily=True,
            is_ai_generated=True
        )

        # 4. Link quest assignment to User
        UserQuest.objects.get_or_create(
            user=user,
            quest=quest,
            defaults={'completed': False}
        )

        # 5. Cache Quest today
        QuestCacheService.cache_quest(user, quest)

        return quest

    @staticmethod
    def _build_prompt(context: dict) -> str:
        prompt = f"""You are the Solo Leveling System AI assigning life quests. Generate exactly one personalized, actionable daily quest for:
- Player Name: {context['player_name']}
- Player Level: {context['level']}
- Current Streak: {context['streak']} days
- Interests: {", ".join(context['interests']) if context['interests'] else "None (General)"}
- Skills Tree Level: {json.dumps(context['skills'])}

Avoid generating quests similar to the player's last completed quests:
{json.dumps(context['history'])}

Output ONLY valid JSON in this exact format (no markdown code blocks, no trailing or leading explanation):
{{
  "title": "Quest Title (max 8 words)",
  "description": "Exactly what to do in 1-2 sentences. Be specific and actionable. Max 60 words.",
  "category": "category_key",
  "difficulty": "easy|medium|hard",
  "xp_reward": 10
}}

Rules:
- Valid category_keys: "body", "mind", "spiritual", "career", "intellect", "creative", "social", "wealth"
- The quest must be ACTIONABLE and completable within 1 day.
- Difficulty scale:
  - easy: 15-30 mins effort
  - medium: 30-90 mins effort
  - hard: 2+ hours effort
- Assign xp_reward between 10 and 100 based on difficulty.
- Do NOT output anything else. Just the JSON object.
"""
        return prompt

    @staticmethod
    def _get_fallback_quest(context: dict) -> dict:
        interest = context['interests'][0] if context['interests'] else "Fitness"
        return {
            "title": f"Complete a {interest} Milestone",
            "description": f"Spend 30 minutes focusing on your interest in {interest}.",
            "category": "intellect",
            "difficulty": "medium",
            "xp_reward": 20
        }
