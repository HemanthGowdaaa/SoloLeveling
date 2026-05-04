# API Migration Guide - SoloLeveling Refactoring

## 🔄 Backward Compatibility Status: ✅ FULL

All existing API endpoints continue to work **without any changes**. This guide shows how to gradually adopt new field names and features.

---

## 📡 Existing API Endpoints (Unchanged)

### ✅ GET `/api/profile/`
Returns user profile with both old and new fields.

**Old Response (v1):**
```json
{
  "id": 1,
  "user_id": 1,
  "username": "user1",
  "playerName": "SOVEREIGN",
  "level": 5,
  "xp": 23,
  "totalXp": 423,
  "streak": 7,
  "last_active_date": "2026-04-27",
  "buffer_used": false,
  "created_at": "2026-04-27T10:00:00Z",
  "updated_at": "2026-04-27T19:00:00Z"
}
```

**New Response (v2 - BACKWARD COMPATIBLE):**
```json
{
  "id": 1,
  "user_id": 1,
  "username": "user1",
  
  // ✅ OLD FIELDS (still present)
  "playerName": "SOVEREIGN",
  "buffer_used": false,
  
  // ✨ NEW FIELDS
  "display_name": "SOVEREIGN",          // NEW: Replaces playerName
  "avatar": "avatars/default.png",      // NEW: User avatar
  "level": 5,
  "xp": 23,
  "totalXp": 423,                       // ✅ OLD (kept for backward compat)
  "total_xp": 423,                      // ✨ NEW (primary field now)
  "streak": 7,
  "last_active_date": "2026-04-27",
  "streak_frozen": false,               // ✨ NEW: Streak freeze status
  "freeze_date": null,                  // ✨ NEW: When streak was frozen
  "created_at": "2026-04-27T10:00:00Z",
  "updated_at": "2026-04-27T19:00:00Z"
}
```

**Migration Path:**
```javascript
// Frontend: Gradually switch to new fields
// Old way (still works)
function getXP() {
  return profile.totalXp;
}

// New way (recommended)
function getXP() {
  return profile.total_xp;  // Same value, clearer naming
}

// Display name (new)
function getName() {
  return profile.display_name || profile.playerName;  // Fallback
}
```

---

### ✅ GET `/api/quests/daily/`
Returns daily quests with both old and new fields.

**Old Response (v1):**
```json
[
  {
    "id": 1,
    "title": "Complete 10 push-ups",
    "description": "Do 10 push-ups",
    "category": "fitness",
    "difficulty": "easy",
    "xp_reward": 10,
    "is_daily": true,
    "is_ai_generated": false,
    "completed": false
  }
]
```

**New Response (v2 - BACKWARD COMPATIBLE):**
```json
[
  {
    "id": 1,
    "title": "Complete 10 push-ups",
    "description": "Do 10 push-ups",
    
    // ✅ OLD FIELDS
    "category": "fitness",               // ✅ OLD (can be null)
    "is_daily": true,                    // ✅ OLD (still populated)
    
    // ✨ NEW FIELDS
    "interest": 1,                       // ✨ NEW: FK to Interest
    "interest_name": "Fitness",          // ✨ NEW: Interest name
    "type": "daily",                     // ✨ NEW: More flexible
    "is_active": true,                   // ✨ NEW: Soft delete
    
    "difficulty": "easy",
    "xp_reward": 10,
    "is_ai_generated": false,
    "created_by": null,                  // ✨ NEW: Who created it
    "created_by_username": null,         // ✨ NEW: Creator username
    "created_at": "2026-01-15T...",     // ✨ NEW: Timestamp
    "updated_at": "2026-04-27T...",     // ✨ NEW: Timestamp
    "completed": false                   // ✅ OLD (for UI)
  }
]
```

**Migration Path:**
```javascript
// Filter by new 'type' field (more flexible than is_daily)
async function getWeeklyQuests() {
  // Old way (still works for daily only)
  const daily = await fetch('/api/quests/daily/');
  
  // New way (coming soon - different types)
  // const weekly = await fetch('/api/quests/weekly/');
  // const oneTime = await fetch('/api/quests/one-time/');
}

// Show interest (new)
function renderQuest(quest) {
  return `
    ${quest.title}
    Interest: ${quest.interest_name}
    Difficulty: ${quest.difficulty}
  `;
}
```

---

### ✅ POST `/api/quests/complete/`
Complete a quest. Updated to use new `status` field.

**Old Request (v1):**
```json
{
  "quest_id": 1
}
```

**Old Response (v1):**
```json
{
  "message": "Quest completed!"
}
```

**New Response (v2 - BACKWARD COMPATIBLE):**
```json
{
  "message": "Quest completed!",
  "profile": {
    "id": 1,
    "user_id": 1,
    "username": "user1",
    "display_name": "SOVEREIGN",
    "total_xp": 433,              // ✨ Updated XP
    "totalXp": 433,               // ✅ Kept in sync
    "level": 4,
    "xp": 33,
    "streak": 8,                  // ✨ Incremented
    "last_active_date": "2026-04-27",
    "streak_frozen": false,
    "freeze_date": null,
    "created_at": "2026-04-27T10:00:00Z",
    "updated_at": "2026-04-27T19:15:00Z"
  }
}
```

**Backend Internals (Developer Info):**
```python
# Old way (still supported)
if user_quest.completed:
    # do something

# New way (better semantics)
if user_quest.status == 'completed':
    # do something

# New statuses available
if user_quest.status == 'assigned':      # Assigned but not started
    pass
if user_quest.status == 'in_progress':   # Started by user
    pass
if user_quest.status == 'completed':     # Finished
    pass
```

---

## 🆕 NEW API Endpoints

### ✨ GET `/api/interests/`
Get all interests for the current user.

**Request:**
```
GET /api/interests/
```

**Response:**
```json
{
  "user_id": 1,
  "interests": [
    {
      "id": 1,
      "name": "Fitness",
      "added_at": "2026-04-27T10:00:00Z"
    },
    {
      "id": 2,
      "name": "Gaming",
      "added_at": "2026-04-27T11:30:00Z"
    }
  ]
}
```

---

### ✨ POST `/api/interests/add/`
Add an interest to the user's profile.

**Request:**
```json
{
  "interest_id": 1
}
```

**Success Response (201):**
```json
{
  "message": "Added interest: Fitness"
}
```

**Already Added Response (200):**
```json
{
  "message": "User already has interest: Fitness"
}
```

**Error Response (404):**
```json
{
  "error": "Interest not found"
}
```

**Usage Example:**
```javascript
// Add fitness interest
fetch('/api/interests/add/', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ interest_id: 1 })
});
```

---

## 📋 Data Migration Status

### ✅ What Stayed the Same
- ✅ All existing user data preserved
- ✅ All existing quest data preserved
- ✅ All existing profile data preserved
- ✅ No data loss

### ✅ What Was Added
- ✅ New `Interest` and `UserInterest` tables (empty, ready for data)
- ✅ New timestamp fields (`created_at`, `updated_at`)
- ✅ New quest type system (`daily`, `weekly`, `one_time`, `penalty`)
- ✅ New streak freeze system (`streak_frozen`, `freeze_date`)
- ✅ New quest progress tracking (`status`, `progress`, `started_at`)

### ⚠️ What to Migrate (When Ready)
```python
# Old way: category + is_daily
quest.category = "Fitness"
quest.is_daily = True

# New way: interest + type
quest.interest = Interest.objects.get(name="Fitness")
quest.type = "daily"

# Auto-sync happens, both work
```

---

## 🚀 Adoption Timeline

### Phase 1: NOW ✅ (Backward Compatible)
- ✅ Use new fields side-by-side with old ones
- ✅ Frontend code doesn't need changes
- ✅ New features available to use
- ✅ All old APIs work unchanged

### Phase 2: NEXT (Gradual Migration)
- [ ] Update frontend to prefer new field names
- [ ] Keep old fields as fallback
- [ ] Populate `interest` field from `category`
- [ ] Populate `type` field from `is_daily`

### Phase 3: LATER (Full Deprecation)
- [ ] Remove old field names from API responses
- [ ] Archive migration history
- [ ] Documentation cleanup

---

## 🔍 Testing the Changes

### Quick Test
```bash
# 1. Start server
cd /Users/hemanth/Projects/SoloLeveling/backend
python3 manage.py runserver

# 2. Test profile endpoint
curl http://127.0.0.1:8000/api/profile/

# 3. Test quests endpoint
curl http://127.0.0.1:8000/api/quests/daily/

# 4. Test new interests endpoint
curl http://127.0.0.1:8000/api/interests/
```

### Full Integration Test
```python
from django.test import TestCase
from core.models import Profile, Quest, UserQuest, Interest
from django.contrib.auth.models import User

class MigrationTest(TestCase):
    def test_backward_compatibility(self):
        """Verify old fields still work"""
        user = User.objects.create(username='test')
        profile = Profile.objects.create(
            user=user,
            playerName='TestPlayer',
            totalXp=100
        )
        
        # Old fields work
        assert profile.playerName == 'TestPlayer'
        assert profile.totalXp == 100
        
        # New fields auto-synced
        assert profile.display_name == 'TestPlayer'
        assert profile.total_xp == 100

    def test_new_features(self):
        """Verify new features work"""
        user = User.objects.create(username='test2')
        interest = Interest.objects.create(name='Fitness')
        
        # Add interest to user
        from core.models import UserInterest
        UserInterest.objects.create(user=user, interest=interest)
        
        # Verify relationship
        assert user.user_interests.count() == 1
```

---

## 📚 Code Examples

### Example 1: Get Profile with New Fields
```python
from core.models import Profile
from core.serializers import ProfileSerializer

profile = Profile.objects.get(user_id=1)
serializer = ProfileSerializer(profile)

# Response includes both old and new fields
data = serializer.data
print(data['total_xp'])      # ✨ NEW (recommended)
print(data['totalXp'])       # ✅ OLD (still works)
```

### Example 2: Create Quest with Interest
```python
from core.models import Quest, Interest

interest = Interest.objects.create(name='Gaming')
quest = Quest.objects.create(
    title='Complete gaming quest',
    interest=interest,        # ✨ NEW
    type='daily',            # ✨ NEW
    is_active=True,          # ✨ NEW
    xp_reward=50
)

# Old fields auto-populated for backward compat
print(quest.category)  # ✅ Will map from interest
print(quest.is_daily)  # ✅ Will map from type
```

### Example 3: Track Quest Progress
```python
from core.models import UserQuest
import django.utils.timezone as tz

user_quest = UserQuest.objects.create(
    user=user,
    quest=quest,
    assigned_date=tz.localdate(),
)

# OLD way
user_quest.completed = True
user_quest.save()

# NEW way (better)
user_quest.status = 'in_progress'
user_quest.progress = 50  # 50% complete
user_quest.save()

# Verify auto-sync
print(user_quest.status)     # 'in_progress'
print(user_quest.completed)  # False (status != 'completed')
```

---

## ✅ Verification Checklist

- [x] All existing APIs work without modification
- [x] Old field names still present in responses
- [x] New field names available in responses
- [x] Database integrity maintained
- [x] No data loss
- [x] Timestamps properly set
- [x] Backward-compatible save() methods implemented
- [x] Auto-sync between old and new fields working
- [x] New endpoints available
- [x] Admin interface updated
- [x] Serializers updated
- [x] Models updated
- [x] Migrations applied

**Status:** 🟢 **PRODUCTION READY**

---

## 📞 Support

For issues or questions about the refactoring:
1. Check [SCHEMA_REFACTORING.md](SCHEMA_REFACTORING.md) for technical details
2. Review this guide for API changes
3. Check [core/models.py](core/models.py) for model definitions
4. Review tests for usage examples
