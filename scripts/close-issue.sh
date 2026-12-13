#!/usr/bin/env bash
# Close an issue only once its commit is on GitHub and every check on it is green.
set -euo pipefail

if [ "$#" -lt 1 ]; then
  printf 'usage: %s <issue-number> [commit]\n' "$0" >&2
  exit 64
fi

issue="$1"
commit="${2:-HEAD}"

repo="$(gh repo view --json nameWithOwner --jq .nameWithOwner)"
sha="$(git rev-parse --verify "$commit^{commit}")"

if ! gh api "repos/$repo/commits/$sha" >/dev/null 2>&1; then
  printf 'commit %s is not on GitHub; push it first\n' "$sha" >&2
  exit 1
fi

runs="$(gh api --paginate "repos/$repo/commits/$sha/check-runs" \
  --jq '.check_runs[] | "\(.name)\t\(.status)\t\(.conclusion)"')"

if [ -z "$runs" ]; then
  printf 'no check runs on %s yet; wait for them to start\n' "$sha" >&2
  exit 1
fi

pending="$(printf '%s\n' "$runs" | awk -F '\t' '$2 != "completed"')"
failed="$(printf '%s\n' "$runs" \
  | awk -F '\t' '$2 == "completed" && $3 != "success" && $3 != "skipped" && $3 != "neutral"')"

if [ -n "$pending" ] || [ -n "$failed" ]; then
  printf 'not closing %s#%s: %s\n' "$repo" "$issue" "$sha" >&2
  if [ -n "$pending" ]; then
    printf '\nstill running:\n%s\n' "$pending" >&2
  fi
  if [ -n "$failed" ]; then
    printf '\nfailed:\n%s\n' "$failed" >&2
  fi
  exit 1
fi

gh issue close "$issue" --repo "$repo" \
  --comment "Verified: \`$sha\` is on origin and every check run on it is completed and successful. Closed by \`scripts/close-issue.sh\`."
printf 'closed %s#%s at %s\n' "$repo" "$issue" "$sha"
