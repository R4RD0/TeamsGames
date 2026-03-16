<#
.SYNOPSIS
    Seeds the DailyChallenges SharePoint list with daily Wordle challenges.

.DESCRIPTION
    Creates one DailyChallenges entry per day for the specified date range.
    Each entry uses a word from the built-in word list (indexed by seed number).
    The AnswerHash is SHA-256 of the word + salt — the Power Automate flow uses
    this to validate submissions server-side without exposing the answer to the client.

    Run after Provision-SharePoint.ps1. Safe to re-run — skips existing dates.

.PARAMETER TenantUrl
    Your SharePoint tenant root URL.

.PARAMETER ClientId
    Entra ID app registration client ID.

.PARAMETER Thumbprint
    Certificate thumbprint (preferred) — must be installed in current user cert store.

.PARAMETER CertificatePath
    Path to .pfx file. Use instead of -Thumbprint if cert not in store.

.PARAMETER CertificatePassword
    Password for .pfx file.

.PARAMETER Salt
    Secret salt used in AnswerHash computation. Keep this consistent across runs.
    Default: 'teamsgames-salt-change-me' — CHANGE THIS before going live.

.PARAMETER StartDate
    First date to seed. Defaults to today.

.PARAMETER Days
    Number of days to seed. Defaults to 30.

.PARAMETER SeedOffset
    Starting word index. Increment this when continuing from a previous seed run
    to avoid repeating words. Defaults to 0.

.PARAMETER SiteAlias
    SharePoint site alias. Defaults to 'TeamsGamesData'.

.EXAMPLE
    .\Seed-DailyChallenges.ps1 `
        -TenantUrl   "https://contoso.sharepoint.com" `
        -ClientId    "00000000-0000-0000-0000-000000000000" `
        -Thumbprint  "ABC123..." `
        -Salt        "your-secret-salt-here" `
        -Days        30

.EXAMPLE
    # Seed the next 30 days starting from word index 30 (continuing from a previous run)
    .\Seed-DailyChallenges.ps1 `
        -TenantUrl   "https://contoso.sharepoint.com" `
        -ClientId    "00000000-0000-0000-0000-000000000000" `
        -Thumbprint  "ABC123..." `
        -Salt        "your-secret-salt-here" `
        -StartDate   (Get-Date).AddDays(30) `
        -SeedOffset  30
#>

param(
    [Parameter(Mandatory=$true)]
    [string]$TenantUrl,

    [Parameter(Mandatory=$true)]
    [string]$ClientId,

    [Parameter(Mandatory=$false)]
    [string]$Tenant,

    [Parameter(Mandatory=$false, ParameterSetName="Thumbprint")]
    [string]$Thumbprint,

    [Parameter(Mandatory=$false, ParameterSetName="PfxFile")]
    [string]$CertificatePath,

    [Parameter(Mandatory=$false, ParameterSetName="PfxFile")]
    [SecureString]$CertificatePassword,

    [string]$Salt = "teamsgames-salt-change-me",

    [DateTime]$StartDate = (Get-Date),

    [int]$Days = 30,

    [int]$SeedOffset = 0,

    [string]$SiteAlias = "TeamsGamesData",

    [string]$GameId = "wordle"
)

$ErrorActionPreference = "Stop"

# Derive tenant domain
$ResolvedTenant = if (-not [string]::IsNullOrWhiteSpace($Tenant)) {
    $Tenant
} else {
    $hostName = ([Uri]$TenantUrl).Host
    if ($hostName -match '^([^.]+)\.sharepoint\.com$') { "$($Matches[1]).onmicrosoft.com" }
    else { throw "Cannot derive tenant domain. Supply -Tenant." }
}

$SiteUrl = "$TenantUrl/sites/$SiteAlias"

# Certificate connection params
$connectParams = @{ ClientId = $ClientId; Tenant = $ResolvedTenant }
if ($PSCmdlet.ParameterSetName -eq "Thumbprint") {
    $connectParams["Thumbprint"] = $Thumbprint
} else {
    $connectParams["CertificatePath"] = $CertificatePath
    if ($CertificatePassword) { $connectParams["CertificatePassword"] = $CertificatePassword }
}

# Word list — must match the list in WordleGame.tsx
$WordList = @(
    'ABOUT','ABOVE','ABUSE','ACTOR','ACUTE','ADMIT','ADOPT','ADULT','AFTER','AGAIN',
    'AGENT','AGREE','AHEAD','ALARM','ALBUM','ALERT','ALIKE','ALIGN','ALIVE','ALLEY',
    'ALLOW','ALONE','ALONG','ALTER','ANGEL','ANGLE','ANGRY','ANIME','ANNEX','ANTIC',
    'ANVIL','APART','APPLE','APPLY','APRIL','ARENA','ARGUE','ARISE','ARMOR','ARRAY',
    'ARROW','ASIDE','ASSET','ATTIC','AUDIT','AVOID','AWAKE','AWARD','AWARE','AWFUL',
    'BAKER','BASIC','BATCH','BEGIN','BEING','BELOW','BENCH','BLIND','BLOCK','BLOOM',
    'BLOWN','BOARD','BOOST','BOOTH','BOUND','BRAIN','BRAND','BRAVE','BREAK','BREED',
    'BRICK','BRIDE','BRIEF','BRING','BROAD','BROOK','BROWN','BUILD','BUILT','BUNCH',
    'BURST','BUYER','CABIN','CABLE','CANDY','CARRY','CATCH','CAUSE','CEDAR','CHAIN',
    'CHAIR','CHALK','CHAOS','CHARM','CHART','CHASE','CHEAP','CHECK','CHEER','CHEST',
    'CHIEF','CHILD','CHINA','CHOIR','CHORD','CLAIM','CLASH','CLASS','CLEAN','CLEAR',
    'CLERK','CLICK','CLIFF','CLIMB','CLING','CLOCK','CLOSE','CLOTH','CLOUD','CLOWN',
    'COACH','COAST','COMBO','COMET','COMIC','COMMA','CONCH','CORAL','COULD','COURT',
    'CRAFT','CRANE','CRASH','CRAZY','CREAM','CREEK','CRISP','CROSS','CROWD','CROWN',
    'CRUSH','CRUST','CRYPT','CURVE','CYCLE','DAILY','DANCE','DANDY','DEBUT','DECAY'
)

function Get-AnswerHash([string]$Word, [string]$HashSalt) {
    $sha256 = [System.Security.Cryptography.SHA256]::Create()
    $bytes  = [System.Text.Encoding]::UTF8.GetBytes("$Word$HashSalt")
    $hash   = [System.BitConverter]::ToString($sha256.ComputeHash($bytes)).Replace("-", "").ToLower()
    $sha256.Dispose()
    return $hash
}

Write-Host "=== TeamsGames DailyChallenges Seeder ===" -ForegroundColor Cyan
Write-Host "Site    : $SiteUrl"
Write-Host "Game    : $GameId"
Write-Host "Start   : $($StartDate.ToString('yyyy-MM-dd'))"
Write-Host "Days    : $Days"
Write-Host "Offset  : $SeedOffset (word list index start)"
if ($Salt -eq "teamsgames-salt-change-me") {
    Write-Host "WARNING : Using default salt — change before going live!" -ForegroundColor Red
}

Write-Host "`nConnecting..." -ForegroundColor Yellow
Connect-PnPOnline -Url $SiteUrl @connectParams

$created = 0
$skipped = 0

for ($i = 0; $i -lt $Days; $i++) {
    $date        = $StartDate.AddDays($i)
    $dateStr     = $date.ToString("yyyy-MM-dd")
    $seedIndex   = ($SeedOffset + $i) % $WordList.Count
    $word        = $WordList[$seedIndex]
    $title       = "$GameId-$($date.ToString('yyyyMMdd'))"
    $answerHash  = Get-AnswerHash -Word $word -HashSalt $Salt

    # Check if already exists
    $existing = Get-PnPListItem -List "DailyChallenges" `
        -Query "<View><Query><Where><Eq><FieldRef Name='Title'/><Value Type='Text'>$title</Value></Eq></Where></Query></View>"

    if ($existing -and $existing.Count -gt 0) {
        Write-Host "  SKIP  $dateStr  ($title)" -ForegroundColor DarkGray
        $skipped++
        continue
    }

    Add-PnPListItem -List "DailyChallenges" -Values @{
        Title             = $title
        GameId            = $GameId
        ChallengeDate     = $date
        Seed              = "$seedIndex"
        PuzzleDefinition  = '{"wordLength":5}'
        AnswerHash        = $answerHash
        ValidationData    = '{"minDurationSeconds":5}'
        MaxAttempts       = 6
        PublishStatus     = "Scheduled"
        PuzzleVersion     = "1.0"
        IsActive          = $false
    } | Out-Null

    Write-Host "  CREATE $dateStr  word[$seedIndex]=$word  hash=$($answerHash.Substring(0,12))..." -ForegroundColor Green
    $created++
}

Write-Host "`nDone: $created created, $skipped skipped." -ForegroundColor Cyan
Write-Host "The DailyChallengeActivation flow will set PublishStatus=Active at 00:01 each day." -ForegroundColor White
