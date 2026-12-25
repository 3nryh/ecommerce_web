param(
  [int]$IntervalSeconds = 30,
  [switch]$Once
)

$ErrorActionPreference = 'Stop'
$root = $PSScriptRoot
while (-not (Test-Path (Join-Path $root '.git'))) {
  $parent = Split-Path $root -Parent
  if ($parent -eq $root) { throw "Not a git repository. Could not find .git." }
  $root = $parent
}
Set-Location $root

function Commit-Push {
  git add -A
  git diff --cached --quiet
  if ($LASTEXITCODE -eq 0) { return $false }
  $message = "sync: " + (Get-Date -Format 'yyyy-MM-dd HH:mm:ss')
  git commit -m $message | Out-Null
  if ($LASTEXITCODE -ne 0) {
    Write-Host "Commit failed. Nothing was synced."
    return $false
  }
  git pull --rebase --autostash
  if ($LASTEXITCODE -ne 0) {
    Write-Host "Rebase failed. Resolve conflicts, then run the script again."
    return $true
  }
  git push
  if ($LASTEXITCODE -ne 0) {
    Write-Host "Push failed. Check your GitHub authentication and try again."
    return $true
  }
  Write-Host "Synced: $message"
  return $true
}

while ($true) {
  if (Commit-Push) {
    if ($Once) { return }
    Start-Sleep -Seconds 5
    continue
  }
  if ($Once) { return }
  Start-Sleep -Seconds $IntervalSeconds
}