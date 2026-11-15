#!/bin/bash
# Creates the comment of a pull request that contains the given marker, or updates it if it exists:
# sticky-comment.sh <marker> <body file>, with GH_TOKEN, GITHUB_REPOSITORY and PULL_REQUEST set
set -euo pipefail
marker="<!-- $1 -->"
id=$(gh api "repos/$GITHUB_REPOSITORY/issues/$PULL_REQUEST/comments" --paginate \
  --jq ".[] | select(.user.login == \"github-actions[bot]\" and (.body | contains(\"$marker\"))) | .id" | head -n 1)
if [ -n "$id" ]; then
  gh api -X PATCH "repos/$GITHUB_REPOSITORY/issues/comments/$id" -F body=@"$2" > /dev/null
else
  gh api -X POST "repos/$GITHUB_REPOSITORY/issues/$PULL_REQUEST/comments" -F body=@"$2" > /dev/null
fi
