from django.db import models
from django.contrib.auth.models import User
from django.utils import timezone


# =========================
# INTEREST MODEL (NEW)
# =========================
class Interest(models.Model):
    """
    Categories/interests for quests and user preferences.
    Maps to SQL INTEREST table.
    """
    name = models.CharField(max_length=50, unique=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        verbose_name_plural = "Interests"
        indexes = [
            models.Index(fields=['name']),
        ]

    def __str__(self):
        return self.name


# =========================
# PROFILE MODEL (UPDATED)
# =========================
class Profile(models.Model):
    """
    Game profile linked to Django User (OneToOne).
    Maps to SQL PROFILE table.
    
    ✓ Backward compatible: All old fields preserved
    ✓ New fields added with safe defaults
    """
    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name='profile')
    
    # Old fields (kept for backward compatibility)
    playerName = models.CharField(max_length=100, default='SOVEREIGN')  # DEPRECATED: use display_name
    buffer_used = models.BooleanField(default=False)  # DEPRECATED: use streak_frozen
    
    # New schema fields
    display_name = models.CharField(max_length=100, null=True, blank=True)
    avatar = models.CharField(max_length=255, default='avatars/default.png')
    
    level = models.IntegerField(default=1)
    xp = models.IntegerField(default=0)
    totalXp = models.IntegerField(default=0)  # DEPRECATED: use total_xp
    total_xp = models.IntegerField(default=0)  # NEW
    
    streak = models.IntegerField(default=0)
    last_active_date = models.DateField(null=True, blank=True)
    
    # 🔥 NEW: Streak freeze system
    streak_frozen = models.BooleanField(default=False)
    freeze_date = models.DateField(null=True, blank=True)
    
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    # Interests moved to User (through UserInterest table)
    # See: User.interests field via UserInterest

    class Meta:
        verbose_name_plural = "Profiles"
        indexes = [
            models.Index(fields=['-total_xp']),  # For leaderboards
            models.Index(fields=['user']),
        ]

    def __str__(self):
        return f"{self.display_name or self.playerName} - Level {self.level}"

    def save(self, *args, **kwargs):
        """Auto-sync display_name with playerName for backward compatibility."""
        if not self.display_name:
            self.display_name = self.playerName
        # Sync total_xp if totalXp changed
        if self.totalXp > 0:
            self.total_xp = self.totalXp
        super().save(*args, **kwargs)


# =========================
# USER_INTEREST MODEL (NEW)
# =========================
class UserInterest(models.Model):
    """
    ManyToMany through table for User interests.
    Maps to SQL USER_INTEREST table.
    """
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='user_interests')
    interest = models.ForeignKey(Interest, on_delete=models.CASCADE)
    added_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ('user', 'interest')
        verbose_name_plural = "User Interests"

    def __str__(self):
        return f"{self.user.username} - {self.interest.name}"


# =========================
# QUEST MODEL (UPDATED)
# =========================
class Quest(models.Model):
    """
    Quests that users can complete.
    Maps to SQL QUEST table.
    
    ✓ Backward compatible: Old fields preserved
    ✓ New fields: type, interest, created_by
    """
    
    DIFFICULTY_CHOICES = [
        ('easy', 'Easy'),
        ('medium', 'Medium'),
        ('hard', 'Hard'),
    ]
    
    TYPE_CHOICES = [
        ('daily', 'Daily'),
        ('weekly', 'Weekly'),
        ('one_time', 'One Time'),
        ('penalty', 'Penalty'),
    ]
    
    title = models.CharField(max_length=200)
    description = models.TextField()
    
    # Old field (backward compat)
    category = models.CharField(max_length=50, null=True, blank=True)  # DEPRECATED: use interest
    
    # New schema fields
    interest = models.ForeignKey(
        Interest,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='quests'
    )
    
    difficulty = models.CharField(
        max_length=10,
        choices=DIFFICULTY_CHOICES,
        default='medium'
    )
    xp_reward = models.IntegerField(default=10)
    
    # Old field (backward compat)
    is_daily = models.BooleanField(default=False)  # DEPRECATED: use type
    
    # New field: more flexible quest types
    type = models.CharField(
        max_length=20,
        choices=TYPE_CHOICES,
        default='daily',
        null=True,
        blank=True
    )
    
    is_active = models.BooleanField(default=True)
    is_ai_generated = models.BooleanField(default=False)
    
    # Metadata
    created_by = models.ForeignKey(
        User,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='created_quests'
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name_plural = "Quests"
        indexes = [
            models.Index(fields=['interest']),
            models.Index(fields=['type']),
            models.Index(fields=['is_active']),
        ]

    def __str__(self):
        return self.title

    def save(self, *args, **kwargs):
        """Auto-sync type field based on is_daily for backward compatibility."""
        if not self.type:
            self.type = 'daily' if self.is_daily else 'one_time'
        super().save(*args, **kwargs)


# =========================
# USER_QUEST MODEL (UPDATED)
# =========================
class UserQuest(models.Model):
    """
    Core gameplay: Links users to quests and tracks progress.
    Maps to SQL USER_QUEST table.
    
    ✓ Backward compatible: Old fields preserved (completed → status mapping)
    ✓ New fields: status, progress, started_at, is_streak_recovery
    """
    
    STATUS_CHOICES = [
        ('assigned', 'Assigned'),
        ('in_progress', 'In Progress'),
        ('completed', 'Completed'),
    ]
    
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='user_quests')
    quest = models.ForeignKey(Quest, on_delete=models.CASCADE, related_name='user_quests')
    
    # Old field (backward compat - will be deprecated)
    completed = models.BooleanField(default=False)  # DEPRECATED: use status
    
    # New schema fields
    status = models.CharField(
        max_length=20,
        choices=STATUS_CHOICES,
        default='assigned',
        null=True,
        blank=True
    )
    
    progress = models.IntegerField(default=0)  # 0-100 for multi-step quests
    
    # Timestamps
    assigned_date = models.DateField(default=timezone.now)
    started_at = models.DateTimeField(null=True, blank=True)
    completed_at = models.DateTimeField(null=True, blank=True)
    
    # 🔥 NEW: Streak recovery tracking
    is_streak_recovery = models.BooleanField(default=False)
    
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name_plural = "User Quests"
        # Unique constraint: user can have at most one instance of a quest per assigned_date
        unique_together = (('user', 'quest', 'assigned_date'),)
        indexes = [
            models.Index(fields=['user', 'assigned_date']),  # For querying daily quests
            models.Index(fields=['user', 'status']),
            models.Index(fields=['status']),
        ]

    def __str__(self):
        return f"{self.user.username} - {self.quest.title} ({self.status or 'legacy'})"

    def save(self, *args, **kwargs):
        """Auto-sync status field from completed boolean for backward compatibility."""
        if not self.status:
            # Map old completed boolean to new status field
            self.status = 'completed' if self.completed else 'assigned'
        else:
            # Keep completed in sync with status for backward compat
            self.completed = (self.status == 'completed')
        
        # Auto-set started_at if moving to in_progress
        if self.status == 'in_progress' and not self.started_at:
            self.started_at = timezone.now()
        
        super().save(*args, **kwargs)
