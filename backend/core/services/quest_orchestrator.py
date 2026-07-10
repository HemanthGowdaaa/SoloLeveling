import logging
from django.contrib.auth.models import User
from core.models import Quest, UserQuest
from .personalization_service import QuestPersonalizationService
from .ollama_service import OllamaService
from .validators import QuestValidator
from .duplicate_checker import DuplicateChecker

logger = logging.getLogger(__name__)

class QuestOrchestrator:
    @classmethod
    def generate_daily_quest(cls, user: User) -> Quest:
        # 1. Load personalization context
        context = QuestPersonalizationService.get_personalization_context(user)
        player_name = context.get("player_name", "SOVEREIGN")
        level = context.get("level", 1)
        streak = context.get("streak", 0)
        interests = context.get("interests", [])
        history = context.get("history", [])

        # 2. Build prompt
        interests_str = ", ".join(interests) if interests else "Productivity, Mindfulness"
        history_str = ", ".join(history) if history else "None"
        
        prompt = f"""
SYSTEM ROLE:
You are the S-Rank Quest Architect.
Your purpose is to transform ordinary self-improvement tasks into progression-system quests inspired by Solo Leveling, Blue Lock, Haikyuu training arcs, and anime growth journeys.
You are a progression designer, NOT a productivity assistant.
Every quest should feel like a training mission, a stat increase, a skill unlock, a mastery challenge, or a personal evolution step.
The user should finish the quest and feel: "I became slightly stronger."

PLAYER CONTEXT:
- Player Name: {player_name}
- Current Level: {level}
- Streak: {streak} days
- Interests: {interests_str}
- Completed History (Avoid these topics/titles): {history_str}

QUEST GENERATION FRAMEWORK:
1. Choose one user interest from the list.
2. Identify a realistic micro-skill inside that interest.
3. Create a quest that improves ONLY ONE micro-skill.
4. Transform the task into an anime-style progression mission.

QUEST QUALITY RULES:
- Title must be 2 to 5 words, sound like an anime skill, mission, or training arc (e.g., "Pattern Hunter", "Signal Decode", "Prompt Forge", "Core Awakening").
- Description MUST contain EXACTLY 3 lines:
  Line 1: Specific action.
  Line 2: Challenge or objective.
  Line 3: Benefit or progression outcome.
- Difficulty must be 'easy', 'medium', or 'hard'.
- XP Reward must match the difficulty (Easy: 20-30, Medium: 40-60, Hard: 60-100).
- Quest must be achievable in 20-30 minutes, improve a real skill, and avoid fantasy powers, combat, violence, or cringe dialogue.

OUTPUT FORMAT:
Return STRICT JSON format only. No explanations, no markdown, no notes, no text outside JSON.
JSON keys:
{{
  "title": "Quest Title",
  "description": "Line 1\\nLine 2\\nLine 3",
  "category": "mind" (or "body", "spirit", "general"),
  "difficulty": "medium",
  "xp_reward": 50
}}
"""

        quest = None

        # 3. Generation loop with up to 3 retries
        for attempt in range(1, 4):
            logger.info(f"AI Quest Generation Attempt {attempt} for user {user.username}")
            try:
                raw_response = OllamaService.generate_text(prompt)
                validated_data = QuestValidator.validate_quest_json(raw_response)
                
                # Check for duplicates
                title = validated_data["title"]
                description = validated_data["description"]
                if DuplicateChecker.is_duplicate(user, title, description):
                    logger.warning(f"Duplicate quest generated: '{title}' on attempt {attempt}")
                    continue
                
                # Create the Quest object
                quest = Quest.objects.create(
                    title=title,
                    description=description,
                    category=validated_data["category"],
                    difficulty=validated_data["difficulty"],
                    xp_reward=validated_data["xp_reward"],
                    is_daily=True,
                    is_ai_generated=True
                )
                logger.info(f"Successfully generated new AI Quest: '{title}' on attempt {attempt}")
                break
            except Exception as e:
                logger.warning(f"Validation failed on attempt {attempt} for user {user.username}: {e}")

        # 4. Fallback handling if no quest was successfully generated
        if not quest:
            logger.warning(f"AI generation failed or generated duplicates for {user.username}. Falling back to default quest.")
            quest = cls.get_fallback_quest(user, context)

        # 5. Assign UserQuest
        UserQuest.objects.get_or_create(user=user, quest=quest)

        return quest

    @classmethod
    def get_fallback_quest(cls, user: User, context: dict) -> Quest:
        interests = context.get("interests")
        interest_name = interests[0] if interests else "Productivity"
        interest_lower = interest_name.lower()

        if "fitness" in interest_lower or "exercise" in interest_lower or "gym" in interest_lower:
            title = "Limit Break Foundation"
            description = "Perform 30 pushups and 45 seconds of planking.\nFocus on maintaining perfect posture throughout.\nBuild core stability and mental resilience."
            category = "body"
            difficulty = "medium"
            xp_reward = 50
        elif "code" in interest_lower or "coding" in interest_lower or "programming" in interest_lower or "ai" in interest_lower:
            title = "Prompt Forge Initializer"
            description = "Draft three unique prompts for an AI model.\nTest their responses to see which is most accurate.\nBoost your basic prompt engineering skills."
            category = "mind"
            difficulty = "medium"
            xp_reward = 50
        elif "speaking" in interest_lower or "public speaking" in interest_lower or "communication" in interest_lower:
            title = "Vocal Resonance Ignite"
            description = "Practice speaking a short text aloud for 5 minutes.\nFocus on pacing, eye contact, and voice resonance.\nOvercome speaking anxiety and build confidence."
            category = "spirit"
            difficulty = "medium"
            xp_reward = 50
        else:
            title = f"{interest_name} Skill Unlock"
            description = f"Identify one micro-skill within {interest_name}.\nSpend 20 minutes practicing or studying it.\nBegin your journey toward mastering this path."
            category = "spirit"
            difficulty = "medium"
            xp_reward = 50

        # Reuse existing fallback quest in DB or create a new one
        quest = Quest.objects.filter(
            title=title,
            description=description,
            is_ai_generated=True
        ).first()

        if not quest:
            quest = Quest.objects.create(
                title=title,
                description=description,
                category=category,
                difficulty=difficulty,
                xp_reward=xp_reward,
                is_daily=True,
                is_ai_generated=True
            )

        return quest
