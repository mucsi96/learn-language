#!/usr/bin/env bash
# Runs one shard of the `ui` tests: scripts/test_ui_shard.sh 3/8
#
# Playwright's own --shard gives each shard one stretch of the suite, so the shard that gets the
# files with slow tests takes twice as long as others. This deals the tests out one by one instead.
set -euo pipefail

shard="${1%/*}"
total="${1#*/}"
cd "$(dirname "$0")/../test"

list="$(mktemp)"
trap 'rm -f "$list"' EXIT

listed() { npx playwright test --reporter=list --list "$@" | grep '^ *\[' | sed 's/^ *//'; }

listed | awk -v shard="$shard" -v total="$total" 'NR % total == shard % total' > "$list"

# A test whose line Playwright doesn't recognize would be left out without a word.
if ! diff "$list" <(listed --test-list="$list"); then
  echo "Playwright doesn't select exactly the tests of shard $1" >&2
  exit 1
fi

npx playwright test --test-list="$list"
