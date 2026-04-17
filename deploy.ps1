# FinanceOS — GitHub + Vercel deployment script
# Run this in PowerShell from the FinanceOS folder:
#   cd "C:\Users\Tubag\OneDrive\Desktop\FinanceOS"
#   .\deploy.ps1

$ErrorActionPreference = "Stop"

Write-Host ""
Write-Host "=================================" -ForegroundColor Cyan
Write-Host "  FinanceOS — Deploy to GitHub   " -ForegroundColor Cyan
Write-Host "=================================" -ForegroundColor Cyan
Write-Host ""

# ── Step 1: Git commit ────────────────────────────────────────────────────────
Write-Host "[1/4] Creating initial commit..." -ForegroundColor Yellow

git add -A
git commit -m "Initial commit — FinanceOS personal finance app"
git branch -M main

Write-Host "      Done." -ForegroundColor Green

# ── Step 2: Create GitHub repo ────────────────────────────────────────────────
Write-Host ""
Write-Host "[2/4] Creating GitHub repository..." -ForegroundColor Yellow
Write-Host "      Checking for GitHub CLI (gh)..."

$ghAvailable = $null
try { $ghAvailable = gh --version 2>$null } catch {}

if ($ghAvailable) {
    Write-Host "      gh CLI found — creating repo automatically..." -ForegroundColor Green
    gh repo create finance-os --public --description "Personal finance manager for Australians" --source=. --remote=origin --push
    Write-Host "      Repository created and pushed!" -ForegroundColor Green
} else {
    Write-Host ""
    Write-Host "  ACTION REQUIRED — gh CLI not found." -ForegroundColor Magenta
    Write-Host "  Please do ONE of the following:" -ForegroundColor White
    Write-Host ""
    Write-Host "  OPTION A — Install GitHub CLI (recommended):" -ForegroundColor Yellow
    Write-Host "    winget install GitHub.cli" -ForegroundColor Gray
    Write-Host "    Then re-run this script." -ForegroundColor Gray
    Write-Host ""
    Write-Host "  OPTION B — Create repo manually:" -ForegroundColor Yellow
    Write-Host "    1. Go to https://github.com/new" -ForegroundColor Gray
    Write-Host "    2. Name it: finance-os" -ForegroundColor Gray
    Write-Host "    3. Set to Public, do NOT add README/gitignore" -ForegroundColor Gray
    Write-Host "    4. Click 'Create repository'" -ForegroundColor Gray
    Write-Host "    5. Come back here and press ENTER to continue..." -ForegroundColor Gray
    Write-Host ""
    Read-Host "Press ENTER after creating the repo on GitHub"

    $repoUrl = "https://github.com/sjlpantha/finance-os.git"
    Write-Host "      Adding remote: $repoUrl" -ForegroundColor Gray
    git remote add origin $repoUrl
    git push -u origin main
    Write-Host "      Code pushed to GitHub!" -ForegroundColor Green
}

# ── Step 3: Deploy to Vercel ──────────────────────────────────────────────────
Write-Host ""
Write-Host "[3/4] Deploying to Vercel..." -ForegroundColor Yellow
Write-Host "      Checking for Vercel CLI..."

$vercelAvailable = $null
try { $vercelAvailable = vercel --version 2>$null } catch {}

if (-not $vercelAvailable) {
    Write-Host "      Installing Vercel CLI..." -ForegroundColor Gray
    npm install -g vercel
}

Write-Host "      Running Vercel deploy..." -ForegroundColor Gray
vercel --yes --prod

# ── Step 4: Done ──────────────────────────────────────────────────────────────
Write-Host ""
Write-Host "=================================" -ForegroundColor Cyan
Write-Host "  All done! FinanceOS is live.   " -ForegroundColor Green
Write-Host "=================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "  GitHub : https://github.com/sjlpantha/finance-os" -ForegroundColor White
Write-Host "  Vercel  : Check the URL printed above ^" -ForegroundColor White
Write-Host ""
Write-Host "  Future deploys: just run 'vercel --prod' from this folder" -ForegroundColor Gray
Write-Host ""
