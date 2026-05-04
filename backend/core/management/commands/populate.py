from django.core.management.base import BaseCommand
from django.contrib.auth.models import User
from core.models import Profile, Quest

class Command(BaseCommand):
    help = 'Populate sample data'

    def handle(self, *args, **options):
        # Get or create player user
        user, created = User.objects.get_or_create(
            username='player',
            defaults={'email': 'player@sololeveling.local'}
        )
        if created:
            user.set_password('player123')
            user.save()
            self.stdout.write(self.style.SUCCESS(f'Created user: {user.username}'))
        
        # Get or create profile for player user
        profile, created = Profile.objects.get_or_create(
            user=user,
            defaults={'playerName': 'SOVEREIGN'}
        )
        if created:
            self.stdout.write(self.style.SUCCESS(f'Created profile for {user.username}'))

        # Create sample quests
        quests_data = [
            {
                'title': 'Morning Meditation',
                'description': 'Start your day with 10 minutes of meditation',
                'category': 'spiritual',
                'difficulty': 'easy',
                'xp_reward': 15,
                'is_daily': True,
            },
            {
                'title': 'Read a Chapter',
                'description': 'Read one chapter from your favorite book',
                'category': 'brain',
                'difficulty': 'easy',
                'xp_reward': 20,
                'is_daily': True,
            },
            {
                'title': 'Workout Session',
                'description': 'Complete a 30-minute workout',
                'category': 'body',
                'difficulty': 'medium',
                'xp_reward': 30,
                'is_daily': True,
            },
            {
                'title': 'Learn Something New',
                'description': 'Spend 20 minutes learning a new skill',
                'category': 'builder',
                'difficulty': 'medium',
                'xp_reward': 25,
                'is_daily': True,
            },
            {
                'title': 'Social Connection',
                'description': 'Have a meaningful conversation with a friend',
                'category': 'social',
                'difficulty': 'medium',
                'xp_reward': 20,
                'is_daily': True,
            },
            {
                'title': 'Solve 3 LeetCode Easy Problems',
                'description': 'Sharpen your algorithm instincts. Pick 3 easy data-structure problems, solve each one, and write a 2-line comment explaining your approach.',
                'category': 'brain',
                'difficulty': 'medium',
                'xp_reward': 25,
                'is_daily': True,
            },
            {
                'title': 'Study the Two-Pointer Technique',
                'description': 'Learn the two-pointer pattern from scratch. Implement 2 problems using it and explain when to use it vs brute force.',
                'category': 'brain',
                'difficulty': 'medium',
                'xp_reward': 30,
                'is_daily': True,
            },
            {
                'title': 'Implement Binary Search from Memory',
                'description': 'Close all tabs. Write binary search from memory. Then test it with 5 different arrays. Note where you hesitated.',
                'category': 'brain',
                'difficulty': 'easy',
                'xp_reward': 20,
                'is_daily': True,
            },
            {
                'title': 'Validate a Startup Idea in 20 Minutes',
                'description': 'Pick any problem you noticed this week. Write: (1) The problem, (2) Your solution, (3) Target user, (4) Why now. Max 200 words total.',
                'category': 'builder',
                'difficulty': 'medium',
                'xp_reward': 25,
                'is_daily': True,
            },
            {
                'title': 'Analyze a Company Stock Chart',
                'description': 'Pick any listed company you are curious about. Study its 1-year chart. Identify: the trend direction, key support/resistance, and 1 notable event.',
                'category': 'finance',
                'difficulty': 'medium',
                'xp_reward': 25,
                'is_daily': True,
            },
        ]

        quest_count = 0
        for quest_data in quests_data:
            quest, created = Quest.objects.get_or_create(
                title=quest_data['title'],
                defaults=quest_data
            )
            if created:
                quest_count += 1

        if quest_count > 0:
            self.stdout.write(self.style.SUCCESS(f'Created {quest_count} new quests'))
        
        total_quests = Quest.objects.count()
        self.stdout.write(self.style.SUCCESS(f'Total quests in database: {total_quests}'))
        self.stdout.write(self.style.SUCCESS('Sample data populated successfully'))