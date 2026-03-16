<#
.SYNOPSIS
    Provisions the TeamsGames SharePoint site, lists, columns, and permissions.

.DESCRIPTION
    Run this once during initial deployment. Requires PnP.PowerShell module.
    Install: Install-Module PnP.PowerShell

    Authentication uses Entra ID certificate-based app-only auth.
    Run New-AppCertificate.ps1 first to generate the certificate, then upload
    the .cer file to your Entra ID app registration under Certificates & secrets.

.PARAMETER TenantUrl
    Your SharePoint tenant root URL, e.g. https://contoso.sharepoint.com

.PARAMETER AdminUrl
    Your SharePoint Admin Center URL, e.g. https://contoso-admin.sharepoint.com

.PARAMETER ClientId
    The Entra ID app registration client ID (application ID).

.PARAMETER Tenant
    Your tenant domain or ID, e.g. contoso.onmicrosoft.com.
    If omitted, derived from TenantUrl.

.PARAMETER CertificatePath
    Path to the .pfx certificate file. Use with -CertificatePassword if the file is password-protected.
    Mutually exclusive with -Thumbprint.

.PARAMETER CertificatePassword
    Password for the .pfx file, as a SecureString. Only used with -CertificatePath.

.PARAMETER Thumbprint
    Thumbprint of a certificate already installed in the current user's certificate store.
    Mutually exclusive with -CertificatePath.

.PARAMETER Owner
    UPN of the site collection owner, e.g. admin@contoso.onmicrosoft.com.

.EXAMPLE
    .\Provision-SharePoint.ps1 `
        -TenantUrl "https://contoso.sharepoint.com" `
        -AdminUrl "https://contoso-admin.sharepoint.com" `
        -ClientId "00000000-0000-0000-0000-000000000000" `
        -CertificatePath ".\teamsgames-app.pfx" `
        -CertificatePassword (Read-Host -AsSecureString "Cert password") `
        -Owner "admin@contoso.onmicrosoft.com"

.EXAMPLE
    .\Provision-SharePoint.ps1 `
        -TenantUrl "https://contoso.sharepoint.com" `
        -AdminUrl "https://contoso-admin.sharepoint.com" `
        -ClientId "00000000-0000-0000-0000-000000000000" `
        -Thumbprint "ABC123DEF456..." `
        -Owner "admin@contoso.onmicrosoft.com"
#>

param(
    [Parameter(Mandatory=$true)]
    [string]$TenantUrl,

    [Parameter(Mandatory=$true)]
    [string]$AdminUrl,

    [Parameter(Mandatory=$true)]
    [string]$ClientId,

    [Parameter(Mandatory=$false)]
    [string]$Tenant,

    [Parameter(Mandatory=$true)]
    [string]$Owner,

    [Parameter(Mandatory=$false, ParameterSetName="PfxFile")]
    [string]$CertificatePath,

    [Parameter(Mandatory=$false, ParameterSetName="PfxFile")]
    [SecureString]$CertificatePassword,

    [Parameter(Mandatory=$false, ParameterSetName="Thumbprint")]
    [string]$Thumbprint,

    [string]$SiteAlias = "TeamsGamesData",
    [string]$SiteTitle = "TeamsGames Data"
)

$ErrorActionPreference = "Stop"
$SiteUrl = "$TenantUrl/sites/$SiteAlias"

# Derive tenant domain from URL if not supplied
$ResolvedTenant = if (-not [string]::IsNullOrWhiteSpace($Tenant)) {
    $Tenant
} else {
    $hostName = ([Uri]$TenantUrl).Host
    if ($hostName -match '^([^.]+)\.sharepoint\.com$') { "$($Matches[1]).onmicrosoft.com" }
    else { throw "Cannot derive tenant domain from '$TenantUrl'. Please supply -Tenant explicitly." }
}

# Build the shared Connect-PnPOnline parameter splat
$connectParams = @{
    ClientId = $ClientId
    Tenant   = $ResolvedTenant
}
if ($PSCmdlet.ParameterSetName -eq "Thumbprint") {
    $connectParams["Thumbprint"] = $Thumbprint
} else {
    $connectParams["CertificatePath"] = $CertificatePath
    if ($CertificatePassword) { $connectParams["CertificatePassword"] = $CertificatePassword }
}

Write-Host "=== TeamsGames SharePoint Provisioning ===" -ForegroundColor Cyan
Write-Host "Site URL : $SiteUrl"
Write-Host "Tenant   : $ResolvedTenant"

# -------------------------------------------------------
# [1/8] Connect to admin
# -------------------------------------------------------
Write-Host "`n[1/8] Connecting to SharePoint Admin..." -ForegroundColor Yellow
Connect-PnPOnline -Url $AdminUrl @connectParams

# -------------------------------------------------------
# [2/8] Create site collection
# -------------------------------------------------------
Write-Host "[2/8] Creating site collection..." -ForegroundColor Yellow
$existingSite = Get-PnPTenantSite -Url $SiteUrl -ErrorAction SilentlyContinue
if ($null -eq $existingSite) {
    New-PnPTenantSite `
        -Title $SiteTitle `
        -Url $SiteUrl `
        -Owner $Owner `
        -Template "STS#3" `
        -TimeZone 2 | Out-Null
    Write-Host "  Site creation requested." -ForegroundColor Green

    for ($attempt = 1; $attempt -le 30; $attempt++) {
        Start-Sleep -Seconds 10
        $existingSite = Get-PnPTenantSite -Url $SiteUrl -ErrorAction SilentlyContinue
        if ($null -ne $existingSite) {
            Write-Host "  Site ready." -ForegroundColor Green
            break
        }
        Write-Host "  Waiting for site... ($attempt/30)" -ForegroundColor DarkGray
    }

    if ($null -eq $existingSite) {
        throw "Site creation was requested but $SiteUrl did not appear in the tenant within 5 minutes."
    }
} else {
    Write-Host "  Site already exists, skipping creation." -ForegroundColor Gray
}

# -------------------------------------------------------
# [3/8] Create Lists
# -------------------------------------------------------
Write-Host "[3/8] Creating lists..." -ForegroundColor Yellow
Connect-PnPOnline -Url $SiteUrl @connectParams

function Ensure-List($Title, $Template = "GenericList") {
    $list = Get-PnPList -Identity $Title -ErrorAction SilentlyContinue
    if ($null -eq $list) {
        $list = New-PnPList -Title $Title -Template $Template -OnQuickLaunch:$false
        Write-Host "  Created list: $Title" -ForegroundColor Green
    } else {
        Write-Host "  List exists: $Title" -ForegroundColor Gray
    }
    return $list
}

Ensure-List "Games"
Ensure-List "DailyChallenges"
Ensure-List "SubmissionQueue"
Ensure-List "Submissions"
Ensure-List "LeaderboardSnapshots"
Ensure-List "Streaks"

# -------------------------------------------------------
# [4/8] Add columns
# -------------------------------------------------------
Write-Host "[4/8] Adding list columns..." -ForegroundColor Yellow

function Add-FieldIfMissing($ListName, $FieldName, $FieldType, $ExtraParams = @{}) {
    $existing = Get-PnPField -List $ListName -Identity $FieldName -ErrorAction SilentlyContinue
    if ($null -eq $existing) {
        $params = @{ List = $ListName; DisplayName = $FieldName; InternalName = $FieldName; Type = $FieldType; AddToDefaultView = $true }
        $params += $ExtraParams
        Add-PnPField @params | Out-Null
        Write-Host "  Added $ListName.$FieldName" -ForegroundColor Green
    }
}

# Games
Add-FieldIfMissing "Games" "GameName" "Text"
Add-FieldIfMissing "Games" "Description" "Note"
Add-FieldIfMissing "Games" "IsActive" "Boolean"
Add-FieldIfMissing "Games" "ScoringType" "Choice" @{ Choices = @("attempts","time","points") }
Add-FieldIfMissing "Games" "SortDirection" "Choice" @{ Choices = @("lower_better","higher_better") }
Add-FieldIfMissing "Games" "CreatedDate" "DateTime"

# DailyChallenges
Add-FieldIfMissing "DailyChallenges" "GameId" "Text"
Add-FieldIfMissing "DailyChallenges" "ChallengeDate" "DateTime"
Add-FieldIfMissing "DailyChallenges" "Seed" "Text"
Add-FieldIfMissing "DailyChallenges" "PuzzleDefinition" "Note"
Add-FieldIfMissing "DailyChallenges" "AnswerHash" "Text"
Add-FieldIfMissing "DailyChallenges" "ValidationData" "Note"
Add-FieldIfMissing "DailyChallenges" "MaxAttempts" "Number"
Add-FieldIfMissing "DailyChallenges" "PublishStatus" "Choice" @{ Choices = @("Draft","Scheduled","Active","Archived") }
Add-FieldIfMissing "DailyChallenges" "PuzzleVersion" "Text"
Add-FieldIfMissing "DailyChallenges" "IsActive" "Boolean"

# SubmissionQueue
Add-FieldIfMissing "SubmissionQueue" "UserId" "Text"
Add-FieldIfMissing "SubmissionQueue" "GameId" "Text"
Add-FieldIfMissing "SubmissionQueue" "ChallengeId" "Text"
Add-FieldIfMissing "SubmissionQueue" "ChallengeDate" "DateTime"
Add-FieldIfMissing "SubmissionQueue" "Attempts" "Number"
Add-FieldIfMissing "SubmissionQueue" "DurationSeconds" "Number"
Add-FieldIfMissing "SubmissionQueue" "ResultPayload" "Note"
Add-FieldIfMissing "SubmissionQueue" "ClientVersion" "Text"
Add-FieldIfMissing "SubmissionQueue" "SubmittedAt" "DateTime"

# Submissions
Add-FieldIfMissing "Submissions" "UserId" "Text"
Add-FieldIfMissing "Submissions" "DisplayName" "Text"
Add-FieldIfMissing "Submissions" "Department" "Text"
Add-FieldIfMissing "Submissions" "GameId" "Text"
Add-FieldIfMissing "Submissions" "ChallengeId" "Text"
Add-FieldIfMissing "Submissions" "ChallengeDate" "DateTime"
Add-FieldIfMissing "Submissions" "Attempts" "Number"
Add-FieldIfMissing "Submissions" "DurationSeconds" "Number"
Add-FieldIfMissing "Submissions" "Score" "Number"
Add-FieldIfMissing "Submissions" "ResultPayload" "Note"
Add-FieldIfMissing "Submissions" "ValidationStatus" "Choice" @{ Choices = @("Valid","Rejected","Suspicious") }
Add-FieldIfMissing "Submissions" "RejectionReason" "Text"
Add-FieldIfMissing "Submissions" "UniqueKey" "Text"
Add-FieldIfMissing "Submissions" "ProcessedAt" "DateTime"
Add-FieldIfMissing "Submissions" "SourceQueueItemId" "Number"
Add-FieldIfMissing "Submissions" "ClientVersion" "Text"

# LeaderboardSnapshots
Add-FieldIfMissing "LeaderboardSnapshots" "GameId" "Text"
Add-FieldIfMissing "LeaderboardSnapshots" "ChallengeDate" "DateTime"
Add-FieldIfMissing "LeaderboardSnapshots" "UserId" "Text"
Add-FieldIfMissing "LeaderboardSnapshots" "DisplayName" "Text"
Add-FieldIfMissing "LeaderboardSnapshots" "Department" "Text"
Add-FieldIfMissing "LeaderboardSnapshots" "Rank" "Number"
Add-FieldIfMissing "LeaderboardSnapshots" "Score" "Number"
Add-FieldIfMissing "LeaderboardSnapshots" "Attempts" "Number"
Add-FieldIfMissing "LeaderboardSnapshots" "DurationSeconds" "Number"
Add-FieldIfMissing "LeaderboardSnapshots" "CurrentStreak" "Number"
Add-FieldIfMissing "LeaderboardSnapshots" "CalculatedAt" "DateTime"

# Streaks
Add-FieldIfMissing "Streaks" "UserId" "Text"
Add-FieldIfMissing "Streaks" "GameId" "Text"
Add-FieldIfMissing "Streaks" "DisplayName" "Text"
Add-FieldIfMissing "Streaks" "Department" "Text"
Add-FieldIfMissing "Streaks" "CurrentStreak" "Number"
Add-FieldIfMissing "Streaks" "BestStreak" "Number"
Add-FieldIfMissing "Streaks" "LastCompletedDate" "DateTime"

Write-Host "  All columns added." -ForegroundColor Green

# -------------------------------------------------------
# [5/8] Index key columns for performance
# -------------------------------------------------------
Write-Host "[5/8] Adding column indexes..." -ForegroundColor Yellow

function Add-IndexIfMissing($ListName, $FieldName) {
    try {
        Set-PnPField -List $ListName -Identity $FieldName -Values @{ Indexed = $true } | Out-Null
        Write-Host "  Indexed $ListName.$FieldName" -ForegroundColor Green
    } catch {
        Write-Host "  Could not index $ListName.$FieldName : $_" -ForegroundColor Yellow
    }
}

Add-IndexIfMissing "DailyChallenges" "ChallengeDate"
Add-IndexIfMissing "DailyChallenges" "GameId"
Add-IndexIfMissing "DailyChallenges" "PublishStatus"
Add-IndexIfMissing "Submissions" "UniqueKey"
Add-IndexIfMissing "Submissions" "ChallengeDate"
Add-IndexIfMissing "Submissions" "UserId"
Add-IndexIfMissing "LeaderboardSnapshots" "ChallengeDate"
Add-IndexIfMissing "LeaderboardSnapshots" "GameId"
Add-IndexIfMissing "Streaks" "UserId"

# -------------------------------------------------------
# [6/8] Remove AnswerHash from default DailyChallenges view
# -------------------------------------------------------
Write-Host "[6/8] Securing AnswerHash column..." -ForegroundColor Yellow
$ctx = Get-PnPContext
$view = Get-PnPView -List "DailyChallenges" -Identity "All Items"
$ctx.Load($view.ViewFields)
$ctx.ExecuteQuery()
$currentFields = @($view.ViewFields)
if ($currentFields -contains "AnswerHash") {
    $newFields = $currentFields | Where-Object { $_ -ne "AnswerHash" }
    Set-PnPView -List "DailyChallenges" -Identity "All Items" -Fields $newFields | Out-Null
    Write-Host "  Removed AnswerHash from default view." -ForegroundColor Green
} else {
    Write-Host "  AnswerHash already not in default view." -ForegroundColor Gray
}

# -------------------------------------------------------
# [7/8] Set list permissions
# -------------------------------------------------------
Write-Host "[7/8] Configuring list permissions..." -ForegroundColor Yellow

$everyoneGroup = "Everyone except external users"

Write-Host "  Breaking inheritance on Submissions list (no user access)..." -ForegroundColor Yellow
$submList = Get-PnPList -Identity "Submissions"
$submList.BreakRoleInheritance($false, $false)
Invoke-PnPQuery
Write-Host "  Submissions list locked down." -ForegroundColor Green

Write-Host "  Breaking inheritance on SubmissionQueue list..." -ForegroundColor Yellow
$queueList = Get-PnPList -Identity "SubmissionQueue"
$queueList.BreakRoleInheritance($false, $false)
Invoke-PnPQuery

$ownersGroup = Get-PnPGroup -AssociatedOwnerGroup
Set-PnPListPermission -Identity "SubmissionQueue" -Group $ownersGroup -AddRole "Full Control" | Out-Null

# Create custom AddOnly permission level (add items only — no read/edit/delete)
Write-Host "  Creating AddOnly permission level..." -ForegroundColor Yellow
$existingRole = Get-PnPRoleDefinition -Identity "AddOnly" -ErrorAction SilentlyContinue
if ($null -eq $existingRole) {
    Add-PnPRoleDefinition -RoleName "AddOnly" `
        -Clone "Contribute" `
        -Description "Submit only — can add items but not read, edit or delete" `
        -Exclude ViewListItems, EditListItems, DeleteListItems, ApproveItems, ViewVersions, DeleteVersions, ManagePersonalViews, ManageLists, CreateAlerts, ViewUsageData | Out-Null
    Write-Host "  AddOnly permission level created." -ForegroundColor Green
} else {
    Write-Host "  AddOnly permission level already exists." -ForegroundColor Gray
}

Set-PnPListPermission -Identity "SubmissionQueue" -User $everyoneGroup -AddRole "AddOnly" | Out-Null
Write-Host "  SubmissionQueue: Everyone=AddOnly (submit only, no read-back)." -ForegroundColor Green

# -------------------------------------------------------
# [8/9] Create DailyGame SharePoint page
# -------------------------------------------------------
Write-Host "[8/9] Creating DailyGame.aspx page..." -ForegroundColor Yellow
$webPartId = "d3e4f5a6-b7c8-9012-defa-b12345678902"  # matches DailyGameWebPart.manifest.json
$pageName  = "DailyGame"

$existingPage = Get-PnPPage -Identity "$pageName" -ErrorAction SilentlyContinue
if ($null -eq $existingPage) {
    Add-PnPPage -Name $pageName -Title "Daily Games" -LayoutType SingleWebPartAppPage -CommentsEnabled:$false | Out-Null
    # Add the web part component — only works after the .sppkg has been deployed to the App Catalog.
    # If the component isn't available yet we skip and note it for later.
    try {
        $comp = Get-PnPPageComponent -Page $pageName -ErrorAction SilentlyContinue |
                Where-Object { $_.Id -eq $webPartId }
        if ($null -eq $comp) {
            Add-PnPPageWebPart -Page $pageName -Component $webPartId `
                -WebPartProperties @{ siteUrl = ""; gameId = "wordle" } | Out-Null
        }
    } catch {
        Write-Host "  NOTE: web part not added — deploy the .sppkg first, then add it to DailyGame.aspx." -ForegroundColor Yellow
    }
    Publish-PnPPage -Identity $pageName | Out-Null
    Write-Host "  DailyGame.aspx created and published." -ForegroundColor Green
} else {
    Write-Host "  DailyGame.aspx already exists, skipping." -ForegroundColor Gray
}

# -------------------------------------------------------
# [9/9] Seed initial data
# -------------------------------------------------------
Write-Host "[9/9] Seeding initial data..." -ForegroundColor Yellow

$existingGame = Get-PnPListItem -List "Games" -Query "<View><Query><Where><Eq><FieldRef Name='Title'/><Value Type='Text'>wordle</Value></Eq></Where></Query></View>"
if ($existingGame.Count -eq 0) {
    Add-PnPListItem -List "Games" -Values @{
        Title         = "wordle"
        GameName      = "Daily Word"
        Description   = "Guess the 5-letter word in 6 attempts. Letters change colour to show how close you are."
        IsActive      = $true
        ScoringType   = "attempts"
        SortDirection = "lower_better"
        CreatedDate   = [DateTime]::Now
    } | Out-Null
    Write-Host "  Added Wordle game entry." -ForegroundColor Green
}

Write-Host "`n=== Provisioning complete ===" -ForegroundColor Cyan
Write-Host "Next steps:" -ForegroundColor White
Write-Host "  1. Seed daily challenges: .\Seed-DailyChallenges.ps1 (same params + -Salt 'your-secret-salt')" -ForegroundColor White
Write-Host "  2. Build Power Automate flows (see flows/README.md)" -ForegroundColor White
Write-Host "  3. Run: gulp bundle --ship  then  gulp package-solution --ship" -ForegroundColor White
Write-Host "  4. Upload .sppkg to App Catalog" -ForegroundColor White
Write-Host "  5. Package teams-app/manifest.json as teams-app.zip and upload to Teams Admin Center" -ForegroundColor White
Write-Host ""
Write-Host "Site URL   : $SiteUrl" -ForegroundColor Cyan
Write-Host "Game page  : $SiteUrl/SitePages/DailyGame.aspx" -ForegroundColor Cyan
