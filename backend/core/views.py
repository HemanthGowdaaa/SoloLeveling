from rest_framework import generics, status
from rest_framework.decorators import api_view
from rest_framework.response import Response
from django.contrib.auth.models import User
from .models import Profile, Quest, UserQuest
from .serializers import ProfileSerializer, QuestSerializer, UserQuestSerializer

class ProfileView(generics.RetrieveAPIView):
    serializer_class = ProfileSerializer

    def get_object(self):
        # For now, assume user with id=1 (replace with proper auth later)
        user = User.objects.get(id=1)
        profile, created = Profile.objects.get_or_create(user=user)
        return profile

class DailyQuestsView(generics.ListAPIView):
    serializer_class = QuestSerializer

    def get_queryset(self):
        return Quest.objects.filter(is_daily=True)

@api_view(['POST'])
def complete_quest(request):
    quest_id = request.data.get('quest_id')
    # Assume user id=1 for now
    user = User.objects.get(id=1)

    try:
        quest = Quest.objects.get(id=quest_id)
        user_quest, created = UserQuest.objects.get_or_create(
            user=user,
            quest=quest,
            defaults={'completed': False}
        )

        if not user_quest.completed:
            user_quest.completed = True
            user_quest.save()

            # Update profile XP
            profile = Profile.objects.get(user=user)
            profile.xp += quest.xp_reward
            profile.totalXp += quest.xp_reward
            profile.save()

            return Response({'message': 'Quest completed!'}, status=status.HTTP_200_OK)
        else:
            return Response({'message': 'Quest already completed'}, status=status.HTTP_400_BAD_REQUEST)

    except Quest.DoesNotExist:
        return Response({'error': 'Quest not found'}, status=status.HTTP_404_NOT_FOUND)
