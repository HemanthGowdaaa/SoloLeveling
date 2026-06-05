import json
import logging

logger = logging.getLogger(__name__)

class QuestValidator:
    @staticmethod
    def validate_quest_json(raw_response: str) -> dict:
        if not raw_response:
            raise ValueError("Empty response from AI service")
        
        try:
            data = json.loads(raw_response)
        except json.JSONDecodeError as e:
            raise ValueError(f"Invalid JSON: {e}")
        
        if isinstance(data, list):
            if not data:
                raise ValueError("AI returned an empty list")
            data = data[0]
            
        if not isinstance(data, dict):
            raise ValueError("AI response is not a JSON object")

        title = data.get("title")
        description = data.get("description") or data.get("desc")
        category = data.get("category") or data.get("cat")
        difficulty = data.get("difficulty") or data.get("diff")
        xp_reward = data.get("xp_reward") or data.get("xp")

        if not title:
            raise ValueError("Missing 'title' field")
        if not description:
            raise ValueError("Missing 'description' field")
        if not category:
            raise ValueError("Missing 'category' field")
        if not difficulty:
            raise ValueError("Missing 'difficulty' field")
        if xp_reward is None:
            raise ValueError("Missing 'xp_reward' field")

        difficulty = str(difficulty).lower().strip()
        if difficulty not in ['easy', 'medium', 'hard']:
            difficulty = 'medium'

        try:
            xp_reward = int(xp_reward)
        except (ValueError, TypeError):
            raise ValueError("xp_reward must be an integer")

        if xp_reward <= 0:
            raise ValueError("xp_reward must be greater than 0")

        return {
            "title": str(title).strip(),
            "description": str(description).strip(),
            "category": str(category).strip(),
            "difficulty": difficulty,
            "xp_reward": xp_reward
        }
