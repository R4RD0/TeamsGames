# Teams App Package

## Contents
- `manifest.json` — Teams app manifest (update domain placeholders before packaging)
- `color.png` — 192×192 colour icon (add before packaging)
- `outline.png` — 32×32 transparent outline icon (add before packaging)

## Before packaging

1. Replace `{teamSiteDomain}` with your SharePoint tenant domain, e.g. `contoso.sharepoint.com`
2. Replace `{teamSitePath}` with the relative path to your TeamsGames-Data site, e.g. `/sites/TeamGamesData`
3. Update `developer.name` and URLs
4. Add `color.png` (192×192) and `outline.png` (32×32 transparent)

## Packaging

```powershell
Compress-Archive -Path manifest.json, color.png, outline.png -DestinationPath teams-games.zip
```

## Deployment options

**Option A — via SharePoint App Catalog (recommended)**
1. Upload `.sppkg` to App Catalog
2. Click "Sync to Teams" in App Catalog
3. App appears in Teams Admin Center under Manage Apps

**Option B — manual upload**
1. Teams Admin Center → Manage Apps → Upload
2. Upload `teams-games.zip`
3. Set availability policy

**Option C — sideload for testing**
1. Teams → Apps → Manage your apps → Upload a custom app
2. Upload `teams-games.zip` (requires sideloading enabled in tenant)
