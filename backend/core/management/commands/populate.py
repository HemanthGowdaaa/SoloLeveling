from django.core.management.base import BaseCommand
from django.contrib.auth.models import User
from core.models import Profile, Quest

class Command(BaseCommand):
    help = 'Populate sample data'

    def handle(self, *args, **options):
        # Create profile for admin user
        user = User.objects.get(username='admin')
        Profile.objects.get_or_create(user=user, defaults={'playerName': 'ADMIN'})

        # Create sample quests
        quests_data = [
            {
                'title': 'Morning Workout',
                'description': 'Complete a 30-minute workout',
                'category': 'body',
                'difficulty': 'medium',
                'xp_reward': 20,
                'is_daily': True,
            },
            {
                'title': 'Read for 30 minutes',
                'description': 'Read a book or article for 30 minutes',
                'category': 'brain',
                'difficulty': 'easy',
                'xp_reward': 15,
                'is_daily': True,
            },
            {
                'title': 'Code Review',
                'description': 'Review and improve code quality',
                'category': 'builder',
                'difficulty': 'hard',
                'xp_reward': 25,
                'is_daily': True,
            },
        ]

        for quest_data in quests_data:
            Quest.objects.get_or_create(
                title=quest_data['title'],
                defaults=quest_data
            )

        self.stdout.write(self.style.SUCCESS('Sample data populated successfully'))