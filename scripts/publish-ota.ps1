param(
  [ValidateSet("prod", "test")]
  [string]$Channel = "prod"
)

$ErrorActionPreference = "Stop"

$RepoOwner = "aditya301200"
$RepoName  = "MotoVault_mobile"
$ApkPath   = "android\app\build\outputs\apk\release\app-release.apk"

if (-not (Test-Path $ApkPath)) {
  throw "APK not found at $ApkPath"
}

$pkg = Get-Content "package.json" -Raw | ConvertFrom-Json
$version = if ($Channel -eq "prod") { $pkg.version } else { if ($pkg.testVersion) { $pkg.testVersion } else { $pkg.version } }
$tagName = if ($Channel -eq "prod") { "v$version" } else { "test-v$version" }
$assetName = "MotoVault-$Channel-$version.apk"
$sizeBytes = (Get-Item $ApkPath).Length

$headers = @{
  Authorization = "Bearer $env:GITHUB_TOKEN"
  Accept        = "application/vnd.github+json"
  "User-Agent"  = "MotoVault-GitLab-CI"
}

# 1. Create GitHub Release (or fetch if tag already exists)
$releaseApi = "https://api.github.com/repos/$RepoOwner/$RepoName/releases"
$release = $null
try {
  $body = @{
    tag_name = $tagName
    name     = "MotoVault $Channel $version"
    body     = "Automated build from GitLab CI ($env:CI_COMMIT_SHORT_SHA)"
  } | ConvertTo-Json
  $release = Invoke-RestMethod -Uri $releaseApi -Method Post -Headers $headers -Body $body -ContentType "application/json"
} catch {
  $release = Invoke-RestMethod -Uri "$releaseApi/tags/$tagName" -Method Get -Headers $headers
}

# 2. Upload APK asset
$uploadUrl = ($release.upload_url -replace "\{\?name,label\}", "") + "?name=$assetName"
$uploadHeaders = $headers.Clone()
$uploadHeaders["Content-Type"] = "application/vnd.android.package-archive"
$asset = Invoke-RestMethod -Uri $uploadUrl -Method Post -Headers $uploadHeaders -InFile $ApkPath
$apkUrl = $asset.browser_download_url

# 3. Fetch, update, and commit mobile-release.json via GitHub Contents API
$manifestApi = "https://api.github.com/repos/$RepoOwner/$RepoName/contents/mobile-release.json"
$manifestResp = Invoke-RestMethod -Uri $manifestApi -Method Get -Headers $headers
$manifestJson = [System.Text.Encoding]::UTF8.GetString([System.Convert]::FromBase64String($manifestResp.content)) | ConvertFrom-Json

$manifestJson.$Channel = @{
  version      = $version
  apkUrl       = $apkUrl
  sizeBytes    = $sizeBytes
  releaseNotes = "Release $version ($env:CI_COMMIT_SHORT_SHA)"
}

$updatedText = $manifestJson | ConvertTo-Json -Depth 5
$encoded = [System.Convert]::ToBase64String([System.Text.Encoding]::UTF8.GetBytes($updatedText))

$commitBody = @{
  message = "Update $Channel OTA manifest to $version [skip ci]"
  content = $encoded
  sha     = $manifestResp.sha
  branch  = "main"
} | ConvertTo-Json

Invoke-RestMethod -Uri $manifestApi -Method Put -Headers $headers -Body $commitBody -ContentType "application/json" | Out-Null
Write-Host "Published $Channel OTA $version ($sizeBytes bytes) -> $apkUrl"