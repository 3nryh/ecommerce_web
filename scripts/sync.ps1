param(
  [int]$IntervalSeconds = 30,
  [switch]$Once
)

$ErrorActionPreference = 'Stop'
Set-Location (Split-Path $PSScriptRoot -Parent)

if (-not (git rev-parse --is-inside-work-tree)) {
  throw "Not a git repository. Run this from the project root."
}

function Commit-Push {
  git add -A
  if (git diff --cached --quiet) { return $false }
  $message = "sync: " + (Get-Date -Format 'yyyy-MM-dd HH:mm:ss')
  git commit -m $message | Out-Null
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