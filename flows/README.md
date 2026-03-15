# Power Automate Flows

These flows use **standard connectors only** (SharePoint, Office 365 Users). No premium connectors required.

## Flow 1: OnNewQueueItem

**Trigger:** SharePoint — When an item is created (SubmissionQueue list)
**Purpose:** Validate and process score submissions

### Logic (build manually in Power Automate)

1. **Get challenge** — Get item from DailyChallenges where Title = triggerBody()?['ChallengeId']
2. **Validate challenge active** — Condition: ChallengeStatus = 'Active' AND ChallengeDate = today
3. **Build unique key** — Compose: `concat(triggerBody()?['UserId'], '-', triggerBody()?['GameId'], '-', triggerBody()?['ChallengeDate'])`
4. **Check duplicate** — Get items from Submissions where UniqueKey = [composed key], top 1
5. **Condition: is duplicate?**
   - YES → Set ValidationStatus = 'Rejected', RejectionReason = 'Duplicate submission', write to Submissions, delete queue item, terminate
   - NO → continue
6. **Validate shape:**
   - Condition: Attempts >= 1 AND Attempts <= MaxAttempts+1 (fail = MaxAttempts+1)
   - Condition: DurationSeconds >= 5 (flag impossibly fast completions)
   - If invalid → ValidationStatus = 'Suspicious'
   - If valid → ValidationStatus = 'Valid'
7. **Calculate score** — For wordle: Score = Attempts (flow uses same value)
8. **Get user display info** — Office 365 Users: Get user profile (v2) by UserId (UPN or AAD ID)
9. **Write to Submissions** — Create item with all fields, flow identity (no user access needed)
10. **Update Streaks** — Get items from Streaks where Title = concat(UserId, '-', GameId)
    - If exists: calculate new streak (see streak logic in architecture.md), update item
    - If not exists: create item with CurrentStreak=1, BestStreak=1
11. **Delete queue item** — Delete the SubmissionQueue item (cleanup)

### Key expressions
```
// Today's date (UTC)
utcNow('yyyy-MM-dd')

// Unique key
concat(triggerBody()?['UserId'], '-', triggerBody()?['GameId'], '-', triggerBody()?['ChallengeDate'])

// Streak: was last played yesterday?
equals(
  formatDateTime(items('Get_streak_item')?['LastCompletedDate'], 'yyyy-MM-dd'),
  formatDateTime(addDays(utcNow(), -1), 'yyyy-MM-dd')
)

// New streak value
if(
  equals(formatDateTime(items('Get_streak_item')?['LastCompletedDate'],'yyyy-MM-dd'), formatDateTime(addDays(utcNow(),-1),'yyyy-MM-dd')),
  add(items('Get_streak_item')?['CurrentStreak'], 1),
  1
)
```

---

## Flow 2: DailyLeaderboardRebuild

**Trigger:** Recurrence — Daily at 23:58 (your timezone)
**Purpose:** Rank all valid submissions for today and write LeaderboardSnapshots

### Logic

1. **Get today's date** — Compose: formatDateTime(utcNow(), 'yyyy-MM-dd')
2. **Get all active games** — Get items from Games where IsActive = true
3. **For each game:**
   a. Get items from Submissions where GameId = game.Title AND ChallengeDate = today AND ValidationStatus = 'Valid'
   b. Sort array by: Attempts ASC, then DurationSeconds ASC
      - Expression: `sort(body('Get_submissions')?['value'], 'Attempts')` — then secondary sort
      - Power Automate doesn't have native multi-key sort; use a Select + Sort pattern or sort by a composite score: `add(mul(item()?['Attempts'], 100000), item()?['DurationSeconds'])`
   c. Apply to each (with index):
      - Get streak for UserId + GameId from Streaks
      - Compute title: concat(GameId, '-', today, '-', UserId)
      - Check if LeaderboardSnapshot exists for this title
      - If exists: Update item; If not: Create item
      - Set Rank = current index + 1 (handle ties: if score matches previous, use same rank)

### Tie handling expression
```
// In a variable tracking previous score composite:
// prevComposite = add(mul(prevItem['Attempts'], 100000), prevItem['DurationSeconds'])
// currComposite = add(mul(currItem['Attempts'], 100000), currItem['DurationSeconds'])
// rank = if(equals(currComposite, prevComposite), prevRank, add(prevRank, 1))
```

---

## Flow 3: DailyChallengeActivation

**Trigger:** Recurrence — Daily at 00:00 (midnight, your timezone)
**Purpose:** Set today's challenge to Active status

### Logic

1. **Get today's date** — formatDateTime(utcNow(), 'yyyy-MM-dd')
2. **Get items from DailyChallenges** where ChallengeDate = today AND PublishStatus = 'Scheduled'
3. **For each:** Update item, set PublishStatus = 'Active'
4. **Also archive yesterday's challenges:** Get items where ChallengeDate = yesterday AND PublishStatus = 'Active', update to 'Archived'

---

## Flow 4: SuspiciousSubmissionAlert (optional)

**Trigger:** SharePoint — When an item is created (Submissions list)
**Condition:** ValidationStatus = 'Suspicious'
**Action:** Send an email to admin with submission details

---

## Import / Export

Power Automate does not have a simple portable JSON format for flows without premium connectors on the export path.

**To create these flows:**
1. Go to make.powerautomate.com
2. Create → Automated cloud flow (for OnNewQueueItem) or Scheduled cloud flow (for rebuild/activation)
3. Build each step using the logic above
4. Ensure connection references point to the TeamsGames-Data SharePoint site
5. Share the flow with the site's Owners group so it runs with appropriate permissions

**Connection requirements:**
- SharePoint connector (standard — included in M365 seeded licence)
- Office 365 Users connector (standard — included in M365 seeded licence)
- Office 365 Outlook connector (standard — for alert email, optional)
