# One-command setup + deploy for Cloudflare (D1 + API Worker + Web).
# Usage:  pnpm setup:cloudflare
# Safe to re-run. Switching Cloudflare account? Just run `wrangler logout`, `wrangler login`, then run this again.
$ErrorActionPreference = 'Continue'
$root = Split-Path -Parent $PSScriptRoot
$apiDir = Join-Path $root 'apps\api'
$webDir = Join-Path $root 'apps\web'
$toml = Join-Path $apiDir 'wrangler.toml'
$dbName = 'toan1d1'
$utf8 = New-Object System.Text.UTF8Encoding($false)

function Step($m) { Write-Host "`n==> $m" -ForegroundColor Cyan }
function Fail($m) { Write-Host "LOI: $m" -ForegroundColor Red; exit 1 }
function Wr { param([string[]]$a, [string]$dir)
  Push-Location $dir
  try { $out = (& pnpm exec wrangler @a 2>&1 | Out-String) } finally { Pop-Location }
  return $out
}
function SetToml($pattern, $replacement) {
  $c = [System.IO.File]::ReadAllText($toml)
  $c = [regex]::Replace($c, $pattern, $replacement)
  [System.IO.File]::WriteAllText($toml, $c, $utf8)
}

Step '1/6 Kiem tra dang nhap Cloudflare'
$who = Wr @('whoami') $apiDir
if ($who -notmatch '@') {
  Write-Host 'Chua dang nhap -> mo trinh duyet, bam Allow...'
  Push-Location $apiDir; & pnpm exec wrangler login; Pop-Location
  $who = Wr @('whoami') $apiDir
  if ($who -notmatch '@') { Fail 'Dang nhap Cloudflare that bai.' }
}
Write-Host 'OK'

Step "2/6 Tim hoac tao D1 '$dbName' tren tai khoan hien tai"
$list = Wr @('d1', 'list', '--json') $apiDir
$dbId = $null
$m = [regex]::Match($list, '"uuid"\s*:\s*"([0-9a-f-]{36})"\s*,\s*"name"\s*:\s*"' + $dbName + '"')
if (-not $m.Success) { $m = [regex]::Match($list, '"name"\s*:\s*"' + $dbName + '"[^}]*?"uuid"\s*:\s*"([0-9a-f-]{36})"') }
if ($m.Success) { $dbId = $m.Groups[1].Value; Write-Host "Da co D1: $dbId" }
else {
  $create = Wr @('d1', 'create', $dbName) $apiDir
  $m = [regex]::Match($create, '([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})')
  if (-not $m.Success) { Write-Host $create; Fail 'Khong tao duoc D1.' }
  $dbId = $m.Groups[1].Value; Write-Host "Da tao D1: $dbId"
}
SetToml '(?m)^database_id\s*=\s*".*"' ('database_id = "' + $dbId + '"')

Step '3/6 Tao bang (migrations) tren D1'
$mig = Wr @('d1', 'migrations', 'apply', $dbName, '--remote') $apiDir
Write-Host $mig
if ($mig -match 'ERROR|Error:') { Fail 'Migration loi (xem log o tren).' }

Step '4/6 Deploy API Worker'
$dep = Wr @('deploy') $apiDir
Write-Host $dep
$m = [regex]::Match($dep, 'https://[a-z0-9-]+\.[a-z0-9-]+\.workers\.dev')
if (-not $m.Success) { Fail 'Khong tim thay URL API sau khi deploy.' }
$apiUrl = $m.Value; Write-Host "API: $apiUrl" -ForegroundColor Green

Step '5/6 Build + deploy Web (tu noi voi API)'
$env:PUBLIC_API_BASE_URL = $apiUrl
Push-Location $root; & pnpm --filter '@toan1/web' build; $b = $LASTEXITCODE; Pop-Location
if ($b -ne 0) { Fail 'Build web that bai.' }
$webOut = Wr @('deploy', '--config', (Join-Path $webDir 'wrangler.toml')) $webDir
Write-Host $webOut
$m = [regex]::Match($webOut, 'https://[a-z0-9-]+\.[a-z0-9-]+\.workers\.dev')
$webUrl = if ($m.Success) { $m.Value } else { $null }

Step '6/6 Cho phep web goi API (CORS) roi deploy lai API'
if ($webUrl) {
  SetToml '(?m)^ALLOWED_ORIGIN\s*=\s*".*"' ('ALLOWED_ORIGIN = "https://toan1.com,https://www.toan1.com,http://localhost:4321,' + $webUrl + '"')
  $null = Wr @('deploy') $apiDir
}

Write-Host "`nXONG!" -ForegroundColor Green
Write-Host "Web : $webUrl"
Write-Host "API : $apiUrl"
Write-Host 'Mo Web -> /admin/ -> Dang ky tai khoan dau tien = Admin.'
Write-Host 'Gan domain toan1.com: Cloudflare Dashboard -> Workers -> toan1-web -> Settings -> Domains & Routes -> Add -> Custom domain.'
