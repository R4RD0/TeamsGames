# TeamsGames

Daily games for Microsoft Teams — built on SPFx, SharePoint Lists, and Power Automate. Zero additional licensing cost on M365 E3/E5.

## What's here

| Path | Purpose |
|------|---------|
| `docs/architecture.md` | Full architecture design, data model, permission model, risks |
| `src/webparts/dailyGame/` | SPFx web part — Wordle game, leaderboard, stats, how-to-play |
| `provisioning/Provision-SharePoint.ps1` | PnP PowerShell script — creates site, lists, columns, permissions |
| `flows/` | Power Automate flow schemas + build guide |
| `teams-app/manifest.json` | Teams app manifest |
| `config/` | SPFx build configuration |

## Quick start

1. **Provision SharePoint** — run `provisioning/Provision-SharePoint.ps1`
2. **Add daily challenges** — create rows in the `DailyChallenges` list (seed = word index, PublishStatus = Scheduled)
3. **Build Power Automate flows** — follow `flows/README.md`
4. **Build SPFx** — `npm install && gulp bundle --ship && gulp package-solution --ship`
5. **Deploy** — upload `sharepoint/solution/teams-games.sppkg` to App Catalog, sync to Teams

## Stack

- **Frontend**: SPFx 1.19 web part (React 17), SharePoint-hosted
- **Data**: SharePoint Lists (6 lists)
- **Submission security**: Add-only SubmissionQueue list → Power Automate validation → locked Submissions list
- **Auth**: M365 / Teams user context (no extra setup)
- **Connectors**: SharePoint + Office 365 Users (both standard, no premium)

See [docs/architecture.md](docs/architecture.md) for full design decisions.
