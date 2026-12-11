#!/usr/bin/env pwsh
# ============================================================
# Build a clean source zip for Netlify Drop.
#
# The working tree is ~1.2 GB because of node_modules and build output. Netlify
# Drop uploads from the browser, works best under 50 MB, and can stall on files
# over 10 MB, so this copies only source into a staging folder and zips that.
#
# Excluded: node_modules, .next, .next-dev, dist, .git, .cache, logs and every
# .env file (secrets never leave this machine).
#
# Usage (from the repository root):
#   pwsh scripts/package-source.ps1
#   pwsh scripts/package-source.ps1 -Out C:\Users\me\Desktop\site.zip
# ============================================================

param(
  [string]$Out = (Join-Path (Get-Location) "pg-interview-source.zip"),
  [string]$Stage = (Join-Path ([System.IO.Path]::GetTempPath()) "pg-interview-netlify")
)

$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot

function Copy-Clean([string]$name) {
  $src = Join-Path $root $name
  if (-not (Test-Path -LiteralPath $src)) { return }

  $dst = Join-Path $Stage $name
  New-Item -ItemType Directory -Path $dst -Force | Out-Null

  $roboArgs = @($src, $dst, "/E", "/NFL", "/NDL", "/NJH", "/NJS", "/NP")
  $excludeDirs = @(
    (Join-Path $src "node_modules"),
    (Join-Path $src ".next"),
    (Join-Path $src ".next-dev"),
    (Join-Path $src ".git"),
    (Join-Path $src "dist"),
    (Join-Path $src ".cache"),
    (Join-Path $src ".turbo")
  ) | Where-Object { Test-Path -LiteralPath $_ }
  # Local student accounts (hashed passwords) must never be shipped, even
  # though the folder is git-ignored.
  if ($name -eq "backend") {
    $accountData = Join-Path $src "data"
    if (Test-Path -LiteralPath $accountData) { $excludeDirs += $accountData }
    $secrets = Join-Path $src "secrets"
    if (Test-Path -LiteralPath $secrets) { $excludeDirs += $secrets }
  }
  if ($excludeDirs.Count -gt 0) {
    $roboArgs += "/XD"
    $roboArgs += $excludeDirs
  }
  $roboArgs += "/XF"
  $roboArgs += @(
    "*.log", ".env", ".env.local", ".env.*.local", "*.tsbuildinfo",
    "*service-account*.json", "*credentials*.json"
  )

  & robocopy @roboArgs | Out-Null
  if ($LASTEXITCODE -ge 8) { throw "robocopy failed for $name (exit $LASTEXITCODE)" }
}

if (Test-Path -LiteralPath $Stage) { Remove-Item -LiteralPath $Stage -Recurse -Force }
New-Item -ItemType Directory -Path $Stage -Force | Out-Null

foreach ($name in @("frontend", "backend", "scripts", "docs")) { Copy-Clean $name }
foreach ($file in @("netlify.toml", "render.yaml", "package.json", "README.md", ".gitignore")) {
  $path = Join-Path $root $file
  if (Test-Path -LiteralPath $path) { Copy-Item -LiteralPath $path -Destination $Stage -Force }
}
if (Test-Path -LiteralPath (Join-Path $root ".github")) { Copy-Clean ".github" }

if (Test-Path -LiteralPath $Out) { Remove-Item -LiteralPath $Out -Force }

# Compress-Archive writes backslashes on Windows. A zip with mixed separators can
# extract into files literally named "frontend\app\..." on Linux, so write the
# archive explicitly with forward slashes.
Add-Type -AssemblyName System.IO.Compression
Add-Type -AssemblyName System.IO.Compression.FileSystem
$stageFull = (Resolve-Path -LiteralPath $Stage).Path
$archive = [System.IO.Compression.ZipFile]::Open($Out, [System.IO.Compression.ZipArchiveMode]::Create)
try {
  Get-ChildItem -LiteralPath $Stage -Recurse -File -Force | ForEach-Object {
    $relative = $_.FullName.Substring($stageFull.Length).TrimStart('\', '/')
    $entryName = $relative -replace '\\', '/'
    [System.IO.Compression.ZipFileExtensions]::CreateEntryFromFile(
      $archive, $_.FullName, $entryName, [System.IO.Compression.CompressionLevel]::Optimal
    ) | Out-Null
  }
} finally {
  $archive.Dispose()
}

$mb = (Get-Item -LiteralPath $Out).Length / 1MB
Write-Host ("Wrote {0} ({1:N1} MB)" -f $Out, $mb)
Write-Host "Source zip only: Netlify Drop must run the build (sign in) or use Git/CLI."
