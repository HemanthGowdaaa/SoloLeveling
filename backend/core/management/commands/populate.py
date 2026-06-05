from django.core.management.base import BaseCommand
from django.contrib.auth.models import User
from core.models import Profile, Quest, Interest


SEED_INTERESTS = [
    {'name': 'Anime', 'slug': 'anime', 'category': 'Media', 'icon': '🎌', 'popularity_score': 95},
    {'name': 'Video Editing', 'slug': 'video-editing', 'category': 'Creative', 'icon': '🎬', 'popularity_score': 78},
    {'name': '3D VFX', 'slug': '3d-vfx', 'category': 'Creative', 'icon': '🎨', 'popularity_score': 65},
    {'name': 'Story Writing', 'slug': 'story-writing', 'category': 'Creative', 'icon': '✍️', 'popularity_score': 72},
    {'name': 'Fitness', 'slug': 'fitness', 'category': 'Body', 'icon': '💪', 'popularity_score': 90},
    {'name': 'History', 'slug': 'history', 'category': 'Knowledge', 'icon': '📜', 'popularity_score': 60},
    {'name': 'Politics', 'slug': 'politics', 'category': 'Knowledge', 'icon': '🏛️', 'popularity_score': 45},
    {'name': 'Mythology', 'slug': 'mythology', 'category': 'Knowledge', 'icon': '⚡', 'popularity_score': 70},
    {'name': 'Reading', 'slug': 'reading', 'category': 'Mind', 'icon': '📚', 'popularity_score': 85},
    {'name': 'Programming', 'slug': 'programming', 'category': 'Tech', 'icon': '💻', 'popularity_score': 92},
    {'name': 'Music', 'slug': 'music', 'category': 'Creative', 'icon': '🎵', 'popularity_score': 88},
    {'name': 'Gaming', 'slug': 'gaming', 'category': 'Media', 'icon': '🎮', 'popularity_score': 93},
    {'name': 'Photography', 'slug': 'photography', 'category': 'Creative', 'icon': '📷', 'popularity_score': 68},
    {'name': 'Cooking', 'slug': 'cooking', 'category': 'Lifestyle', 'icon': '🍳', 'popularity_score': 75},
    {'name': 'Meditation', 'slug': 'meditation', 'category': 'Spiritual', 'icon': '🧘', 'popularity_score': 62},
    {'name': 'Languages', 'slug': 'languages', 'category': 'Knowledge', 'icon': '🌍', 'popularity_score': 70},
    {'name': 'Drawing', 'slug': 'drawing', 'category': 'Creative', 'icon': '✏️', 'popularity_score': 73},
    {'name': 'Finance', 'slug': 'finance', 'category': 'Career', 'icon': '📈', 'popularity_score': 80},
    {'name': 'Science', 'slug': 'science', 'category': 'Knowledge', 'icon': '🔬', 'popularity_score': 67},
    {'name': 'Martial Arts', 'slug': 'martial-arts', 'category': 'Body', 'icon': '🥋', 'popularity_score': 58},
]


class Command(BaseCommand):
    help = 'Populate sample data including interests, quests, and user accounts'

    def handle(self, *args, **options):
        # ── Seed Interests ──────────────────────────────────────
        interest_count = 0
        for item in SEED_INTERESTS:
            interest, created = Interest.objects.get_or_create(
                name=item['name'],
                defaults={
                    'slug': item['slug'],
                    'category': item['category'],
                    'icon': item['icon'],
                    'popularity_score': item['popularity_score'],
                }
            )
            if created:
                interest_count += 1

        if interest_count > 0:
            self.stdout.write(self.style.SUCCESS(f'Created {interest_count} new interests'))
        total_interests = Interest.objects.count()
        self.stdout.write(self.style.SUCCESS(f'Total interests in database: {total_interests}'))

        # ── Get or create player user ───────────────────────────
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

        # ── Create sample quests ────────────────────────────────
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