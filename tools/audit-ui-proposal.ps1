param(
    [string]$Root = (Resolve-Path "$PSScriptRoot\.." ).Path
)

$ErrorActionPreference = 'Stop'
$htmlFiles = Get-ChildItem -Path $Root -Filter *.html
$requiredCss = 'assets/css/design-tokens.css'
$failed = $false

Write-Output "MyPet UI/UX proposal audit"
Write-Output "Root: $Root"
Write-Output "HTML pages: $($htmlFiles.Count)"

$missingTokens = @()
foreach ($file in $htmlFiles) {
    if ($file.Name -eq 'my-pets.html') { continue }
    $content = Get-Content -Raw $file.FullName
    if ($content -notmatch [regex]::Escape($requiredCss)) {
        $missingTokens += $file.Name
    }
}

if ($missingTokens.Count -eq 0) {
    Write-Output "PASS: design-tokens.css is loaded by all non-redirect HTML pages"
} else {
    $failed = $true
    Write-Output "FAIL: missing design-tokens.css:"
    $missingTokens | ForEach-Object { Write-Output "  $_" }
}

$placeholderPattern = '\[(?:Tên|Số|Địa|Email|Giá|Năm|Ngày|Thương|Mã|BS|N|Khu|Giống|Tuổi|Cơ|Phòng|Bảng|Họ)[^\]]*\]'
$placeholderHits = @()
$activeFiles = $htmlFiles | Where-Object { $_.Name -notmatch '^(petshop|petshop-list|product)\.html$' }
$activeFiles += Get-ChildItem -Path (Join-Path $Root 'assets\js') -Recurse -Filter *.js |
    Where-Object { $_.FullName -notmatch '(?:\\petshop\.js$|\\shop-data\.js$)' }

foreach ($file in $activeFiles) {
    $content = Get-Content -Raw $file.FullName
    $matches = [regex]::Matches($content, $placeholderPattern)
    foreach ($match in $matches) {
        if ($match.Value -match '^\[Number') { continue }
        $placeholderHits += "$($file.FullName.Replace($Root, '').TrimStart('\')):$($match.Value)"
    }
}

if ($placeholderHits.Count -eq 0) {
    Write-Output "PASS: no known source placeholders in active Phase 4 files"
} else {
    $failed = $true
    Write-Output "FAIL: source placeholders found:"
    $placeholderHits | Select-Object -Unique | ForEach-Object { Write-Output "  $_" }
}

$missingLinks = @()
$linkPattern = '(?:href|src)="([^"#][^"]*)"'
foreach ($file in $htmlFiles + (Get-ChildItem -Path (Join-Path $Root 'assets') -Recurse -Include *.css)) {
    $content = Get-Content -Raw $file.FullName
    foreach ($match in [regex]::Matches($content, $linkPattern)) {
        $reference = $match.Groups[1].Value
        if ($reference -match '^(?:https?:|mailto:|tel:|javascript:)') { continue }
        $local = ($reference -split '[?#]')[0]
        if (-not $local) { continue }
        $target = Join-Path $Root $local
        if (-not (Test-Path $target)) {
            $missingLinks += "$($file.FullName.Replace($Root, '').TrimStart('\'))->${reference}"
        }
    }
}

if ($missingLinks.Count -eq 0) {
    Write-Output "PASS: no broken local page or asset references"
} else {
    $failed = $true
    Write-Output "FAIL: broken local references:"
    $missingLinks | Sort-Object -Unique | ForEach-Object { Write-Output "  $_" }
}

$deepLinkFiles = @(
    @{ File = 'assets\js\pages\lost.js'; Pattern = 'find\(\(p\) => p\.id === id\)' },
    @{ File = 'assets\js\pages\profile.js'; Pattern = 'PETS\.find\(\(pet\) => pet\.id === detailId\)' },
    @{ File = 'assets\js\pages\vets.js'; Pattern = "findClinic" }
)

foreach ($check in $deepLinkFiles) {
    $path = Join-Path $Root $check.File
    $content = Get-Content -Raw $path
    if ($content -match $check.Pattern) {
        Write-Output "PASS: deep-link validation exists in $($check.File)"
    } else {
        $failed = $true
        Write-Output "FAIL: deep-link validation missing in $($check.File)"
    }
}

if ($failed) {
    Write-Output "AUDIT FAILED"
    exit 1
}

Write-Output "AUDIT PASSED"
