# from rest_framework import generics, status
# from rest_framework.decorators import api_view
# from rest_framework.response import Response
# from django.contrib.auth.models import User
# from django.utils import timezone
# import random

# from .models import Profile, Quest, UserQuest, Interest
# from .serializers import ProfileSerializer, QuestSerializer, UserQuestSerializer


# # -------------------------
# # PROFILE VIEW (UPDATED)
# # -------------------------
# class ProfileView(generics.RetrieveAPIView):
#     serializer_class = ProfileSerializer

#     def get_object(self):
#         user = User.objects.get(id=1)  # TEMP (replace with auth later)
#         profile, _ = Profile.objects.get_or_create(user=user)
#         return profile


# # -------------------------
# # DAILY QUESTS VIEW (UPDATED)
# # -------------------------
# class DailyQuestsView(generics.ListAPIView):
#     serializer_class = QuestSerializer

#     def list(self, request, *args, **kwargs):
#         user = User.objects.get(id=1)
#         today = timezone.localdate()

#         # Filter by new 'type' field (backward compatible with is_daily)
#         all_daily = list(Quest.objects.filter(
#             type='daily',  # NEW: Use type field
#             is_active=True  # NEW: Only active quests
#         ).order_by('id'))

#         if not all_daily:
#             return Response([])

#         # deterministic selection (same quests per day)
#         random.seed(today.timetuple().tm_yday)
#         selected = random.sample(all_daily, min(2, len(all_daily)))

#         response_data = []

#         for quest in selected:
#             user_quest, _ = UserQuest.objects.get_or_create(
#                 user=user,
#                 quest=quest,
#                 assigned_date=today,
#                 defaults={
#                     'status': 'assigned',  # NEW: Use status field
#                     'completed': False  # OLD: Still set for backward compat
#                 }
#             )

#             data = QuestSerializer(quest).data
#             # Include both old and new fields for backward compatibility
#             data['completed'] = user_quest.completed
#             data['status'] = user_quest.status
#             response_data.append(data)

#         return Response(response_data)


# # -------------------------
# # COMPLETE QUEST (UPDATED)
# # -------------------------
# @api_view(['POST'])
# def complete_quest(request):
#     """
#     Complete a quest and update profile XP.
#     Now uses the new 'status' field and supports streak tracking.
#     """
#     quest_id = request.data.get('quest_id')
#     user = User.objects.get(id=1)
#     today = timezone.localdate()

#     try:
#         quest = Quest.objects.get(id=quest_id)

#         user_quest = UserQuest.objects.get(
#             user=user,
#             quest=quest,
#             assigned_date=today
#         )

#         # NEW: Check status field (with backward compat for completed)
#         if user_quest.completed or user_quest.status == 'completed':
#             return Response(
#                 {'message': 'Quest already completed'},
#                 status=status.HTTP_400_BAD_REQUEST
#             )

#         # Mark as completed using NEW status field
#         user_quest.status = 'completed'  # NEW
#         user_quest.completed = True  # OLD (for backward compat)
#         user_quest.completed_at = timezone.now()
#         user_quest.save()

#         # Update profile XP using NEW total_xp field
#         profile = Profile.objects.get(user=user)
#         profile.total_xp += quest.xp_reward  # NEW: Use total_xp
#         profile.totalXp = profile.total_xp  # OLD: Keep in sync
#         profile.level = profile.total_xp // 100 + 1
#         profile.xp = profile.total_xp % 100
        
#         # Increment streak and update last_active_date
#         if profile.last_active_date != today:
#             profile.streak += 1
#             profile.last_active_date = today
        
#         profile.save()

#         return Response({
#             'message': 'Quest completed!',
#             'profile': ProfileSerializer(profile).data
#         })

#     except UserQuest.DoesNotExist:
#         return Response({'error': 'Quest not assigned for today'}, status=404)


# # -------------------------
# # NEW: GET USER INTERESTS
# # -------------------------
# @api_view(['GET'])
# def get_user_interests(request):
#     """Get all interests for the current user."""
#     user = User.objects.get(id=1)
#     interests = user.user_interests.all()
    
#     return Response({
#         'user_id': user.id,
#         'interests': [
#             {'id': ui.interest.id, 'name': ui.interest.name, 'added_at': ui.added_at}
#             for ui in interests
#         ]
#     })


# # -------------------------
# # NEW: ADD USER INTEREST
# # -------------------------
# @api_view(['POST'])
# def add_user_interest(request):
#     """Add an interest to the user's profile."""
#     user = User.objects.get(id=1)
#     interest_id = request.data.get('interest_id')
    
#     try:
#         interest = Interest.objects.get(id=interest_id)
#         from .models import UserInterest
#         user_interest, created = UserInterest.objects.get_or_create(
#             user=user,
#             interest=interest
#         )
        
#         if created:
#             return Response(
#                 {'message': f'Added interest: {interest.name}'},
#                 status=status.HTTP_201_CREATED
#             )
#         else:
#             return Response(
#                 {'message': f'User already has interest: {interest.name}'},
#                 status=status.HTTP_200_OK
#             )
#     except Interest.DoesNotExist:
#         return Response(
#             {'error': 'Interest not found'},
#             status=status.HTTP_404_NOT_FOUND
#         )

#     except Quest.DoesNotExist:
#         return Response({'error': 'Quest not found'}, status=404)

# # from rest_framework import generics, status
# # from rest_framework.decorators import api_view
# # from rest_framework.response import Response
# # from django.contrib.auth.models import User
# # from django.db import models
# # from .models import Profile, Quest, UserQuest
# # from .serializers import ProfileSerializer, QuestSerializer, UserQuestSerializer

# # class ProfileView(generics.RetrieveAPIView):
# #     serializer_class = ProfileSerializer

# #     def get_object(self):
# #         # For now, assume user with id=1 (replace with proper auth later)
# #         user = User.objects.get(id=1)
# #         profile, created = Profile.objects.get_or_create(user=user)
# #         return profile

# # class DailyQuestsView(generics.ListAPIView):
# #     serializer_class = QuestSerializer

# #     def get_queryset(self):
# #         return Quest.objects.filter(is_daily=True)

# #     def list(self, request, *args, **kwargs):
# #         # For now, assume user with id=1 (replace with proper auth later)
# #         user = User.objects.get(id=1)
# #         today = timezone.now().date()

# #         # Get all daily quests
# #         all_daily = Quest.objects.filter(is_daily=True).order_by('id')
# #         num_quests = all_daily.count()

# #         if num_quests == 0:
# #             return Response([])

# #         # Select 2 quests for today, based on date
# #         day_of_year = today.timetuple().tm_yday
# #         random.seed(day_of_year)
# #         selected_indices = random.sample(range(num_quests), min(2, num_quests))
# #         selected_quests = [all_daily[i] for i in selected_indices]

# #         # Get or create UserQuest for today
# #         quests_data = []
# #         for quest in selected_quests:
# #             user_quest, created = UserQuest.objects.get_or_create(
# #                 user=user,
# #                 quest=quest,
# #                 assigned_date=today,
# #                 defaults={'completed': False}
# #             )
# #             quest_data = QuestSerializer(quest).data
# #             quest_data['completed'] = user_quest.completed
# #             quests_data.append(quest_data)

# #         return Response(quests_data)

# # @api_view(['POST'])
# # def complete_quest(request):
# #     quest_id = request.data.get('quest_id')
# #     # Assume user id=1 for now
# #     user = User.objects.get(id=1)
# #     today = timezone.now().date()

# #     try:
# #         quest = Quest.objects.get(id=quest_id)
# #         user_quest = UserQuest.objects.get(
# #             user=user,
# #             quest=quest,
# #             assigned_date=today
# #         )

# #         if not user_quest.completed:
# #             user_quest.completed = True
# #             user_quest.completed_at = timezone.now()
# #             user_quest.save()

# #             # Update profile XP
# #             profile = Profile.objects.get(user=user)
# #             profile.xp += quest.xp_reward
# #             profile.totalXp += quest.xp_reward
# #             # Recalculate level and current xp
# #             profile.level = profile.totalXp // 100 + 1
# #             profile.xp = profile.totalXp % 100
# #             profile.save()

# #             return Response({'message': 'Quest completed!'}, status=status.HTTP_200_OK)
# #         else:
# #             return Response({'message': 'Quest already completed'}, status=status.HTTP_400_BAD_REQUEST)

# #     except UserQuest.DoesNotExist:
# #         return Response({'error': 'Quest not assigned for today'}, status=status.HTTP_404_NOT_FOUND)
# #     except Quest.DoesNotExist:
# #         return Response({'error': 'Quest not found'}, status=status.HTTP_404_NOT_FOUND)
# #         return Response({'error': 'Quest not found'}, status=status.HTTP_404_NOT_FOUND)

from rest_framework import generics, status
from rest_framework.decorators import api_view
from rest_framework.response import Response
from django.contrib.auth.models import User
from django.utils import timezone  # type: ignore[import]
import random

from .models import Profile, Quest, UserQuest, Interest
from .serializers import ProfileSerializer, QuestSerializer


# -------------------------
# PROFILE VIEW
# -------------------------
class ProfileView(generics.RetrieveAPIView):
    serializer_class = ProfileSerializer

    def get_object(self):
        user = User.objects.get(id=1)  # TEMP (replace with auth later)
        profile, _ = Profile.objects.get_or_create(user=user)
        return profile


# -------------------------
# DAILY QUESTS VIEW
# -------------------------
class DailyQuestsView(generics.ListAPIView):
    serializer_class = QuestSerializer

    def list(self, request, *args, **kwargs):
        user = User.objects.get(id=1)
        today = timezone.localdate()

        all_daily = list(Quest.objects.filter(
            type='daily',
            is_active=True
        ).order_by('id'))

        if not all_daily:
            return Response([])

        random.seed(today.timetuple().tm_yday)
        selected = random.sample(all_daily, min(2, len(all_daily)))

        response_data = []
        for quest in selected:
            user_quest, _ = UserQuest.objects.get_or_create(
                user=user,
                quest=quest,
                assigned_date=today,
                defaults={
                    'status': 'assigned',
                    'completed': False
                }
            )
            data = QuestSerializer(quest).data
            data['completed'] = user_quest.completed
            data['status'] = user_quest.status
            response_data.append(data)

        return Response(response_data)


# -------------------------
# COMPLETE QUEST
# -------------------------
@api_view(['POST'])
def complete_quest(request):
    quest_id = request.data.get('quest_id')
    user = User.objects.get(id=1)
    today = timezone.localdate()

    try:
        quest = Quest.objects.get(id=quest_id)  # raises Quest.DoesNotExist

        user_quest = UserQuest.objects.get(
            user=user,
            quest=quest,
            assigned_date=today
        )

        if user_quest.completed or user_quest.status == 'completed':
            return Response(
                {'message': 'Quest already completed'},
                status=status.HTTP_400_BAD_REQUEST
            )

        user_quest.status = 'completed'
        user_quest.completed = True
        user_quest.completed_at = timezone.now()
        user_quest.save()

        profile = Profile.objects.get(user=user)
        profile.total_xp += quest.xp_reward
        profile.totalXp = profile.total_xp
        profile.level = profile.total_xp // 100 + 1
        profile.xp = profile.total_xp % 100

        if profile.last_active_date != today:
            profile.streak += 1
            profile.last_active_date = today

        profile.save()

        return Response({
            'message': 'Quest completed!',
            'profile': ProfileSerializer(profile).data
        })

    except Quest.DoesNotExist:                          # was missing — caused 500 on bad quest_id
        return Response({'error': 'Quest not found'}, status=status.HTTP_404_NOT_FOUND)

    except UserQuest.DoesNotExist:
        return Response({'error': 'Quest not assigned for today'}, status=status.HTTP_404_NOT_FOUND)


# -------------------------
# GET USER INTERESTS
# -------------------------
@api_view(['GET'])
def get_user_interests(request):
    user = User.objects.get(id=1)
    interests = user.user_interests.all()

    return Response({
        'user_id': user.id,
        'interests': [
            {'id': ui.interest.id, 'name': ui.interest.name, 'added_at': ui.added_at}
            for ui in interests
        ]
    })


# -------------------------
# ADD USER INTEREST
# -------------------------
@api_view(['POST'])
def add_user_interest(request):
    user = User.objects.get(id=1)
    interest_id = request.data.get('interest_id')

    try:
        interest = Interest.objects.get(id=interest_id)
        from .models import UserInterest
        user_interest, created = UserInterest.objects.get_or_create(
            user=user,
            interest=interest
        )

        if created:
            return Response(
                {'message': f'Added interest: {interest.name}'},
                status=status.HTTP_201_CREATED
            )
        return Response(
            {'message': f'User already has interest: {interest.name}'},
            status=status.HTTP_200_OK
        )

    except Interest.DoesNotExist:
        return Response(
            {'error': 'Interest not found'},
            status=status.HTTP_404_NOT_FOUND
        )