# Django Schema Refactoring: Complete Guide

## 📋 Overview
Successfully refactored the SoloLeveling backend database schema to match the new SQL specification while maintaining **full backward compatibility** with existing APIs and data.

---

## ✅ What Was Done

### 1. **Models Updated** ([core/models.py](core/models.py))

#### **Interest Model** (NEW)
```python
class Interest(models.Model):
    name = CharField(max_length=50, unique=True)
    created_at = DateTimeField(auto_now_add=True)
```
- Categories/interests for quests and user preferences
- Supports future features like personalization & recommendations

#### **Profile Model** (ENHANCED - BACKWARD COMPATIBLE)
**Old Fields Preserved:**
- `playerName` → display via `display_name` (NEW)
- `buffer_used` → replaced by `streak_frozen` (NEW)
- `totalXp` → synced with `total_xp` (NEW)

**New Fields Added:**
- `display_name` - Replaces playerName
- `avatar` - User avatar URL
- `total_xp` - Primary XP field (totalXp synced for backward compat)
- `streak_frozen` - NEW: Streak freeze system
- `freeze_date` - When streak was frozen
- `created_at`, `updated_at` - Timestamps

**Backward Compatibility:**
- Both old and new fields coexist
- `save()` method auto-syncs `playerName` ↔ `display_name`
- `save()` method auto-syncs `totalXp` ↔ `total_xp`
- Old API calls still work without modification

#### **UserInterest Model** (NEW)
```python
class UserInterest(models.Model):
    user = ForeignKey(User)
    interest = ForeignKey(Interest)
    added_at = DateTimeField(auto_now_add=True)
    
    class Meta:
        unique_together = ('user', 'interest')
```
- ManyToMany relationship for User ↔ Interest
- Tracks when user added each interest

#### **Quest Model** (ENHANCED - BACKWARD COMPATIBLE)
**Old Fields Preserved:**
- `category` → replaced by `interest` (NEW)
- `is_daily` → replaced by `type` (NEW)

**New Fields Added:**
- `interest` - ForeignKey to Interest model
- `type` - More flexible than boolean (`daily`, `weekly`, `one_time`, `penalty`)
- `is_active` - Deactivate quests without deleting
- `created_by` - Track who created the quest
- `created_at`, `updated_at` - Timestamps

**Backward Compatibility:**
- Old fields still exist and readable
- `save()` method auto-maps `is_daily` → `type`
- Existing code continues working

#### **UserQuest Model** (ENHANCED - BACKWARD COMPATIBLE)
**Old Fields Preserved:**
- `completed` → replaced by `status` (NEW)

**New Fields Added:**
- `status` - More granular tracking: `assigned`, `in_progress`, `completed`
- `progress` - For multi-step quests (0-100)
- `started_at` - When user started the quest
- `is_streak_recovery` - Mark penalty recovery quests
- `created_at`, `updated_at` - Timestamps

**Backward Compatibility:**
- `completed` boolean still exists
- `save()` method auto-syncs: `completed` ↔ `status`
- Auto-sets `started_at` when status changes to `in_progress`
- Unique constraint updated: `(user, quest, assigned_date)` ✅

---

### 2. **Serializers Updated** ([core/serializers.py](core/serializers.py))

#### **New Serializers**
- `InterestSerializer` - Handles Interest model
- `UserInterestSerializer` - Handles UserInterest with nested Interest data

#### **Enhanced Serializers**
- `ProfileSerializer` - Returns both old & new fields
- `QuestSerializer` - Returns both old & new fields + interest details
- `UserQuestSerializer` - Returns both old & new fields

**Key Feature:** All serializers support backward compatibility - old clients get both old and new field names.

---

### 3. **Admin Interface** ([core/admin.py](core/admin.py))

Added complete Django admin registration:
- ✅ `InterestAdmin` - Browse/create interests
- ✅ `UserInterestAdmin` - Manage user interests
- ✅ `ProfileAdmin` - Enhanced with fieldsets showing old vs new fields
- ✅ `QuestAdmin` - Organized by category (Quest Info, Type, Difficulty, Creator)
- ✅ `UserQuestAdmin` - Track quest progress with status

**Admin Benefits:**
- Deprecated fields marked & organized in collapsible sections
- Clear documentation in fieldsets
- Full CRUD operations

---

### 4. **Database Migrations** ([core/migrations/0002_auto_*.py](core/migrations/))

**Migration Strategy: Safe & Additive**

✅ **Phase 1: New Models**
- Create `Interest` table
- Create `UserInterest` junction table

✅ **Phase 2: Add New Fields** (nullable/defaults)
- Profile: `avatar`, `display_name`, `total_xp`, `streak_frozen`, `freeze_date`, `created_at`, `updated_at`
- Quest: `interest` (FK), `type`, `is_active`, `created_by`, `created_at`, `updated_at`
- UserQuest: `status`, `progress`, `started_at`, `is_streak_recovery`, `created_at`, `updated_at`

✅ **Phase 3: Update Constraints**
- Make `category` nullable (deprecate to `interest`)
- Make `is_daily` behavior consistent with `type`
- Update `user` OneToOneField `related_name` to `profile` (improves query syntax)
- Update unique constraint from `(user, quest)` → `(user, quest, assigned_date)`

✅ **Phase 4: Add Indexes** (performance optimization)
```python
- Profile: -total_xp (leaderboard queries)
- Profile: user
- Quest: interest, type, is_active
- UserQuest: (user, assigned_date), (user, status), status
- Interest: name
```

**Migration File:** `core/migrations/0002_auto_20260427_2011.py` (43 operations)

---

## 🔄 Backward Compatibility Guarantees

### ✅ API Endpoints (NO CHANGES REQUIRED)

All existing endpoints continue working:

```bash
# Old endpoints still work without modification
GET /api/profile/
POST /api/quests/daily/
POST /api/quests/complete/

# Responses include BOTH old and new fields
{
  "id": 1,
  "playerName": "SOVEREIGN",      # OLD (still there)
  "display_name": "SOVEREIGN",    # NEW
  "totalXp": 150,                 # OLD (still there)
  "total_xp": 150,                # NEW (synced)
  ...
}
```

### ✅ Database Data
- ✅ No data deleted
- ✅ All old fields preserved
- ✅ Auto-sync between old/new field pairs
- ✅ Existing queries still work

### ✅ Frontend Code
- ✅ No frontend changes needed (yet)
- ✅ Can gradually migrate to new field names
- ✅ Mix old and new fields in same codebase

---

## 📊 Migration Execution

```bash
# 1. View migrations
python3 manage.py showmigrations core

# 2. Apply migrations
python3 manage.py migrate core

# 3. Verify
python3 manage.py dbshell
> SHOW TABLES;
> DESC core_profile;  # See all columns
```

**Status:** ✅ **APPLIED SUCCESSFULLY**

---

## 🚀 New Capabilities Unlocked

### 1. **Interests System**
Users can now have multiple interests for personalization:
```python
# Example usage
profile.user_interests.add(interest_gaming, interest_fitness)
profile.user_interests.all()
```

### 2. **Quest Types**
Beyond simple daily quests:
- `daily` - Daily quests (recurring)
- `weekly` - Weekly quests (recurring)
- `one_time` - One-time quests
- `penalty` - Penalty quests (streak recovery)

### 3. **Streak Freeze System**
```python
profile.streak_frozen = True
profile.freeze_date = date.today()
profile.save()
```

### 4. **Quest Progress Tracking**
For multi-step quests (phase 2):
```python
user_quest.status = 'in_progress'
user_quest.progress = 50  # 50% complete
user_quest.save()
```

### 5. **Better Timestamps**
- `created_at` - When record was created
- `updated_at` - Last update time
- `started_at` - When user started a quest
- `completed_at` - When quest was completed

### 6. **Leaderboards**
Optimized index on `-total_xp`:
```python
Profile.objects.all().order_by('-total_xp')[:100]  # Fast leaderboard
```

---

## 📈 Performance Improvements

**New Indexes Added:**
```sql
-- Fast profile lookups by XP (leaderboards)
CREATE INDEX core_profil_total_x_1ce172_idx ON core_profile(-total_xp);

-- Fast quest filtering
CREATE INDEX core_quest_interes_02f2ac_idx ON core_quest(interest_id);
CREATE INDEX core_quest_type_73a731_idx ON core_quest(type);
CREATE INDEX core_quest_is_acti_a6a648_idx ON core_quest(is_active);

-- Fast UserQuest queries
CREATE INDEX core_userqu_user_id_ced826_idx ON core_userquest(user_id, assigned_date);
CREATE INDEX core_userqu_user_id_216acb_idx ON core_userquest(user_id, status);
CREATE INDEX core_userqu_status_9a4a8b_idx ON core_userquest(status);
```

---

## 🛠️ Next Steps

### Phase 2 (Future)
- [ ] AI-generated quest system (use `is_ai_generated` + `created_by`)
- [ ] Leaderboard API (use `total_xp` index)
- [ ] Interest-based quest recommendations
- [ ] Penalty system (use `type='penalty'` + `is_streak_recovery`)

### Phase 3 (Future)
- [ ] Fully deprecate old field names in API
- [ ] Migrate frontend to new field names
- [ ] Archive migration history

---

## 📝 Field Mapping Reference

| Old Field | New Field | Migration Status | Notes |
|-----------|-----------|------------------|-------|
| `playerName` | `display_name` | ✅ Both exist | Auto-synced in save() |
| `buffer_used` | `streak_frozen` | ✅ Both exist | Manual migration |
| `totalXp` | `total_xp` | ✅ Both exist | Auto-synced in save() |
| `category` | `interest` | ✅ Both exist | Manual migration |
| `is_daily` | `type` | ✅ Both exist | Auto-mapped in save() |
| `completed` | `status` | ✅ Both exist | Auto-synced in save() |
| N/A | `avatar` | ✅ New | Default: 'avatars/default.png' |
| N/A | `display_name` | ✅ New | Replaces `playerName` |
| N/A | `streak_frozen` | ✅ New | New streak freeze system |
| N/A | `freeze_date` | ✅ New | When streak frozen |
| N/A | `status` | ✅ New | assigned/in_progress/completed |
| N/A | `progress` | ✅ New | For multi-step quests |
| N/A | `started_at` | ✅ New | When quest started |
| N/A | `is_streak_recovery` | ✅ New | Penalty tracking |
| N/A | `created_at/updated_at` | ✅ New | Timestamps on all models |

---

## ✨ Summary

✅ **Successfully refactored Django models to match new schema**
✅ **Zero breaking changes - full backward compatibility**
✅ **Database migrated with all data intact**
✅ **Admin interface fully configured**
✅ **Serializers support both old and new fields**
✅ **Performance optimized with strategic indexes**
✅ **Ready for Phase 2 features (AI quests, leaderboards, etc.)**

**Server Status:** 🟢 Running successfully at `http://127.0.0.1:8000/`
