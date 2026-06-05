from django.db import models
from django.contrib.auth.models import User

class Profile(models.Model):
    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name='profile')
    playerName = models.CharField(max_length=100, default='SOVEREIGN')
    display_name = models.CharField(max_length=100, default='')
    avatar = models.CharField(max_length=500, blank=True, default='')
    level = models.IntegerField(default=1)
    xp = models.IntegerField(default=0)
    totalXp = models.IntegerField(default=0)
    total_xp = models.IntegerField(default=0)
    streak = models.IntegerField(default=0)
    streak_frozen = models.BooleanField(default=False)
    freeze_date = models.DateField(null=True, blank=True)
    last_active_date = models.DateField(null=True, blank=True)
    buffer_used = models.BooleanField(default=False)
    skills = models.JSONField(default=dict, blank=True)
    catXp = models.JSONField(default=dict, blank=True)
    achievements = models.JSONField(default=list, blank=True)
    created_at = models.DateTimeField(auto_now_add=True, null=True)
    updated_at = models.DateTimeField(auto_now=True, null=True)

    def __str__(self):
        return f"{self.playerName} - Level {self.level}"

class Interest(models.Model):
    name = models.CharField(max_length=100, unique=True, db_index=True)
    slug = models.CharField(max_length=100, unique=True, db_index=True)
    category = models.CharField(max_length=100)
    icon = models.CharField(max_length=50, blank=True, default='')
    popularity_score = models.IntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-popularity_score', 'name']

    def __str__(self):
        return self.name

class UserInterest(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='user_interests')
    interest = models.ForeignKey(Interest, on_delete=models.CASCADE, related_name='interest_users')
    affinity_score = models.IntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ('user', 'interest')
        indexes = [
            models.Index(fields=['user', 'interest']),
        ]

    def __str__(self):
        return f"{self.user.username} - {self.interest.name}"

class Quest(models.Model):
    DIFFICULTY_CHOICES = [
        ('easy', 'Easy'),
        ('medium', 'Medium'),
        ('hard', 'Hard'),
    ]

    title = models.CharField(max_length=200)
    description = models.TextField()
    category = models.CharField(max_length=50)
    difficulty = models.CharField(max_length=10, choices=DIFFICULTY_CHOICES, default='medium')
    xp_reward = models.IntegerField(default=10)
    is_daily = models.BooleanField(default=False)
    is_ai_generated = models.BooleanField(default=False)

    def __str__(self):
        return self.title

class UserQuest(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE)
    quest = models.ForeignKey(Quest, on_delete=models.CASCADE)
    completed = models.BooleanField(default=False)
    assigned_date = models.DateField(auto_now_add=True)
    completed_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        unique_together = ('user', 'quest')

    def __str__(self):
        return f"{self.user.username} - {self.quest.title}"

class DailyQuest(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='daily_quests')
    quest = models.ForeignKey(Quest, on_delete=models.CASCADE)
    generated_date = models.DateField(auto_now_add=True)

    class Meta:
        unique_together = ('user', 'generated_date')

    def __str__(self):
        return f"{self.user.username} - {self.quest.title} ({self.generated_date})"
