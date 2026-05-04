# 🎮 SoloLeveling - Gamified Productivity App

A gamified productivity app inspired by the **Solo Leveling** manhwa/anime. Turn your daily tasks into RPG-style quests with levels, XP, skills, achievements, and special challenges. Built with **Django REST Framework** backend and **React** frontend.

---

## 📋 Table of Contents
- [Project Overview](#project-overview)
- [Architecture & Tech Stack](#architecture--tech-stack)
- [What's Implemented](#whats-implemented)
- [Schema Refactoring Summary](#schema-refactoring-summary)
- [Things Yet to Be Done](#things-yet-to-be-done)
- [Changes Needed After New Models](#changes-needed-after-new-models)
- [Getting Started](#getting-started)

---

## 🎯 Project Overview

**SoloLeveling** is a comprehensive gamified productivity system that gamifies your daily life. Instead of a to-do list, you get:
- **Quests**: Daily/weekly/one-time tasks with difficulty levels
- **XP & Leveling**: Earn XP to level up your character
- **Skills & Achievements**: Unlock skills through category progression
- **Streaks & Penalties**: Special mechanics to maintain motivation
- **AI Integration**: Claude API for generating creative quests
- **Voice Commands**: Navigate and interact with voice
- **Real-time Sync**: Backend integration for data persistence

**Status**: Core gameplay fully implemented with new schema refactoring. Ready for multi-user authentication and production deployment.

---

## 🏗️ Architecture & Tech Stack

### Backend Stack
- **Framework**: Django 3.2.25 + Django REST Framework
- **Database**: SQLite (development), MySQL ready (production)
- **Authentication**: Currently hardcoded (to be implemented)
- **API Style**: RESTful with full backward compatibility
- **CORS**: Enabled for frontend communication
- **Admin Panel**: Django admin with complete model registration

### Frontend Stack
- **Framework**: React (Create React App)
- **State Management**: Context API (AuthContext, ProfileContext, QuestContext)
- **Styling**: CSS with CSS variables for theming
- **UI Features**: Animated components, particle effects, skill tree visualization
- **API Client**: Axios with interceptors
- **Storage**: localStorage for persistence

### External Services
- **Claude API**: For AI quest generation
- **Voice API**: Web Speech API for voice commands

---

## ✅ What's Implemented

### 1. Backend (Django REST Framework)

#### Models (Before Refactoring)
- **Profile**: User profile with level, XP, totalXp, streak, last_active_date, buffer_used, playerName
- **Quest**: Quest definitions with title, description, category, difficulty, xp_reward, is_daily, is_ai_generated
- **UserQuest**: Links users to quests with completion status

#### API Endpoints (Original)
- `GET /api/profile/` - Retrieve user profile
- `GET /api/quests/daily/` - List daily quests
- `POST /api/quests/complete/` - Mark quest as completed

#### Data Population
- Management command `populate` creates sample user and 5 daily quests
- Sample data includes fitness, brain, spiritual, builder, social categories

### 2. Frontend (React)

#### State Management (Contexts)
- **AuthContext**: Password-based authentication (localStorage)
- **ProfileContext**: Player profile state with XP/level calculation
- **QuestContext**: Daily quests, special quests, AI mode

#### Components
- **Dashboard**: Main game screen with stats and quests
- **QuestPanel & QuestCard**: Quest display and completion
- **SpecialOperations**: Generate surprise/secret/boss quests
- **PlayerCard**: Character stats display
- **SkillTree**: Animated SVG skill tree with 30+ nodes
- **Achievements**: Achievement badge grid (25 total)
- **Profile**: Player customization and settings
- **QuestLog**: Quest archive and statistics
- **LockScreen**: Password protection
- **Header & BottomNav**: Navigation with clock and 5-tab interface

#### Features
- ✅ Quest completion with XP gain & level ups
- ✅ Streak tracking with bonuses
- ✅ Achievement unlocking (25 achievements)
- ✅ Category-based skill allocation
- ✅ AI quest generation via Claude API
- ✅ Special quests (surprise, secret, boss)
- ✅ Voice commands for navigation
- ✅ Animated particle effects & visual feedback
- ✅ localStorage persistence
- ✅ Backend API integration

---

## 🔄 Schema Refactoring Summary

### What Was Done (Full Backward Compatibility)

A complete schema refactoring was implemented to create a **production-ready, scalable data model** while maintaining **100% backward compatibility** with existing APIs.

#### New Models Added

**Interest Model** (NEW)
```python
class Interest(models.Model):
    name = CharField(max_length=50, unique=True)
    created_at = DateTimeField(auto_now_add=True)
```
- Categories/interests for quests and personalization
- Replaces string-based `category` field
- Foundation for recommendations engine

**UserInterest Model** (NEW)
```python
class UserInterest(models.Model):
    user = ForeignKey(User)
    interest = ForeignKey(Interest)
    added_at = DateTimeField(auto_now_add=True)
    
    class Meta:
        unique_together = ('user', 'interest')
```
- ManyToMany relationship: User ↔ Interest
- Tracks user preferences and interests
- Enables future personalization features

#### Enhanced Models (Backward Compatible)

**Profile Model Updates**
| Field | Type | Status | Notes |
|-------|------|--------|-------|
| `playerName` | CharField | ✅ Kept | DEPRECATED - use `display_name` |
| `display_name` | CharField | ✨ NEW | Replaces playerName |
| `avatar` | CharField | ✨ NEW | User avatar URL |
| `buffer_used` | Boolean | ✅ Kept | DEPRECATED - use `streak_frozen` |
| `totalXp` | Integer | ✅ Kept | DEPRECATED - use `total_xp` |
| `total_xp` | Integer | ✨ NEW | Primary XP field (synced with totalXp) |
| `streak_frozen` | Boolean | ✨ NEW | Streak freeze system |
| `freeze_date` | DateField | ✨ NEW | When streak was frozen |
| `created_at` | DateTime | ✨ NEW | Timestamp |
| `updated_at` | DateTime | ✨ NEW | Auto-updated timestamp |

**Quest Model Updates**
| Field | Type | Status | Notes |
|-------|------|--------|-------|
| `category` | CharField | ✅ Kept | DEPRECATED - use `interest` FK |
| `interest` | FK | ✨ NEW | Link to Interest model |
| `type` | CharField | ✨ NEW | Replaces `is_daily` boolean (daily, weekly, one_time, penalty) |
| `is_active` | Boolean | ✨ NEW | Soft delete support |
| `created_by` | FK | ✨ NEW | Track quest creator |
| `created_at` | DateTime | ✨ NEW | Timestamp |
| `updated_at` | DateTime | ✨ NEW | Auto-updated timestamp |

**UserQuest Model Updates**
| Field | Type | Status | Notes |
|-------|------|--------|-------|
| `completed` | Boolean | ✅ Kept | DEPRECATED - use `status` |
| `status` | CharField | ✨ NEW | assigned, in_progress, completed |
| `progress` | Integer | ✨ NEW | 0-100 for multi-step quests |
| `started_at` | DateTime | ✨ NEW | When user started quest |
| `is_streak_recovery` | Boolean | ✨ NEW | Mark penalty recovery quests |
| `created_at` | DateTime | ✨ NEW | Timestamp |
| `updated_at` | DateTime | ✨ NEW | Auto-updated timestamp |

#### Backward Compatibility Features

✅ **Dual-field Support**: Both old and new field names in API responses
```json
{
  "playerName": "SOVEREIGN",      // OLD - still works
  "display_name": "SOVEREIGN",    // NEW - recommended
  "totalXp": 150,                 // OLD - synced
  "total_xp": 150                 // NEW - synced
}
```

✅ **Auto-sync in save()**: Old fields automatically sync with new fields
```python
profile.display_name = "NewName"
profile.save()  # playerName auto-synced
```

✅ **No Frontend Changes Required**: Existing code continues working

✅ **Database Integrity**: All old data preserved, no deletions

### Database Migrations Applied

- **0001_initial.py**: Original schema
- **0002_auto_20260427_2011.py**: 43 operations (43 operations in refactoring)
  - Create `Interest` table
  - Create `UserInterest` junction table
  - Add new fields to Profile, Quest, UserQuest
  - Update indexes for performance
  - Add constraints for data integrity

---

## 📝 Things Yet to Be Done

### Priority 1: Authentication & Multi-User
- [ ] Implement proper JWT or session-based authentication
- [ ] User registration endpoint (`POST /api/auth/register/`)
- [ ] User login endpoint (`POST /api/auth/login/`)
- [ ] Remove hardcoded user_id=1 from views
- [ ] Implement permission checks on endpoints
- [ ] Token refresh mechanism
- [ ] Logout endpoint
- [ ] Password reset flow

### Priority 2: Backend Enhancements
- [ ] Implement quest generation on backend
- [ ] Move AI prompt logic to backend
- [ ] Implement special quest management (surprise, secret, boss)
- [ ] Real-time notifications/events (WebSockets)
- [ ] Leaderboard queries and pagination
- [ ] Streak recovery and penalty logic on backend
- [ ] Achievement checking on backend
- [ ] Data validation and sanitization

### Priority 3: Testing & Quality
- [ ] Unit tests for models (Profile, Quest, UserQuest, Interest)
- [ ] API endpoint tests (views, serializers)
- [ ] Integration tests for quest completion flow
- [ ] Frontend component tests (React Testing Library)
- [ ] E2E tests (Cypress/Playwright)
- [ ] Code coverage reporting
- [ ] Error handling and edge cases
- [ ] Input validation for all endpoints

### Priority 4: Performance & Scalability
- [ ] Query optimization (select_related, prefetch_related)
- [ ] Caching strategy (Redis for leaderboards, user data)
- [ ] Database indexing refinement
- [ ] API response pagination
- [ ] Rate limiting
- [ ] Load testing
- [ ] CDN setup for static assets

### Priority 5: Security
- [ ] HTTPS/TLS configuration
- [ ] CSRF protection
- [ ] SQL injection prevention (already handled by ORM)
- [ ] XSS protection
- [ ] API key rotation
- [ ] Rate limiting per user
- [ ] Secure password hashing (bcrypt)
- [ ] GDPR compliance
- [ ] Audit logging

### Priority 6: Frontend Improvements
- [ ] Error handling and retry logic
- [ ] Loading states and skeletons
- [ ] Offline mode with service workers
- [ ] Push notifications
- [ ] Data export/import
- [ ] Quest scheduling/reminders
- [ ] Responsive design refinements
- [ ] Accessibility (A11y) improvements
- [ ] Performance optimization (code splitting, lazy loading)
- [ ] PWA configuration

### Priority 7: Deployment & DevOps
- [ ] Docker containerization
- [ ] Docker Compose setup
- [ ] CI/CD pipeline (GitHub Actions)
- [ ] Environment configuration (.env files)
- [ ] Database migration strategy for production
- [ ] Health checks and monitoring
- [ ] Logging and error tracking (Sentry)
- [ ] CDN integration
- [ ] Domain and SSL setup

### Priority 8: Documentation
- [ ] API documentation (Swagger/OpenAPI)
- [ ] User guide and tutorials
- [ ] Developer setup guide
- [ ] Architecture diagrams
- [ ] Database schema documentation
- [ ] Contribution guidelines
- [ ] Deployment guide
- [ ] Troubleshooting guide

### Priority 9: Advanced Features
- [ ] Multiplayer/Leaderboards with real rankings
- [ ] Guilds/Teams functionality
- [ ] In-app purchases/monetization
- [ ] Advanced AI quest customization
- [ ] Quest templates and presets
- [ ] Custom achievements
- [ ] Seasonal events and rotations
- [ ] Boss quest difficulty scaling
- [ ] Social sharing and invites

---

## 🔧 Changes Needed After New Models Implemented

### Immediate Changes (Must Do)

#### 1. Update API Serializers
```python
# core/serializers.py - Already done, but ensure:
- ProfileSerializer includes all new fields
- QuestSerializer returns interest_name not just category
- UserQuestSerializer uses status instead of just completed
- Add InterestSerializer for GET /api/interests/
- Add UserInterestSerializer for user preference management
```

#### 2. Migrate Frontend to New API Fields
```javascript
// src/context/ProfileContext.js
- Replace references to 'playerName' with 'display_name'
- Replace 'totalXp' with 'total_xp'
- Add support for 'streak_frozen' and 'freeze_date'

// src/context/QuestContext.js
- Replace 'category' with 'interest_name'
- Replace 'is_daily' with 'type' field
- Add support for quest status vs completed boolean

// src/api/questService.js
- Update API field mappings
```

#### 3. Update Views (Backend)
```python
# core/views.py
- Replace hardcoded Profile(user_id=1) with current user
- Add /api/interests/ endpoint to list available interests
- Add /api/user-interests/ endpoint for user preferences
- Update complete_quest to use quest.status instead of completed
- Add filtering by interest type
```

#### 4. Admin Interface Updates
```python
# core/admin.py - Already done, verify:
- Interest admin panel for managing categories
- Profile admin shows deprecated vs new fields separately
- Quest admin filters by interest, type, is_active
- UserQuest admin shows status timeline
- Add bulk actions for migration (set interest from category)
```

### Secondary Changes (Should Do)

#### 5. Database Cleanup
- [ ] Create data migration to populate `display_name` from `playerName`
- [ ] Create data migration to populate `total_xp` from `totalXp`
- [ ] Create data migration to map `category` strings → Interest FK
- [ ] Create data migration to populate `type` from `is_daily` boolean
- [ ] Create data migration to populate `status` from `completed`

#### 6. New API Endpoints to Create
```python
# User interests management
GET    /api/user-interests/          # List user interests
POST   /api/user-interests/          # Add interest to user
DELETE /api/user-interests/<id>/     # Remove interest from user

# Interest browsing
GET    /api/interests/               # List all available interests
GET    /api/interests/<id>/          # Get interest details
GET    /api/interests/<id>/quests/   # Quests for an interest

# Quest filtering by new fields
GET    /api/quests/by-type/          # Filter by type (daily/weekly/etc)
GET    /api/quests/by-interest/<id>/ # Filter by interest
GET    /api/quests/by-status/        # Filter by status

# Leaderboards (new)
GET    /api/leaderboards/xp/         # Top 100 players by XP
GET    /api/leaderboards/level/      # Top 100 players by level
GET    /api/leaderboards/streak/     # Top 100 players by streak
```

#### 7. Frontend Context Updates
```javascript
// Add interest management
- useInterests() hook for fetching available interests
- UserInterestContext for managing user's selected interests
- Interest filter component in QuestPanel
- Interest icons and colors in QuestCard

// Add quest status tracking
- Update useQuestActions() to set quest status through lifecycle
- Track quest start_time when user begins quest
- Show progress bar for multi-step quests
```

#### 8. Streaks & Freeze Logic
```python
# core/utils.py or new core/streak.py
def freeze_streak(profile):
    """Freeze streak instead of losing it (replaces buffer_used)"""
    profile.streak_frozen = True
    profile.freeze_date = timezone.now().date()
    profile.save()

def unfreeze_streak(profile):
    """Restore frozen streak"""
    profile.streak_frozen = False
    profile.freeze_date = None
    profile.save()

# Update complete_quest view to use this logic
```

#### 9. Quest Status Lifecycle
```python
# Update UserQuest lifecycle in views/services
POST /api/quests/<id>/start/    # Set status=in_progress, started_at=now
POST /api/quests/<id>/complete/ # Set status=completed
POST /api/quests/<id>/abandon/  # Set status=assigned

# Track in_progress quests separately
GET /api/quests/in-progress/   # Return only in_progress quests
```

#### 10. Achievement Updates
```python
# Update achievement conditions to use new models
- Check streaks with freeze logic
- Use interest instead of category
- Use quest status instead of completed boolean
- Track quest progress (0-100)
```

### Optional Enhancements (Nice to Have)

#### 11. Performance Optimizations
```python
# Add database query optimizations
- Profile: Add index on (user, -total_xp) for leaderboards
- Quest: Add index on (interest, type, is_active)
- UserQuest: Add index on (user, status) for filtering
```

#### 12. Backward Compatibility Layer (Deprecation)
```python
# Create deprecation warnings for old field access
- playerName → display_name (warn in admin)
- totalXp → total_xp (warn in admin)
- category → interest (warn in admin)
- is_daily → type (warn in admin)
- completed → status (warn in admin)
```

#### 13. Data Migration Utilities
```python
# management/commands/migrate_legacy_data.py
class Command:
    def handle(self, *args, **options):
        # Populate display_name from playerName
        # Populate total_xp from totalXp
        # Migrate category → interest relationships
        # Migrate is_daily → type
        # Migrate completed → status
```

---

## 🚀 Getting Started

### Backend Setup
```bash
cd backend

# Install dependencies
pip3 install -r requirements.txt

# Apply migrations
python3 manage.py migrate

# Create superuser for admin panel
python3 manage.py createsuperuser

# Run server
python3 manage.py runserver
```

### Frontend Setup
```bash
cd frontend

# Install dependencies
npm install

# Run dev server
npm start
```

### API Reference
See [API_MIGRATION.md](API_MIGRATION.md) for complete API documentation with backward compatibility examples.

See [SCHEMA_REFACTORING.md](SCHEMA_REFACTORING.md) for detailed schema changes and migration guide.

---

## 📊 Current Status

| Component | Status | Details |
|-----------|--------|---------|
| Backend API | ✅ Complete | All endpoints working, backward compatible |
| Frontend UI | ✅ Complete | All components implemented with animations |
| Database Schema | ✅ Complete | Refactored with new models, backward compatible |
| Authentication | ❌ TODO | Currently hardcoded, needs JWT/session auth |
| Multi-user Support | ❌ TODO | Backend ready, needs auth first |
| Testing | ❌ TODO | Unit/integration/E2E tests needed |
| Documentation | ⚠️ Partial | API docs done, need comprehensive guides |
| Deployment | ❌ TODO | Docker, CI/CD, monitoring needed |
| Performance | ⚠️ Basic | Database indexes added, needs caching layer |
| Security | ⚠️ Basic | ORM handles SQL injection, needs full audit |

---

## 🔗 Related Documentation
- [API Migration Guide](API_MIGRATION.md) - Backward compatibility details
- [Schema Refactoring Guide](SCHEMA_REFACTORING.md) - Database changes
- [What's Implemented So Far](sofar.txt) - Original implementation notes
