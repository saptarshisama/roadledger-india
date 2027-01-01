# Package the reviewed build, its database and the small Node service. No install step at runtime.
$ErrorActionPreference = 'Stop'
$project = Split-Path -Parent $PSScriptRoot
if ($env:ROADLEDGER_DB) { throw 'Unset ROADLEDGER_DB before packaging the local release.' }
foreach ($required in 'dist/index.html','dist/notices.txt','dist/atlas.json','dist/locations.json','dist/series.json','dist/relief.png','var/roadledger.sqlite') {
  if (-not (Test-Path -LiteralPath (Join-Path $project $required) -PathType Leaf)) { throw "Missing $required. Run npm run setup first." }
}
$stamp = Get-Date -Format 'yyyyMMdd-HHmmss'
$outputDir = Join-Path $project 'release'
$stage = Join-Path $project ".tmp/portable-$stamp"
$serverDir = Join-Path $stage 'server'
$databaseDir = Join-Path $stage 'var'
New-Item -ItemType Directory -Path $serverDir,$databaseDir -Force | Out-Null
New-Item -ItemType Directory -Path $outputDir -Force | Out-Null
foreach ($name in 'index.mjs','database.mjs','api.mjs','source-health.mjs') {
  Copy-Item -LiteralPath (Join-Path $project "server/$name") -Destination $serverDir
}
Copy-Item -LiteralPath (Join-Path $project 'dist') -Destination $stage -Recurse
Copy-Item -LiteralPath (Join-Path $project 'docs/PORTABLE.md') -Destination (Join-Path $stage 'README.md')
Copy-Item -LiteralPath (Join-Path $project 'docs/Start RoadLedger.cmd') -Destination $stage
Copy-Item -LiteralPath (Join-Path $project 'docs/phase2/PLAZAS.md') -Destination $stage
Push-Location $project
try {
  $result = node --experimental-sqlite server/backup.mjs $databaseDir
  if ($LASTEXITCODE -ne 0) { throw 'The database backup failed.' }
  $backup = $result | ConvertFrom-Json
  Rename-Item -LiteralPath $backup.path -NewName 'roadledger.sqlite'
  $backup.sha256 | Set-Content -LiteralPath (Join-Path $stage 'catalog.sha256') -Encoding ascii
} finally { Pop-Location }
$zip = Join-Path $outputDir "RoadLedger-$stamp.zip"
Compress-Archive -Path (Join-Path $stage '*') -DestinationPath $zip
Get-FileHash -LiteralPath $zip
