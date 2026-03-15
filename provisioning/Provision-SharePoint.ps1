<#
.SYNOPSIS
    Provisions the TeamsGames SharePoint site, lists, columns, and permissions.

.DESCRIPTION
    Run this once during initial deployment. Requires PnP.PowerShell module.
    Install: Install-Module PnP.PowerShell

.PARAMETER TenantUrl
    Your SharePoint tenant root URL, e.g. https://contoso.sharepoint.com

.PARAMETER AdminUrl
    Your SharePoint Admin Center URL, e.g. https://contoso-admin.sharepoint.com

.EXAMPLE
    .\Provision-SharePoint.ps1 -TenantUrl "https://contoso.sharepoint.com" -AdminUrl "https://contoso-admin.sharepoint.com"
#>

param(
    [Parameter(Mandatory=$true)]
    [string]$TenantUrl,

    [Parameter(Mandatory=$true)]
    [string]$AdminUrl,

    [string]$SiteAlias = "TeamsGamesData",
    [string]$SiteTitle = "TeamsGames Data"
)

$ErrorActionPreference = "Stop"
$SiteUrl = "$TenantUrl/sites/$SiteAlias"

Write-Host "=== TeamsGames SharePoint Provisioning ===" -ForegroundColor Cyan
Write-Host "Site URL : $SiteUrl"

# Connect to admin
Write-Host "`n[1/8] Connecting to SharePoint Admin..." -ForegroundColor Yellow
Connect-PnPOnline -Url $AdminUrl -Interactive

# Create site
Write-Host "[2/8] Creating site collection..." -ForegroundColor Yellow
$existingSite = Get-PnPTenantSite -Url $SiteUrl -ErrorAction SilentlyContinue
if ($null -eq $existingSite) {
    New-PnPSite -Type TeamSiteWithoutMicrosoft365Group `
        -Title $SiteTitle `
        -Url $SiteUrl `
        -Owner (Get-PnPProperty -ClientObject (Get-PnPContext).Web -Property CurrentUser).LoginName `
        -TimeZone 2
    Write-Host "  Site created." -ForegroundColor Green
} else {
    Write-Host "  Site already exists, skipping creation." -ForegroundColor Gray
}

# Connect to the new site
Connect-PnPOnline -Url $SiteUrl -Interactive

# -------------------------------------------------------
# [3/8] Create Lists
# -------------------------------------------------------
Write-Host "[3/8] Creating lists..." -ForegroundColor Yellow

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
        $field = Get-PnPField -List $ListName -Identity $FieldName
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
try {
    $view = Get-PnPView -List "DailyChallenges" -Identity "All Items"
    $viewFields = $view.ViewFields
    if ($viewFields -contains "AnswerHash") {
        $viewFields.Remove("AnswerHash")
        Set-PnPView -List "DailyChallenges" -Identity "All Items" -Fields $viewFields | Out-Null
        Write-Host "  Removed AnswerHash from default view." -ForegroundColor Green
    }
} catch {
    Write-Host "  Warning: could not remove AnswerHash from view. Do this manually." -ForegroundColor Yellow
}

# -------------------------------------------------------
# [7/8] Set list permissions
# -------------------------------------------------------
Write-Host "[7/8] Configuring list permissions..." -ForegroundColor Yellow

# Get the Everyone except external users group
$everyoneGroup = "Everyone except external users"

# Create AddOnly permission level
$web = Get-PnPWeb
$ctx = Get-PnPContext

Write-Host "  Breaking inheritance on Submissions list (no user access)..." -ForegroundColor Yellow
Set-PnPList -Identity "Submissions" -BreakRoleInheritance $true -CopyRoleAssignments $false | Out-Null
Write-Host "  Submissions list locked down." -ForegroundColor Green

Write-Host "  Breaking inheritance on SubmissionQueue list..." -ForegroundColor Yellow
Set-PnPList -Identity "SubmissionQueue" -BreakRoleInheritance $true -CopyRoleAssignments $false | Out-Null

# Grant Contribute to site owners on SubmissionQueue (flow runs as site owner / app identity)
$ownersGroup = Get-PnPGroup -AssociatedOwnerGroup
Set-PnPListPermission -Identity "SubmissionQueue" -Group $ownersGroup -AddRole "Full Control" | Out-Null

# Grant AddOnly on SubmissionQueue to everyone
# Note: SharePoint built-in "Contribute" allows read - we need a custom level
# Using "Contribute" here as a starting point; replace with custom AddOnly level
# to prevent read-back. See docs/architecture.md for custom permission level setup.
Set-PnPListPermission -Identity "SubmissionQueue" -User $everyoneGroup -AddRole "Contribute" | Out-Null
Write-Host "  SubmissionQueue: Everyone=Contribute (upgrade to AddOnly custom level - see architecture.md)" -ForegroundColor Yellow

# -------------------------------------------------------
# [8/8] Seed initial data
# -------------------------------------------------------
Write-Host "[8/8] Seeding initial data..." -ForegroundColor Yellow

# Add Wordle game entry
$existingGame = Get-PnPListItem -List "Games" -Query "<View><Query><Where><Eq><FieldRef Name='Title'/><Value Type='Text'>wordle</Value></Eq></Where></Query></View>"
if ($existingGame.Count -eq 0) {
    Add-PnPListItem -List "Games" -Values @{
        Title = "wordle"
        GameName = "Daily Word"
        Description = "Guess the 5-letter word in 6 attempts. Letters change colour to show how close you are."
        IsActive = $true
        ScoringType = "attempts"
        SortDirection = "lower_better"
        CreatedDate = [DateTime]::Now
    } | Out-Null
    Write-Host "  Added Wordle game entry." -ForegroundColor Green
}

Write-Host "`n=== Provisioning complete ===" -ForegroundColor Cyan
Write-Host "Next steps:" -ForegroundColor White
Write-Host "  1. Create custom 'AddOnly' permission level on this site (see architecture.md)" -ForegroundColor White
Write-Host "  2. Apply AddOnly level to Everyone on SubmissionQueue (replacing Contribute)" -ForegroundColor White
Write-Host "  3. Add daily challenge entries to DailyChallenges list" -ForegroundColor White
Write-Host "  4. Import Power Automate flows from /flows folder" -ForegroundColor White
Write-Host "  5. Run: gulp bundle --ship  then  gulp package-solution --ship" -ForegroundColor White
Write-Host "  6. Upload .sppkg to App Catalog" -ForegroundColor White
Write-Host ""
Write-Host "Site URL: $SiteUrl" -ForegroundColor Cyan
