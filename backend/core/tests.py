import json
from django.test import TestCase
from django.contrib.auth.models import User
from rest_framework.test import APIClient
from rest_framework import status
from unittest.mock import patch, MagicMock
from datetime import date

from .models import Profile, Quest, UserQuest, Interest, UserInterest, DailyQuest
from rest_framework_simplejwt.tokens import RefreshToken

from core.services.personalization_service import QuestPersonalizationService
from core.services.ollama_service import OllamaService
from core.services.validators import QuestValidator
from core.services.duplicate_checker import DuplicateChecker
from core.services.quest_cache_service import QuestCacheService
from core.services.quest_generation_service import QuestGenerationService


# ═══════════════════════════════════════════════════════════════════
#  AUTHENTICATION TESTS
# ═══════════════════════════════════════════════════════════════════

class AuthenticationTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.user_data = {
            'username': 'testuser',
            'email': 'test@example.com',
            'password': 'testpass123',
            'password_confirm': 'testpass123',
        }

    def test_user_registration(self):
        response = self.client.post('/api/register/', self.user_data)
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertTrue(User.objects.filter(username='testuser').exists())
        self.assertTrue(response.data['success'])
        self.assertIn('tokens', response.data['data'])

    def test_registration_creates_profile(self):
        response = self.client.post('/api/register/', self.user_data)
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        user = User.objects.get(username='testuser')
        self.assertTrue(Profile.objects.filter(user=user).exists())

    def test_registration_duplicate_username(self):
        User.objects.create_user(username='testuser', password='pass123')
        response = self.client.post('/api/register/', self.user_data)
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertFalse(response.data['success'])

    def test_registration_password_mismatch(self):
        data = self.user_data.copy()
        data['password_confirm'] = 'differentpass'
        response = self.client.post('/api/register/', data)
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_user_login_with_username(self):
        User.objects.create_user(username='player', email='player@test.com', password='player123')
        response = self.client.post('/api/login/', {'username': 'player', 'password': 'player123'})
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertIn('access', response.data['data'])
        self.assertIn('refresh', response.data['data'])

    def test_user_login_with_email(self):
        User.objects.create_user(username='player', email='player@test.com', password='player123')
        response = self.client.post('/api/login/', {'username': 'player@test.com', 'password': 'player123'})
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertIn('access', response.data['data'])

    def test_login_invalid_credentials(self):
        User.objects.create_user(username='player', password='player123')
        response = self.client.post('/api/login/', {'username': 'player', 'password': 'wrongpass'})
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_protected_endpoint_without_auth(self):
        response = self.client.get('/api/profile/')
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_protected_endpoint_with_auth(self):
        user = User.objects.create_user(username='player', password='pass123')
        Profile.objects.create(user=user)
        refresh = RefreshToken.for_user(user)
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {str(refresh.access_token)}')
        response = self.client.get('/api/profile/')
        self.assertEqual(response.status_code, status.HTTP_200_OK)


# ═══════════════════════════════════════════════════════════════════
#  GOOGLE AUTH TESTS
# ═══════════════════════════════════════════════════════════════════

class GoogleAuthTests(TestCase):
    def setUp(self):
        self.client = APIClient()

    def test_google_login_missing_token(self):
        response = self.client.post('/api/auth/google/', {})
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)

    @patch('core.auth_serializers.id_token.verify_oauth2_token')
    @patch('core.auth_serializers.os.getenv')
    def test_google_login_new_user(self, mock_getenv, mock_verify):
        mock_getenv.return_value = 'test-google-client-id'
        mock_verify.return_value = {
            'iss': 'accounts.google.com',
            'email': 'newuser@gmail.com',
            'name': 'Test User',
            'sub': '1234567890',
        }
        response = self.client.post('/api/auth/google/', {'token': 'fake-google-token'})
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertTrue(response.data['success'])
        self.assertTrue(User.objects.filter(email='newuser@gmail.com').exists())
        self.assertIn('access', response.data['data'])

    @patch('core.auth_serializers.id_token.verify_oauth2_token')
    @patch('core.auth_serializers.os.getenv')
    def test_google_login_existing_user(self, mock_getenv, mock_verify):
        mock_getenv.return_value = 'test-google-client-id'
        User.objects.create_user(username='existinguser', email='existing@gmail.com', password='pass123')
        mock_verify.return_value = {
            'iss': 'accounts.google.com',
            'email': 'existing@gmail.com',
            'name': 'Existing User',
            'sub': '1234567890',
        }
        response = self.client.post('/api/auth/google/', {'token': 'fake-google-token'})
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(User.objects.filter(email='existing@gmail.com').count(), 1)


# ═══════════════════════════════════════════════════════════════════
#  PROFILE TESTS
# ═══════════════════════════════════════════════════════════════════

class ProfileTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.user = User.objects.create_user(username='testuser', email='test@example.com', password='testpass123')
        self.profile = Profile.objects.create(user=self.user, playerName='TestPlayer')
        refresh = RefreshToken.for_user(self.user)
        self.token = str(refresh.access_token)
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {self.token}')

    def test_get_profile_authenticated(self):
        response = self.client.get('/api/profile/')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertNotIn('aiApiKey', response.data)

    def test_profile_contains_expected_fields(self):
        response = self.client.get('/api/profile/')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertIn('playerName', response.data)
        self.assertIn('level', response.data)
        self.assertIn('xp', response.data)
        self.assertIn('streak', response.data)
        self.assertIn('interests', response.data)

    def test_get_profile_unauthenticated(self):
        self.client.credentials()
        response = self.client.get('/api/profile/')
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_update_profile(self):
        response = self.client.put('/api/profile/', {'playerName': 'NEWNAME', 'display_name': 'New Disp'})
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.profile.refresh_from_db()
        self.assertEqual(self.profile.playerName, 'NEWNAME')

    def test_profile_no_internal_fields_exposed(self):
        response = self.client.get('/api/profile/')
        self.assertNotIn('aiApiKey', response.data)
        self.assertNotIn('model', response.data)


# ═══════════════════════════════════════════════════════════════════
#  INTEREST API TESTS
# ═══════════════════════════════════════════════════════════════════

class InterestTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.user = User.objects.create_user(username='testuser', email='test@example.com', password='testpass123')
        self.profile = Profile.objects.create(user=self.user)
        self.interest_anime = Interest.objects.create(name='Anime', slug='anime', category='Media', icon='🎌', popularity_score=5)
        self.interest_fit = Interest.objects.create(name='Fitness', slug='fitness', category='Body', icon='💪', popularity_score=1)
        self.interest_prog = Interest.objects.create(name='Programming', slug='programming', category='Tech', icon='💻', popularity_score=10)
        refresh = RefreshToken.for_user(self.user)
        self.token = str(refresh.access_token)
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {self.token}')

    def test_list_interests(self):
        response = self.client.get('/api/interests/')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(len(response.data), 3)

    def test_search_interests_match(self):
        response = self.client.get('/api/interests/search/', {'q': 'ani'})
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(len(response.data), 1)
        self.assertEqual(response.data[0]['name'], 'Anime')

    def test_search_interests_case_insensitive(self):
        response = self.client.get('/api/interests/search/', {'q': 'FITNESS'})
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(len(response.data), 1)

    def test_search_interests_no_match(self):
        response = self.client.get('/api/interests/search/', {'q': 'zzznomatch'})
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(len(response.data), 0)

    def test_search_interests_empty_query(self):
        response = self.client.get('/api/interests/search/', {'q': ''})
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertGreater(len(response.data), 0)

    def test_add_interest_by_name(self):
        response = self.client.post('/api/interests/add/', {'name': 'Coding'})
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertTrue(UserInterest.objects.filter(user=self.user, interest__name='Coding').exists())

    def test_add_interest_by_id(self):
        response = self.client.post('/api/interests/add/', {'interest_id': self.interest_fit.id})
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertTrue(UserInterest.objects.filter(user=self.user, interest=self.interest_fit).exists())

    def test_add_interest_duplicate_boosts_affinity(self):
        self.client.post('/api/interests/add/', {'interest_id': self.interest_anime.id})
        response = self.client.post('/api/interests/add/', {'interest_id': self.interest_anime.id})
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        ui = UserInterest.objects.get(user=self.user, interest=self.interest_anime)
        self.assertEqual(ui.affinity_score, 20)

    def test_add_interest_missing_params(self):
        response = self.client.post('/api/interests/add/', {})
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_remove_interest(self):
        UserInterest.objects.create(user=self.user, interest=self.interest_anime)
        response = self.client.post('/api/interests/remove/', {'interest_id': self.interest_anime.id})
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertFalse(UserInterest.objects.filter(user=self.user, interest=self.interest_anime).exists())

    def test_remove_interest_not_found(self):
        response = self.client.post('/api/interests/remove/', {'interest_id': 9999})
        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)

    def test_interests_require_auth(self):
        self.client.credentials()
        response = self.client.get('/api/interests/')
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)


# ═══════════════════════════════════════════════════════════════════
#  SERVICE LAYER TESTS
# ═══════════════════════════════════════════════════════════════════

class PersonalizationServiceTests(TestCase):
    def setUp(self):
        self.user = User.objects.create_user(username='testuser', email='test@example.com', password='testpass123')
        self.profile = Profile.objects.create(user=self.user, playerName='HUNT', level=5, streak=2)
        self.interest = Interest.objects.create(name='VFX', slug='vfx', category='Creative')
        UserInterest.objects.create(user=self.user, interest=self.interest)

    def test_personalization_context_structure(self):
        context = QuestPersonalizationService.get_personalization_context(self.user)
        self.assertEqual(context['player_name'], 'HUNT')
        self.assertEqual(context['level'], 5)
        self.assertEqual(context['streak'], 2)
        self.assertIn('VFX', context['interests'])
        self.assertIsInstance(context['skills'], dict)
        self.assertIsInstance(context['history'], list)
        self.assertIsInstance(context['top_rated'], list)

    def test_personalization_with_no_interests(self):
        UserInterest.objects.all().delete()
        context = QuestPersonalizationService.get_personalization_context(self.user)
        self.assertEqual(context['interests'], [])

    def test_personalization_with_no_profile(self):
        new_user = User.objects.create_user(username='newuser', password='pass123')
        context = QuestPersonalizationService.get_personalization_context(new_user)
        self.assertIsNotNone(context['player_name'])


class ValidatorTests(TestCase):
    def test_valid_json(self):
        raw = '{"title": "Quest One", "desc": "Do it", "category": "body", "difficulty": "easy", "xp_reward": 20}'
        cleaned = QuestValidator.validate_quest_json(raw)
        self.assertEqual(cleaned['title'], 'Quest One')
        self.assertEqual(cleaned['difficulty'], 'easy')
        self.assertEqual(cleaned['xp_reward'], 20)

    def test_valid_json_with_description_alias(self):
        raw = '{"title": "Quest", "description": "Do stuff", "category": "mind", "difficulty": "hard", "xp_reward": 50}'
        cleaned = QuestValidator.validate_quest_json(raw)
        self.assertEqual(cleaned['description'], 'Do stuff')

    def test_invalid_json(self):
        with self.assertRaises(ValueError):
            QuestValidator.validate_quest_json('invalid json string')

    def test_empty_response(self):
        with self.assertRaises(ValueError):
            QuestValidator.validate_quest_json('')

    def test_missing_title(self):
        with self.assertRaises(ValueError):
            QuestValidator.validate_quest_json('{"description": "Do it", "category": "body", "difficulty": "easy", "xp_reward": 20}')

    def test_invalid_xp_reward(self):
        with self.assertRaises(ValueError):
            QuestValidator.validate_quest_json('{"title": "T", "description": "D", "category": "C", "difficulty": "easy", "xp_reward": -5}')

    def test_xp_reward_zero(self):
        with self.assertRaises(ValueError):
            QuestValidator.validate_quest_json('{"title": "T", "description": "D", "category": "C", "difficulty": "easy", "xp_reward": 0}')

    def test_difficulty_normalization(self):
        raw = '{"title": "T", "description": "D", "category": "C", "difficulty": "HARD", "xp_reward": 20}'
        cleaned = QuestValidator.validate_quest_json(raw)
        self.assertEqual(cleaned['difficulty'], 'hard')

    def test_invalid_difficulty_falls_to_medium(self):
        raw = '{"title": "T", "description": "D", "category": "C", "difficulty": "impossible", "xp_reward": 20}'
        cleaned = QuestValidator.validate_quest_json(raw)
        self.assertEqual(cleaned['difficulty'], 'medium')

    def test_json_array_takes_first(self):
        raw = '[{"title": "First", "description": "D", "category": "C", "difficulty": "easy", "xp_reward": 10}]'
        cleaned = QuestValidator.validate_quest_json(raw)
        self.assertEqual(cleaned['title'], 'First')


class DuplicateCheckerTests(TestCase):
    def setUp(self):
        self.user = User.objects.create_user(username='testuser', password='testpass123')

    def test_exact_title_match(self):
        quest = Quest.objects.create(title="Read daily", description="Read a book chapter", category="mind")
        UserQuest.objects.create(user=self.user, quest=quest, completed=False)
        self.assertTrue(DuplicateChecker.is_duplicate(self.user, "Read daily", "Something else"))

    def test_similar_description_match(self):
        quest = Quest.objects.create(title="Read daily", description="Read a book chapter", category="mind")
        UserQuest.objects.create(user=self.user, quest=quest, completed=False)
        self.assertTrue(DuplicateChecker.is_duplicate(self.user, "Unique title", "Read a book chapter"))

    def test_unique_quest(self):
        quest = Quest.objects.create(title="Read daily", description="Read a book chapter", category="mind")
        UserQuest.objects.create(user=self.user, quest=quest, completed=False)
        self.assertFalse(DuplicateChecker.is_duplicate(self.user, "Unique title", "Do something completely different"))

    def test_no_existing_quests(self):
        self.assertFalse(DuplicateChecker.is_duplicate(self.user, "Any title", "Any description"))

    def test_similarity_threshold(self):
        self.assertTrue(DuplicateChecker.is_similar("Read a book chapter", "Read a book chapter today"))
        self.assertFalse(DuplicateChecker.is_similar("Read a book", "Do 50 pushups at the gym"))


# ═══════════════════════════════════════════════════════════════════
#  QUEST CACHE TESTS
# ═══════════════════════════════════════════════════════════════════

class QuestCacheTests(TestCase):
    def setUp(self):
        self.user = User.objects.create_user(username='testuser', password='testpass123')
        Profile.objects.create(user=self.user)

    def test_cache_miss(self):
        self.assertIsNone(QuestCacheService.get_cached_quest(self.user))

    def test_cache_hit(self):
        quest = Quest.objects.create(title="Cache Test", description="Desc", category="mind")
        QuestCacheService.cache_quest(self.user, quest)
        cached = QuestCacheService.get_cached_quest(self.user)
        self.assertEqual(cached, quest)

    def test_cache_overwrites_same_day(self):
        quest1 = Quest.objects.create(title="Quest 1", description="Desc 1", category="mind")
        quest2 = Quest.objects.create(title="Quest 2", description="Desc 2", category="body")
        QuestCacheService.cache_quest(self.user, quest1)
        QuestCacheService.cache_quest(self.user, quest2)
        cached = QuestCacheService.get_cached_quest(self.user)
        self.assertEqual(cached, quest2)

    def test_cache_one_per_user_per_day(self):
        quest = Quest.objects.create(title="Cache Test", description="Desc", category="mind")
        QuestCacheService.cache_quest(self.user, quest)
        count = DailyQuest.objects.filter(user=self.user, generated_date=date.today()).count()
        self.assertEqual(count, 1)


# ═══════════════════════════════════════════════════════════════════
#  QUEST GENERATION PIPELINE TESTS
# ═══════════════════════════════════════════════════════════════════

class QuestGenerationTests(TestCase):
    def setUp(self):
        self.user = User.objects.create_user(username='testuser', email='test@example.com', password='testpass123')
        self.profile = Profile.objects.create(user=self.user, playerName='HUNT', level=5, streak=2)
        self.interest = Interest.objects.create(name='VFX', slug='vfx', category='Creative')
        UserInterest.objects.create(user=self.user, interest=self.interest)

    @patch('core.services.ollama_service.OllamaService.generate_text')
    def test_quest_generation_success(self, mock_generate):
        mock_response = '{"title": "AI Quest", "task_instruction": "AI task instruction", "deliverable": "AI deliverable", "fail_condition": "AI fail"}'
        mock_generate.return_value = mock_response
        quest = QuestGenerationService.get_or_generate_daily_quest(self.user)
        self.assertEqual(quest.title, "AI Quest")
        self.assertGreater(quest.xp_reward, 0)
        self.assertTrue(quest.is_ai_generated)

    @patch('core.services.ollama_service.OllamaService.generate_text')
    def test_quest_generation_caches_result(self, mock_generate):
        mock_response = '{"title": "Cached Quest", "task_instruction": "Cached instruction", "deliverable": "Cached deliverable", "fail_condition": "Cached fail"}'
        mock_generate.return_value = mock_response
        quest = QuestGenerationService.get_or_generate_daily_quest(self.user)
        cached = QuestCacheService.get_cached_quest(self.user)
        self.assertEqual(cached, quest)

    @patch('core.services.ollama_service.OllamaService.generate_text')
    def test_quest_generation_returns_cached_on_second_call(self, mock_generate):
        mock_response = '{"title": "Once Quest", "task_instruction": "Once instruction", "deliverable": "Once deliverable", "fail_condition": "Once fail"}'
        mock_generate.return_value = mock_response
        quest1 = QuestGenerationService.get_or_generate_daily_quest(self.user)
        quest2 = QuestGenerationService.get_or_generate_daily_quest(self.user)
        self.assertEqual(quest1.id, quest2.id)
        mock_generate.assert_called_once()

    @patch('core.services.ollama_service.OllamaService.generate_text')
    def test_quest_generation_fallback_on_ollama_failure(self, mock_generate):
        mock_generate.return_value = ""
        quest = QuestGenerationService.get_or_generate_daily_quest(self.user)
        self.assertIsNotNone(quest)
        self.assertTrue(quest.is_ai_generated)

    @patch('core.services.ollama_service.OllamaService.generate_text')
    def test_quest_generation_retries_on_invalid_json(self, mock_generate):
        mock_generate.side_effect = [
            'not valid json',
            'also not valid',
            '{"title": "Third Try", "task_instruction": "Third instruction", "deliverable": "Third deliverable", "fail_condition": "Third fail"}',
        ]
        quest = QuestGenerationService.get_or_generate_daily_quest(self.user)
        self.assertEqual(quest.title, "Third Try")
        self.assertEqual(mock_generate.call_count, 3)

    @patch('core.services.ollama_service.OllamaService.generate_text')
    def test_quest_generation_creates_user_quest(self, mock_generate):
        mock_response = '{"title": "UserQuest Test", "task_instruction": "UserQuest instruction", "deliverable": "UserQuest deliverable", "fail_condition": "UserQuest fail"}'
        mock_generate.return_value = mock_response
        quest = QuestGenerationService.get_or_generate_daily_quest(self.user)
        self.assertTrue(UserQuest.objects.filter(user=self.user, quest=quest).exists())


# ═══════════════════════════════════════════════════════════════════
#  QUEST API ENDPOINT TESTS
# ═══════════════════════════════════════════════════════════════════

class QuestAPITests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.user = User.objects.create_user(username='testuser', email='test@example.com', password='testpass123')
        self.profile = Profile.objects.create(user=self.user, playerName='TestPlayer')
        refresh = RefreshToken.for_user(self.user)
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {str(refresh.access_token)}')

    @patch('core.services.ollama_service.OllamaService.generate_text')
    def test_today_quest_endpoint(self, mock_generate):
        mock_response = '{"title": "Today Quest", "task_instruction": "Today instruction", "deliverable": "Today deliverable", "fail_condition": "Today fail"}'
        mock_generate.return_value = mock_response
        response = self.client.get('/api/quests/today/')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertIn('title', response.data)

    def test_complete_quest(self):
        quest = Quest.objects.create(title="Complete Me", description="Desc", category="mind", xp_reward=20)
        UserQuest.objects.create(user=self.user, quest=quest, completed=False)
        response = self.client.post('/api/quests/complete/', {'quest_id': quest.id})
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.profile.refresh_from_db()

    def test_complete_quest_already_completed(self):
        quest = Quest.objects.create(title="Done Quest", description="Desc", category="mind", xp_reward=20)
        UserQuest.objects.create(user=self.user, quest=quest, completed=True)
        response = self.client.post('/api/quests/complete/', {'quest_id': quest.id})
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_complete_quest_not_found(self):
        response = self.client.post('/api/quests/complete/', {'quest_id': 99999})
        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)

    def test_today_quest_requires_auth(self):
        self.client.credentials()
        response = self.client.get('/api/quests/today/')
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)


# ═══════════════════════════════════════════════════════════════════
#  OLLAMA SERVICE TESTS
# ═══════════════════════════════════════════════════════════════════

class OllamaServiceTests(TestCase):
    @patch('core.services.ollama_service.requests.get')
    def test_get_available_model_preferred(self, mock_get):
        mock_response = MagicMock()
        mock_response.status_code = 200
        mock_response.json.return_value = {
            'models': [
                {'name': 'llama31-local:latest'},
                {'name': 'phi3:latest'},
            ]
        }
        mock_get.return_value = mock_response
        model = OllamaService.get_available_model()
        self.assertEqual(model, 'llama31-local:latest')

    @patch('core.services.ollama_service.requests.get')
    def test_get_available_model_fallback(self, mock_get):
        mock_response = MagicMock()
        mock_response.status_code = 200
        mock_response.json.return_value = {
            'models': [
                {'name': 'mistral:latest'},
            ]
        }
        mock_get.return_value = mock_response
        model = OllamaService.get_available_model()
        self.assertEqual(model, 'mistral:latest')

    @patch('core.services.ollama_service.requests.get')
    def test_get_available_model_connection_error(self, mock_get):
        mock_get.side_effect = Exception("Connection refused")
        model = OllamaService.get_available_model()
        self.assertEqual(model, 'qwen3:8b')

    @patch('core.services.ollama_service.requests.get')
    def test_is_available_true(self, mock_get):
        mock_response = MagicMock()
        mock_response.status_code = 200
        mock_get.return_value = mock_response
        self.assertTrue(OllamaService.is_available())

    @patch('core.services.ollama_service.requests.get')
    def test_is_available_false(self, mock_get):
        mock_get.side_effect = Exception("Connection refused")
        self.assertFalse(OllamaService.is_available())
