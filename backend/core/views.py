from rest_framework import generics, status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from django.contrib.auth.models import User
from django.db import transaction
from .models import Profile, Quest, UserQuest, Interest, UserInterest
from .serializers import ProfileSerializer, QuestSerializer, UserQuestSerializer, InterestSerializer, UserInterestSerializer
from core.services.quest_generation_service import QuestGenerationService

class ProfileView(generics.RetrieveUpdateAPIView):
    serializer_class = ProfileSerializer
    permission_classes = [IsAuthenticated]

    def get_object(self):
        profile, created = Profile.objects.get_or_create(user=self.request.user)
        return profile

class DailyQuestsView(generics.ListAPIView):
    serializer_class = QuestSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        quest = QuestGenerationService.get_or_generate_daily_quest(self.request.user)
        return Quest.objects.filter(id=quest.id)

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def today_quest(request):
    """
    GET /api/quests/today/
    Triggers the personalization and AI quest generation pipeline.
    """
    quest = QuestGenerationService.get_or_generate_daily_quest(request.user)
    serializer = QuestSerializer(quest, context={'request': request})
    return Response(serializer.data, status=status.HTTP_200_OK)

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def list_interests(request):
    """
    GET /api/interests/
    Returns a list of all interests.
    """
    interests = Interest.objects.all()
    serializer = InterestSerializer(interests, many=True)
    return Response(serializer.data, status=status.HTTP_200_OK)

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def search_interests(request):
    """
    GET /api/interests/search/?q=
    Searches interests matching the query with autocomplete support.
    """
    query = request.query_params.get('q', '').strip()
    if not query:
        interests = Interest.objects.all()[:10]
    else:
        interests = Interest.objects.filter(name__icontains=query)[:20]
    serializer = InterestSerializer(interests, many=True)
    return Response(serializer.data, status=status.HTTP_200_OK)

@api_view(['POST'])
@permission_classes([IsAuthenticated])
@transaction.atomic
def add_interest(request):
    """
    POST /api/interests/add/
    Associates an interest with the authenticated user.
    Creates the interest if it doesn't exist yet.
    """
    interest_id = request.data.get('interest_id')
    interest_name = request.data.get('name')

    if not interest_id and not interest_name:
        return Response({'error': 'interest_id or name is required'}, status=status.HTTP_400_BAD_REQUEST)

    if interest_id:
        try:
            interest = Interest.objects.get(id=interest_id)
        except Interest.DoesNotExist:
            return Response({'error': 'Interest not found'}, status=status.HTTP_404_NOT_FOUND)
    else:
        name = str(interest_name).strip()
        slug = name.lower().replace(' ', '-')
        # Limit slug & name characters or clean them
        interest, created = Interest.objects.get_or_create(
            name=name,
            defaults={'slug': slug, 'category': 'General'}
        )

    user_interest, created = UserInterest.objects.get_or_create(
        user=request.user,
        interest=interest,
        defaults={'affinity_score': 10}
    )

    if not created:
        # Boost affinity score if already associated
        user_interest.affinity_score += 10
        user_interest.save()

    # Increment interest popularity
    interest.popularity_score += 1
    interest.save()

    return Response(UserInterestSerializer(user_interest).data, status=status.HTTP_201_CREATED)

@api_view(['POST', 'DELETE'])
@permission_classes([IsAuthenticated])
@transaction.atomic
def remove_interest(request):
    """
    DELETE/POST /api/interests/remove/
    Removes the interest association from the authenticated user.
    """
    interest_id = request.data.get('interest_id') or request.query_params.get('interest_id')
    interest_name = request.data.get('name') or request.query_params.get('name')

    if not interest_id and not interest_name:
        return Response({'error': 'interest_id or name is required'}, status=status.HTTP_400_BAD_REQUEST)

    user_interests = UserInterest.objects.filter(user=request.user)
    if interest_id:
        user_interests = user_interests.filter(interest_id=interest_id)
    else:
        user_interests = user_interests.filter(interest__name__iexact=interest_name)

    deleted_count, _ = user_interests.delete()
    if deleted_count > 0:
        return Response({'message': 'Interest removed successfully'}, status=status.HTTP_200_OK)
    return Response({'error': 'Interest association not found'}, status=status.HTTP_404_NOT_FOUND)

@api_view(['POST'])
@permission_classes([IsAuthenticated])
@transaction.atomic
def complete_quest(request):
    quest_id = request.data.get('quest_id')

    if not quest_id:
        return Response({'error': 'quest_id is required'}, status=status.HTTP_400_BAD_REQUEST)

    try:
        quest = Quest.objects.get(id=quest_id)
    except Quest.DoesNotExist:
        return Response({'error': 'Quest not found'}, status=status.HTTP_404_NOT_FOUND)

    try:
        user_quest, created = UserQuest.objects.get_or_create(
            user=request.user,
            quest=quest,
            defaults={'completed': False}
        )

        if not user_quest.completed:
            from django.utils import timezone
            user_quest.completed = True
            user_quest.completed_at = timezone.now()
            user_quest.save()

            # 1. Update Progression State (Stats & Level up)
            from core.models import UserProgressionState
            prog_state, _ = UserProgressionState.objects.get_or_create(user=request.user)
            
            category_lower = quest.category.lower()
            if category_lower in ['body', 'physical', 'spiritual']:
                prog_state.strength_xp += quest.xp_reward
            elif category_lower in ['mind', 'intellect', 'academic']:
                prog_state.intelligence_xp += quest.xp_reward
            elif category_lower in ['creative', 'social', 'artistic']:
                prog_state.agility_xp += quest.xp_reward
            else:
                prog_state.willpower_xp += quest.xp_reward

            prog_state.xp += quest.xp_reward

            # Level-up check: XP_required(L) = 100 * L^1.5
            leveled_up = False
            while True:
                next_level_xp = int(100 * (prog_state.level ** 1.5))
                if prog_state.xp >= next_level_xp:
                    prog_state.level += 1
                    leveled_up = True
                else:
                    break
            prog_state.save()

            # Sync Profile fields for backwards compatibility
            profile = Profile.objects.get(user=request.user)
            profile.level = prog_state.level
            profile.xp = int(prog_state.xp)
            profile.totalXp = int(prog_state.xp)
            profile.save()

            # 2. Advance Skill Tree node
            if quest.target_skill:
                from core.services.skill_tree import SkillTreeService
                SkillTreeService.mark_node_mastered(request.user, quest.target_skill)

            # 3. Boost Interest affinity
            if quest.target_interest:
                from core.services.interest_graph import InterestGraphService
                InterestGraphService.boost_affinity(request.user, quest.target_interest)

            return Response({
                'message': 'Quest completed!',
                'xp_earned': quest.xp_reward,
                'leveled_up': leveled_up,
                'new_level': prog_state.level
            }, status=status.HTTP_200_OK)
        else:
            return Response({'message': 'Quest already completed'}, status=status.HTTP_400_BAD_REQUEST)

    except Profile.DoesNotExist:
        return Response({'error': 'User profile not found'}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
    except Exception as e:
        return Response({'error': str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
