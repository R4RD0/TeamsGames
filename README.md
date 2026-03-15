# TeamsGames

Daily games for Microsoft Teams — built on SPFx, SharePoint Lists, and Power Automate. Zero additional licensing cost on M365 E3/E5.

## What's here

| Path | Purpose |
|------|---------|
| `docs/architecture.md` | Full architecture design, data model, permission model, risks |
| `src/webparts/dailyGame/` | SPFx web part — Wordle game, leaderboard, stats, how-to-play |
| `provisioning/Provision-SharePoint.ps1` | One-shot provisioning — site, lists, columns, indexes, permissions, AddOnly level, seed data |
| `provisioning/New-AppCertificate.ps1` | Generates the Entra ID app cert (.pfx + .cer) for app-only auth |
| `flows/` | Power Automate flow schemas + build guide |
| `teams-app/manifest.json` | Teams app manifest |
| `config/` | SPFx build configuration |

## Deployment checklist

### 1. Entra ID app registration (once per tenant)

1. Register an app in Entra ID
2. Add API permission: **SharePoint → Application → Sites.FullControl.All** — grant admin consent
3. Run `provisioning/New-AppCertificate.ps1` to generate a cert
4. Upload the generated `teamsgames-app.cer` to the app registration under **Certificates & secrets**

### 2. Provision SharePoint

```powershell
.\provisioning\Provision-SharePoint.ps1 `
    -TenantUrl  "https://contoso.sharepoint.com" `
    -AdminUrl   "https://contoso-admin.sharepoint.com" `
    -ClientId   "<app-client-id>" `
    -Thumbprint "<cert-thumbprint>" `
    -Owner      "admin@contoso.onmicrosoft.com"
```

This creates:
- SharePoint site `https://contoso.sharepoint.com/sites/TeamsGamesData`
- All 6 lists with columns, indexes, and permissions
- Custom **AddOnly** permission level on SubmissionQueue (no read-back)
- Submissions list locked (no user access)
- AnswerHash removed from DailyChallenges default view
- Wordle game seeded in Games list

### 3. Add daily challenges

Create rows in the `DailyChallenges` list:
- `Title` = `wordle-YYYYMMDD`
- `ChallengeDate` = the date
- `Seed` = word index (used by client for determinism)
- `AnswerHash` = SHA-256 of answer + salt
- `PublishStatus` = `Scheduled`

The `DailyChallengeActivation` flow will flip `Scheduled → Active` at midnight.

### 4. Build Power Automate flows

See [flows/README.md](flows/README.md) — build 3 flows manually in make.powerautomate.com (standard connectors only):

| Flow | Trigger | Purpose |
|------|---------|---------|
| OnNewQueueItem | SP item created (SubmissionQueue) | Validate + process submissions |
| DailyLeaderboardRebuild | Recurrence 23:58 | Rank today's submissions |
| DailyChallengeActivation | Recurrence 00:00 | Flip today's challenge to Active |

### 5. Build and deploy SPFx

```bash
npm install
gulp bundle --ship
gulp package-solution --ship
```

Upload `sharepoint/solution/teams-games.sppkg` to App Catalog → enable for all sites → sync to Teams.

---

## Stack

- **Frontend**: SPFx 1.19 web part (React 17), SharePoint-hosted
- **Data**: SharePoint Lists (6 lists)
- **Submission security**: AddOnly SubmissionQueue → Power Automate validation → locked Submissions list
- **Auth**: M365 / Teams user context (no extra setup), app-only provisioning via Entra ID cert
- **Connectors**: SharePoint + Office 365 Users (both standard, no premium)

See [docs/architecture.md](docs/architecture.md) for full design decisions.
