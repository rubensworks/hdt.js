#!/bin/bash
# Creates the gh-pages branch, on which github-action-benchmark stores results, as an empty branch if it does not exist:
# ensure-results-branch.sh, with GH_TOKEN and GITHUB_REPOSITORY set
set -euo pipefail
url="https://x-access-token:${GH_TOKEN}@github.com/${GITHUB_REPOSITORY}.git"
if git ls-remote --exit-code --heads "$url" gh-pages > /dev/null; then
  exit 0
fi
directory=$(mktemp -d)
cd "$directory"
git init -q -b gh-pages
git config user.name 'github-actions[bot]'
git config user.email '41898282+github-actions[bot]@users.noreply.github.com'
echo 'Performance and bundle size results of CI, stored by github-action-benchmark per branch.' > README.md
git add README.md
git commit -qm 'Store results of CI'
# Another job may create it at the same time
git push -q "$url" gh-pages || git ls-remote --exit-code --heads "$url" gh-pages > /dev/null
