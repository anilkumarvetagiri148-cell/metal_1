param(
  [switch]$BackendOnly
)

$ErrorActionPreference = "Stop"

Write-Host "==> Checking prerequisites..." -ForegroundColor Cyan
if (-not (Get-Command firebase -ErrorAction SilentlyContinue)) {
  Write-Error "Firebase CLI not found. Install it with: npm install -g firebase-tools"
}

if (-not (Test-Path ".firebaserc")) {
  Write-Error ".firebaserc missing. Run 'firebase use <your-project-id>' or copy .firebaserc.example to .firebaserc."
}

Write-Host "==> Building Cloud Functions (TypeScript)..." -ForegroundColor Cyan
npm --prefix functions run build
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

if (-not $BackendOnly) {
  Write-Host "==> Exporting seed catalog & building frontend..." -ForegroundColor Cyan
  npm run seed:export
  if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

  npm run build
  if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
}

Write-Host "==> Running pre-deploy verification..." -ForegroundColor Cyan
npm run check:deploy
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

if ($BackendOnly) {
  Write-Host "==> Deploying Firebase backend (rules, indexes, storage, functions)..." -ForegroundColor Green
  firebase deploy --only firestore:rules,firestore:indexes,storage:rules,functions
} else {
  Write-Host "==> Deploying full stack (rules, indexes, storage, functions, hosting)..." -ForegroundColor Green
  firebase deploy --only firestore:rules,firestore:indexes,storage:rules,functions,hosting
}
