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
    decay_rate = models.FloatField(default=0.95)
    last_interacted = models.DateTimeField(auto_now=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ('user', 'interest')
        indexes = [
            models.Index(fields=['user', 'interest']),
        ]

    def __str__(self):
        return f"{self.user.username} - {self.interest.name}"

class SkillNode(models.Model):
    SKILL_TIER = [
        ('novice', 'Novice'),
        ('apprentice', 'Apprentice'),
        ('journeyman', 'Journeyman'),
        ('expert', 'Expert'),
        ('master', 'Master'),
    ]
    code = models.CharField(max_length=50, unique=True)
    name = models.CharField(max_length=100)
    category = models.CharField(max_length=50)
    tier = models.CharField(max_length=20, choices=SKILL_TIER, default='novice')
    description = models.TextField()

    def __str__(self):
        return f"{self.name} ({self.tier})"

class SkillNodePrerequisite(models.Model):
    node = models.ForeignKey(SkillNode, on_delete=models.CASCADE, related_name='prerequisites')
    prerequisite = models.ForeignKey(SkillNode, on_delete=models.CASCADE, related_name='required_for')

    class Meta:
        unique_together = ('node', 'prerequisite')

class UserSkillProgress(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='skill_progressions')
    skill_node = models.ForeignKey(SkillNode, on_delete=models.CASCADE)
    level = models.IntegerField(default=0) # 0 = Locked, 1 = Unlocked/Active, 2 = Mastered
    unlocked_at = models.DateTimeField(null=True, blank=True)
    last_trained_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        unique_together = ('user', 'skill_node')

class InterestEdge(models.Model):
    EDGE_TYPES = [
        ('parent_of', 'Parent Of'),
        ('sibling_of', 'Sibling Of'),
        ('prerequisite_of', 'Prerequisite Of')
    ]
    source = models.ForeignKey(Interest, on_delete=models.CASCADE, related_name='outgoing_edges')
    target = models.ForeignKey(Interest, on_delete=models.CASCADE, related_name='incoming_edges')
    weight = models.FloatField(default=1.0)
    edge_type = models.CharField(max_length=20, choices=EDGE_TYPES, default='sibling_of')

    class Meta:
        unique_together = ('source', 'target', 'edge_type')

class UserProgressionState(models.Model):
    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name='progression_state')
    level = models.IntegerField(default=1)
    xp = models.BigIntegerField(default=0)
    character_class = models.CharField(max_length=50, default='Shadow Sovereign')
    
    # Archetype and modifier frequencies
    archetype_history = models.JSONField(default=dict, blank=True) # e.g. {"DISCOVERY": 4}
    modifier_history = models.JSONField(default=dict, blank=True) # e.g. {"CONSTRAINT_MODE": 2}
    
    # XP pools for stats
    strength_xp = models.IntegerField(default=0)
    intelligence_xp = models.IntegerField(default=0)
    agility_xp = models.IntegerField(default=0)
    willpower_xp = models.IntegerField(default=0)

    def __str__(self):
        return f"{self.user.username} Progression State"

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

    # Redesign Extensions
    archetype = models.CharField(max_length=50, blank=True, default='')
    modifier = models.CharField(max_length=50, blank=True, default='')
    target_skill = models.ForeignKey(SkillNode, on_delete=models.SET_NULL, null=True, blank=True)
    target_interest = models.ForeignKey(Interest, on_delete=models.SET_NULL, null=True, blank=True)
    required_artifact = models.CharField(max_length=200, blank=True, default='')
    verification_observation = models.TextField(blank=True, default='')
    seed_hash = models.CharField(max_length=64, unique=True, null=True, blank=True)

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
