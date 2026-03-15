
# TeamsGames — Architecture Design

## 1. Recommended Architecture

### Decision: SPFx + SharePoint Lists + Power Automate (standard connectors only)

This is the lowest-cost approach that fits the M365 E3/E5 estate with no additional licensing.

**Rejected alternatives:**
- Azure Functions / Logic Apps: incurs Azure costs
- Direct SPFx-to-SharePoint write for scores: users can bypass via SharePoint UI/API — not acceptable given the anti-tamper requirement
- Power Automate HTTP trigger: classified as a premium connector under seeded M365 Power Automate licences — avoided

**Chosen submission pattern: SubmissionQueue list with Add-only permissions**

Users write to a `SubmissionQueue` SharePoint list where they have **Add Items only** access (custom permission level: no Read, no Edit, no Delete). A Power Automate flow triggered by new list items validates the submission and copies approved records to the locked `Submissions` list, which users have zero access to. This uses only the SharePoint standard connector.

```
Teams Personal App / Channel Tab
  └── SPFx Web Part (SharePoint Online hosted — zero hosting cost)
        ├── GET  DailyChallenges list     (read: all authenticated users)
        ├── GET  LeaderboardSnapshots     (read: all authenticated users)
        ├── GET  Streaks                  (read: all authenticated users)
        └── ADD  SubmissionQueue          (add-only: all authenticated users)

Power Automate (standard connectors only):
  ├── Flow 1 — OnNewQueueItem
  │     Trigger: SharePoint — When item created (SubmissionQueue)
  │     Steps:   validate shape → check duplicate → write Submissions → update Streak → delete queue item
  ├── Flow 2 — DailyLeaderboardRebuild
  │     Trigger: Recurrence (daily, e.g. 11:58pm)
  │     Steps:   query Submissions for today → rank → upsert LeaderboardSnapshots
  └── Flow 3 — DailyChallengeActivation
        Trigger: Recurrence (daily, midnight)
        Steps:   set PublishStatus=Active on today's challenge row

SharePoint Site: "TeamsGames-Data" (restricted)
  ├── DailyChallenges      read: all | write: owners/admins
  ├── SubmissionQueue      add-only: all | read/write: owners/flow
  ├── Submissions          no user access | write: flow only | read: owners
  ├── LeaderboardSnapshots read: all | write: flow only
  ├── Streaks              read: all | write: flow only
  └── Games                read: all | write: owners
```

---

## 2. Data Model

### List: Games
| Column | Type | Notes |
|--------|------|-------|
| Title (GameId) | Single line | e.g. "wordle" |
| GameName | Single line | Display name |
| Description | Multi-line | |
| IsActive | Yes/No | |
| ScoringType | Choice | attempts / time / points |
| SortDirection | Choice | lower_better / higher_better |
| CreatedDate | Date | |

### List: DailyChallenges
| Column | Type | Notes |
|--------|------|-------|
| Title (ChallengeId) | Single line | GAME-YYYYMMDD e.g. wordle-20260315 |
| GameId | Lookup → Games | |
| ChallengeDate | Date (date only) | |
| Seed | Single line | For client-side determinism |
| PuzzleDefinition | Multi-line | JSON blob — e.g. word length, category |
| AnswerHash | Single line | SHA-256 of correct answer + salt — never exposed to client |
| ValidationData | Multi-line | JSON — allowed ranges, max attempts |
| MaxAttempts | Number | |
| PublishStatus | Choice | Draft / Scheduled / Active / Archived |
| PuzzleVersion | Single line | For schema migration |
| IsActive | Yes/No | |

### List: SubmissionQueue (add-only for users)
| Column | Type | Notes |
|--------|------|-------|
| Title | Single line | Auto: UserId-GameId-Date |
| UserId | Single line | AAD Object ID from user context |
| GameId | Single line | |
| ChallengeId | Single line | |
| ChallengeDate | Date | |
| Attempts | Number | |
| DurationSeconds | Number | |
| ResultPayload | Multi-line | JSON: guesses, timing etc |
| ClientVersion | Single line | |
| SubmittedAt | Date+Time | |

### List: Submissions (no user access)
Same columns as SubmissionQueue plus:
| Column | Type | Notes |
|--------|------|-------|
| Score | Number | Calculated by flow, not client |
| ValidationStatus | Choice | Valid / Rejected / Suspicious |
| RejectionReason | Single line | |
| UniqueKey | Single line | UserId+GameId+ChallengeDate — indexed, enforced unique by flow |
| ProcessedAt | Date+Time | |
| SourceQueueItemId | Number | Reference back to queue item ID |

### List: LeaderboardSnapshots
| Column | Type | Notes |
|--------|------|-------|
| Title | Single line | GameId-ChallengeDate-UserId |
| GameId | Single line | |
| ChallengeDate | Date | |
| UserId | Single line | |
| DisplayName | Single line | |
| Department | Single line | |
| Rank | Number | |
| Score | Number | |
| Attempts | Number | |
| DurationSeconds | Number | |
| CurrentStreak | Number | |
| CalculatedAt | Date+Time | |

### List: Streaks
| Column | Type | Notes |
|--------|------|-------|
| Title | Single line | UserId-GameId |
| UserId | Single line | |
| GameId | Single line | |
| DisplayName | Single line | |
| Department | Single line | |
| CurrentStreak | Number | |
| BestStreak | Number | |
| LastCompletedDate | Date | |

---

## 3. Permission Model

### SharePoint Permission Levels (custom)

**"GamePlayer" permission level** (assign to all authenticated users on TeamsGames-Data site):
- View Pages: Yes
- Browse User Information: Yes
- Use Remote Interfaces: Yes
- Use Client Integration Features: Yes
- Open: Yes
- *(No list-level permissions — controlled per list)*

### Per-list permissions (break inheritance):

| List | All Users | Flow / Site Owners | Notes |
|------|-----------|-------------------|-------|
| Games | Read | Full Control | Reference data |
| DailyChallenges | Read (columns: Title, GameId, ChallengeDate, Seed, PuzzleDefinition, ValidationData, MaxAttempts, PublishStatus — **AnswerHash column hidden**) | Full Control | AnswerHash never returned in queries |
| SubmissionQueue | Add Items only (custom level — no read/edit/delete) | Full Control | Users cannot read back their own submissions |
| Submissions | None | Full Control | Entirely hidden from users |
| LeaderboardSnapshots | Read | Full Control | Flow writes; users only read |
| Streaks | Read | Full Control | Flow writes; users only read |

### Custom Permission Level: "AddOnly"
In SharePoint, create a custom permission level:
- Uncheck everything
- Check only: "Add Items", "Browse Directories", "Use Remote Interfaces", "Use Client Integration Features", "Open"

Assign this to the "Everyone except external users" group on the SubmissionQueue list only.

### AnswerHash protection
- AnswerHash column exists on DailyChallenges but is excluded from the view used by SPFx queries
- SPFx service layer never requests this column
- Validation happens server-side in the Power Automate flow only

---

## 4. Score Submission Design

```
Client (SPFx)                    SharePoint                    Power Automate Flow
     │                               │                               │
     │  1. GET /DailyChallenges       │                               │
     │  (today, Active, no hash)      │                               │
     │◄──────────────────────────────│                               │
     │                               │                               │
     │  [User plays game]             │                               │
     │                               │                               │
     │  2. POST add item to           │                               │
     │     SubmissionQueue            │                               │
     │     {userId, gameId,           │                               │
     │      challengeId, attempts,    │                               │
     │      duration, resultPayload}  │                               │
     │──────────────────────────────►│                               │
     │                               │  3. Trigger: new item         │
     │                               │──────────────────────────────►│
     │                               │                               │ 4. Validate:
     │                               │                               │  - user matches auth context? (AAD ID)
     │                               │                               │  - challengeId exists and is Active?
     │                               │                               │  - duplicate check (UniqueKey in Submissions)
     │                               │                               │  - attempts within MaxAttempts?
     │                               │                               │  - duration > minimum threshold?
     │                               │                               │  - resultPayload shape valid?
     │                               │                               │  - answer hash matches? (for word games)
     │                               │                               │
     │                               │  5. Write to Submissions      │
     │                               │◄──────────────────────────────│
     │                               │  (flow identity, not user)    │
     │                               │                               │
     │                               │  6. Update/upsert Streaks     │
     │                               │◄──────────────────────────────│
     │                               │                               │
     │                               │  7. Delete SubmissionQueue    │
     │                               │     item (cleanup)            │
     │                               │◄──────────────────────────────│
     │                               │                               │
     │  8. Client polls LeaderboardSnapshots (or waits for next      │
     │     daily rebuild) to see rank                                │
```

**Note on result display:** The client shows a provisional "result" screen immediately after submission (attempts, time) without needing a rank. The actual rank appears on the Leaderboard tab, which queries LeaderboardSnapshots. The daily rebuild flow runs at ~11:58pm, so rank is effectively "end of day."

**Optional: real-time rank estimate** — query LeaderboardSnapshots for today and count rows with a better score — gives an approximate live rank without waiting for rebuild.

---

## 5. Leaderboard Calculation Design

### Daily Leaderboard Rebuild Flow (runs 11:58pm daily)

```
1. Get today's ChallengeDate
2. For each active GameId:
   a. Get all Submissions where ChallengeDate = today AND ValidationStatus = "Valid"
   b. Sort by: Score ASC (for wordle: attempts ASC, then DurationSeconds ASC)
   c. Assign Rank (dense rank — ties get same rank)
   d. For each submission:
      - Get user's current streak from Streaks list
      - Upsert LeaderboardSnapshots item (Title = GameId-Date-UserId)
3. Done
```

### Scoring for Wordle MVP
- Score = Attempts (1–6). Lower is better.
- Tiebreaker = DurationSeconds. Lower is better.
- Did-not-complete = Score 7 (still recorded, ranked last).

### Streak calculation (in OnNewQueueItem flow)
```
Get Streaks item for UserId+GameId
If exists:
  If LastCompletedDate = yesterday → CurrentStreak += 1
  If LastCompletedDate = today → skip (duplicate, already counted)
  If LastCompletedDate < yesterday → CurrentStreak = 1 (streak broken)
  BestStreak = max(CurrentStreak, BestStreak)
  LastCompletedDate = today
Else:
  Create: CurrentStreak=1, BestStreak=1, LastCompletedDate=today
```

---

## 6. Teams Deployment Approach

### App type: Teams Personal App + optionally pinned Channel Tab

SPFx web parts can be surfaced in Teams via two mechanisms:
1. **Teams Personal App** — appears in left rail, accessible to all users, best for daily habit
2. **Channel Tab** — pinned to a specific Teams channel, good for team-level leaderboard display

**Recommended: Personal App (primary) + Channel Tab support (optional)**

### Deployment steps

1. **Build SPFx solution**
   ```
   gulp bundle --ship
   gulp package-solution --ship
   ```
   Output: `sharepoint/solution/teams-games.sppkg`

2. **Upload to App Catalog**
   - Go to SharePoint Admin Center → App Catalog
   - Upload `.sppkg`
   - Check "Make this solution available to all sites"
   - Check "Enable Teams" (creates Teams app automatically, or use custom manifest)

3. **Deploy to Teams**
   - Option A: Via SharePoint App Catalog "Sync to Teams" button (auto-generates manifest)
   - Option B: Upload custom `teams-app/manifest.zip` to Teams Admin Center → Manage Apps
   - Option B gives more control over app name, icons, descriptions

4. **Pin app for all users (optional)**
   - Teams Admin Center → Setup Policies → Global policy
   - Add the app to pinned apps

5. **SharePoint site provisioning**
   - Run `provisioning/Provision-SharePoint.ps1` (PnP PowerShell)
   - Creates TeamsGames-Data site, all lists, columns, permission levels, and default data

6. **Import Power Automate flows**
   - Import from `flows/` folder via Power Automate portal
   - Update connection references to point at TeamsGames-Data site

---

## 7. MVP Build Order

### Week 1: Foundation
1. Run provisioning script → creates SharePoint site + all lists
2. Set permissions on each list
3. Create Games list entry for "wordle"
4. Create first 7 DailyChallenges entries manually
5. Test SubmissionQueue add-only access from a non-admin account

### Week 2: Submission flow
6. Build and test OnNewQueueItem Power Automate flow
7. Verify duplicate rejection works
8. Verify Submissions list is populated correctly
9. Verify Streaks upsert works

### Week 3: SPFx web part
10. Scaffold SPFx project (this repo)
11. Implement ChallengeService (fetch today's challenge)
12. Implement Wordle game UI (GameBoard component)
13. Implement SubmissionService (write to SubmissionQueue)
14. Implement LeaderboardService (read LeaderboardSnapshots)
15. Wire up App component with tabs

### Week 4: Leaderboard + deployment
16. Build DailyLeaderboardRebuild flow
17. Test end-to-end: play → submit → leaderboard appears
18. Build Teams app manifest
19. Upload to App Catalog and test in Teams
20. Pilot with small group

---

## 8. Key Risks and Mitigations

| Risk | Likelihood | Impact | Mitigation |
|------|-----------|--------|------------|
| Power Automate seeded licence doesn't include needed connectors | Low | High | Only using SharePoint standard connector — confirmed available on seeded licence |
| Flow delays mean submission not processed immediately | Medium | Low | Show provisional result to user immediately; rank appears on leaderboard after rebuild |
| User discovers SubmissionQueue URL and bulk-adds fake submissions | Medium | Medium | Flow validates: AAD identity in payload must match authenticated user; duplicate check; impossible time check |
| Someone bulk-imports via PnP/Graph to Submissions directly | Low | High | Submissions list has no user permissions at all — requires site owner access |
| SPFx bundle size causes slow load in Teams | Medium | Medium | Lazy-load game components; target <500KB bundle |
| AnswerHash leaked via DailyChallenges REST API | Low | Medium | Exclude column from view and from SPFx queries; column is not in the default view |
| Flow breaks silently — submissions queue up unprocessed | Low | High | Add error handling + email alert to admin on flow failure |
| SharePoint throttling on leaderboard rebuild | Low | Low | Rebuild is one batch job at night; use batched SP queries |
| Teams app deployment blocked by tenant policy | Medium | Medium | Work with M365 admin early; use App Catalog tenant deploy rather than sideload |
| Wordle word list copyright | Low | Low | Use a custom internal word list, not the NYT list |

### Biggest design weakness
The SubmissionQueue pattern relies on the Power Automate flow running reliably. If the flow is disabled or errors out, submissions queue up and are never processed. Users will see a blank leaderboard. Mitigate with: flow run failure alerting, daily admin dashboard check, and a manual "reprocess queue" admin button.

### On "is SPFx + SharePoint the best approach?"
Yes, for this constraint set. The only realistic zero-cost alternative would be a SharePoint Framework solution backed by Microsoft Graph API — which adds complexity without benefit. SPFx hosted on SharePoint costs nothing, deploys through existing App Catalog, authenticates via the existing Teams/M365 session, and the SharePoint list model is sufficient for this data volume. The SubmissionQueue pattern cleanly solves the anti-tamper requirement without any premium connectors or external services.

---

*Generated: 2026-03-15*
