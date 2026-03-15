<#
.SYNOPSIS
    Generates a self-signed certificate for Entra ID app-only authentication.

.DESCRIPTION
    Creates:
      teamsgames-app.pfx  — private key + cert, for use with Provision-SharePoint.ps1
      teamsgames-app.cer  — public key only, upload this to Entra ID

    After running this script:
      1. Go to Entra ID > App registrations > your app > Certificates & secrets
      2. Click "Upload certificate" and select teamsgames-app.cer
      3. Run Provision-SharePoint.ps1 with -CertificatePath and -CertificatePassword

.PARAMETER OutputPath
    Directory to write the certificate files. Defaults to the script directory.

.PARAMETER CertificatePassword
    Password to protect the .pfx file. You will be prompted if not supplied.

.PARAMETER ValidYears
    Number of years the certificate is valid. Defaults to 2.

.EXAMPLE
    .\New-AppCertificate.ps1
    .\New-AppCertificate.ps1 -OutputPath "C:\certs" -ValidYears 1
#>

param(
    [string]$OutputPath = $PSScriptRoot,
    [SecureString]$CertificatePassword,
    [int]$ValidYears = 2
)

if (-not $CertificatePassword) {
    $CertificatePassword = Read-Host -Prompt "Enter a password to protect the .pfx file" -AsSecureString
}

$pfxPath = Join-Path $OutputPath "teamsgames-app.pfx"
$cerPath = Join-Path $OutputPath "teamsgames-app.cer"

Write-Host "Generating self-signed certificate..." -ForegroundColor Yellow

$cert = New-SelfSignedCertificate `
    -Subject "CN=TeamsGames-App" `
    -CertStoreLocation "Cert:\CurrentUser\My" `
    -KeyExportPolicy Exportable `
    -KeySpec Signature `
    -KeyLength 2048 `
    -KeyAlgorithm RSA `
    -HashAlgorithm SHA256 `
    -NotAfter (Get-Date).AddYears($ValidYears)

# Export .pfx (private key — keep this secret)
Export-PfxCertificate -Cert $cert -FilePath $pfxPath -Password $CertificatePassword | Out-Null

# Export .cer (public key only — safe to upload to Entra ID)
Export-Certificate -Cert $cert -FilePath $cerPath -Type CERT | Out-Null

Write-Host ""
Write-Host "Certificate files written:" -ForegroundColor Green
Write-Host "  PFX (private): $pfxPath" -ForegroundColor White
Write-Host "  CER (public):  $cerPath" -ForegroundColor White
Write-Host ""
Write-Host "Thumbprint: $($cert.Thumbprint)" -ForegroundColor Cyan
Write-Host "Expires:    $($cert.NotAfter.ToString('yyyy-MM-dd'))" -ForegroundColor Cyan
Write-Host ""
Write-Host "Next steps:" -ForegroundColor Yellow
Write-Host "  1. Upload teamsgames-app.cer to Entra ID > App registrations > your app > Certificates & secrets"
Write-Host "  2. Run provisioning:"
Write-Host "       .\Provision-SharePoint.ps1 `` "
Write-Host "           -TenantUrl 'https://contoso.sharepoint.com' ``"
Write-Host "           -AdminUrl  'https://contoso-admin.sharepoint.com' ``"
Write-Host "           -ClientId  '<your-app-client-id>' ``"
Write-Host "           -CertificatePath '$pfxPath' ``"
Write-Host "           -CertificatePassword (Read-Host -AsSecureString 'Cert password') ``"
Write-Host "           -Owner 'admin@contoso.onmicrosoft.com'"
Write-Host ""
Write-Host "  Or use the thumbprint (cert is already in your user store):"
Write-Host "       .\Provision-SharePoint.ps1 `` "
Write-Host "           -TenantUrl 'https://contoso.sharepoint.com' ``"
Write-Host "           -AdminUrl  'https://contoso-admin.sharepoint.com' ``"
Write-Host "           -ClientId  '<your-app-client-id>' ``"
Write-Host "           -Thumbprint '$($cert.Thumbprint)' ``"
Write-Host "           -Owner 'admin@contoso.onmicrosoft.com'"
