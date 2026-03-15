# Project Brief: Internal Teams Daily Games App

## Objective
Build a low-cost internal Microsoft Teams app that offers a small set of daily casual games for employees, similar in spirit to LinkedIn games or Wordle, with automatic score capture and company leaderboards.

The goal is to create a lightweight engagement tool that works entirely within our existing Microsoft 365 estate, with no additional licensing cost if possible. All users already have Microsoft 365 E3 or E5 licences.

---

## Core Requirements

### Primary goals
- Deliver 2 to 4 simple daily games
- Make the games accessible directly inside Microsoft Teams
- Capture scores automatically
- Maintain company-wide and team-level leaderboards
- Keep costs at zero or near-zero
- Avoid premium licensing dependencies where possible
- Keep administration simple

### User experience goals
- Fast to open
- Playable in short breaks, around 5 to 15 minutes
- Easy to understand
- Friendly competitive feel
- Daily participation and streaks encouraged
- Leaderboard visible without users needing access to the raw score store

---

## Preferred Technology Direction

Build this as a **custom Microsoft Teams tab app** using **SPFx** for the front end where possible.

### Preferred stack
- **Frontend**: SPFx web part surfaced in Teams as a personal app or tab
- **Hosting**: SharePoint-hosted SPFx
- **Data store**: SharePoint Lists
- **Automation**: Power Automate using standard connectors only
- **Authentication**: Microsoft 365 / Teams user context
- **Leaderboard display**: inside app UI, optionally with SharePoint-backed views or a summarised leaderboard list
- **Notifications**: optional Teams channel posts via Power Automate

### Why this direction
- No separate hosting required
- Fits existing M365 licensing
- Avoids premium connectors
- Easier internal deployment
- Good balance between custom UI and low cost

---

## Important Constraint: Prevent Score Tampering

A major concern is that if users can find the SharePoint site or list, they may try to edit their scores directly.

The design must therefore ensure:

- End users do **not** have edit access to the raw score list
- Raw score data is written only through controlled submission logic
- Users can view leaderboards, but cannot directly modify leaderboard data
- We should assume curious employees may inspect network calls, URLs, and SharePoint locations

### Security model required
- Separate **frontend access** from **data write permissions**
- Use a **submit-only pattern**
- Users should never directly write to the score list
- Use either:
  - app/service identity for writes, or
  - a Power Automate flow endpoint / intermediary process, or
  - another low-cost server-side submission mechanism

### Minimum acceptable anti-cheat
This does not need to be bank-grade secure, but should stop casual tampering.

At minimum:
- one submission per user per game per day
- no direct list editing by normal users
- server-side validation of submission shape
- audit trail of submissions
- ability to rebuild leaderboards from raw submissions
- leaderboard derived from stored results, not manually edited totals

---

## MVP Scope

Start with an MVP containing **1 game**, but design the solution to support multiple games later.

### MVP game ideas
Pick one simple game first. Examples:
- word guessing game
- number puzzle
- sequence/pattern puzzle
- mini trivia challenge
- logic game with daily seed

The first game should be:
- single-player
- daily challenge based
- easy to score
- quick to complete
- deterministic enough to validate submissions

### MVP features
- Teams app/tab opens the daily game
- User can play today’s puzzle
- User can submit a result once completed
- Score is stored securely
- Daily company leaderboard displayed
- Player streak tracked
- Previous days optionally visible
- Admin can publish or configure future puzzles

---

## Non-Goals for MVP
Do not build these in phase 1:
- real-time multiplayer
- live PvP
- heavy animation / game engine style interactions
- complex matchmaking
- external public access
- premium licensing dependencies
- mobile-first optimisation beyond basic responsiveness
- advanced anti-cheat systems
- large admin portal

---

## Suggested Data Model

Design the SharePoint lists or equivalent data structures around these entities.

### 1. Users
Fields:
- UserId
- AAD Object ID or UPN
- Display Name
- Department or Team
- IsActive
- CreatedDate
- LastPlayedDate

### 2. Games
Fields:
- GameId
- GameName
- Description
- IsActive
- ScoringType
- SortDirection (lower is better / higher is better)
- CreatedDate

### 3. DailyChallenges
Fields:
- ChallengeId
- GameId
- ChallengeDate
- Seed or PuzzleDefinition
- PuzzleVersion
- PublishStatus
- CorrectAnswerHash or ValidationData
- MaxAttemptsAllowed
- IsActive

### 4. Submissions
Fields:
- SubmissionId
- UserId
- GameId
- ChallengeId
- SubmissionDateTime
- Attempts
- DurationSeconds
- Score
- ResultPayload
- ValidationStatus
- ClientVersion
- Source
- UniqueSubmissionKey

### 5. LeaderboardSnapshots
Optional, if needed for performance
Fields:
- SnapshotId
- GameId
- ChallengeDate
- UserId
- Rank
- Score
- Attempts
- DurationSeconds
- Streak
- CalculatedDateTime

### 6. Streaks
Optional if not derived dynamically
Fields:
- UserId
- GameId
- CurrentStreak
- BestStreak
- LastCompletedDate

---

## Submission Rules

Codex should implement a secure-ish submission workflow.

### Core rules
- One valid submission per user per game per day
- Duplicate submissions rejected unless explicitly allowed by rules
- Submission endpoint validates:
  - authenticated user identity
  - active challenge exists for today
  - score payload shape is valid
  - challenge has not already been completed by that user
- Unique composite key recommended:
  - User + Game + ChallengeDate

### Validation approach
Use lightweight validation only.

Examples:
- client submits result payload
- server-side logic checks challenge seed / answer hash / allowed value ranges
- reject impossible or malformed scores
- do not trust client-calculated leaderboard values

### Anti-cheat approach
Implement practical controls, not perfect controls:
- no direct write access to raw score list
- challenge seed kept server-side until needed
- answer or scoring validation not fully exposed in obvious client code
- log suspicious submissions
- optionally flag impossible completion times

---

## SharePoint Permission Model

This is important.

### Raw lists
- Raw submissions list should not be editable by normal users
- Users should ideally not even see the list directly
- Only service account / app / flow identity should write to raw submissions

### Read model
If needed, expose a separate leaderboard list or API response for read-only display.

### Recommended pattern
- One hidden or locked-down SharePoint site for app data
- Frontend app reads leaderboard through controlled query layer
- Writes happen through controlled backend process only

If direct SPFx-to-SharePoint permissions create risk, use a flow or intermediary service for writes.

---

## Teams App Design

The Teams experience should feel simple and polished.

### App sections
- Today’s Game
- Leaderboard
- My Stats
- Previous Results
- Rules / How to Play

### UX notes
- Fast loading
- Clean, minimal interface
- Clear success/fail result state
- Obvious daily reset
- Show rank after submission
- Encourage replay tomorrow, not replay today

### Optional enhancements
- department leaderboard
- weekly leaderboard
- monthly leaderboard
- badges or milestones
- Teams channel post for top players
- opt-in alias / nickname display

---

## Admin Features

Keep admin features basic but sufficient.

### Needed admin capabilities
- create or upload daily challenge definitions
- publish/unpublish challenges
- activate/deactivate games
- view submissions
- view suspicious submissions
- reset challenge if required
- backfill missing challenge entries
- manage leaderboard refresh

### Nice to have
- bulk import of challenges
- schedule future challenges
- preview challenge before publish

---

## Power Automate Use Cases

Use standard connectors only where possible.

### Candidate flows
- daily challenge publish flow
- leaderboard rebuild flow
- Teams post for daily winner or top scores
- suspicious score alert flow
- housekeeping / archive flow

### Important
Avoid premium connectors unless absolutely necessary.

---

## Architecture Expectations for Codex

Codex should design the solution with a clear separation of concerns.

### Expected solution structure
- frontend app
- submission logic
- leaderboard calculation logic
- admin/config model
- data model and provisioning
- deployment documentation

### Deliverables I want Codex to produce
1. Full proposed architecture
2. Solution structure
3. Data model
4. Permission model
5. Submission flow design
6. Leaderboard logic
7. MVP delivery plan
8. Step-by-step build order
9. Deployment approach into Teams
10. Risks / tradeoffs / limitations

---

## Build Priorities

Ask Codex to work in this order:

### Phase 1: Architecture and foundation
- choose exact implementation approach
- define lists / schema / permissions
- define Teams app structure
- define score submission pattern
- define leaderboard model

### Phase 2: MVP implementation
- implement one daily game
- implement secure submission path
- implement leaderboard
- implement Teams deployment package

### Phase 3: Hardening
- add anti-tamper checks
- improve validation
- add admin tools
- improve reporting and UX

### Phase 4: Expansion
- add second and third games
- add weekly/monthly leaderboards
- add badges or achievements

---

## Tradeoff Guidance

Codex should optimise for:
1. lowest cost
2. lowest licensing impact
3. easiest internal deployment
4. acceptable security against casual tampering
5. maintainability

Do **not** optimise for:
- perfect anti-cheat
- enterprise-grade game backend
- consumer-grade scale
- flashy graphics over practicality

---

## Questions Codex Should Answer in Its Output

Codex should explicitly answer:
- Is SPFx + SharePoint list the best approach here?
- Is there a better zero-cost pattern for secure score submission?
- Should raw scores live in one locked-down site and leaderboard data in another list or API layer?
- What is the cleanest way to stop normal users editing scores?
- Can this be deployed as a Teams personal app, channel tab, or both?
- What are the exact list permission and app permission requirements?
- What are the biggest weaknesses of the design?
- What is the fastest path to a working MVP?

---

## Final Instruction to Codex

Produce a **practical build plan**, not just a high-level concept.

Be opinionated and make implementation decisions where reasonable.

Where there are multiple options, recommend one and explain why.

Assume the builder is technically capable with Microsoft 365, SharePoint, Teams, Power Platform, and app deployment, and wants the **lowest-cost workable solution** rather than the theoretically perfect one.