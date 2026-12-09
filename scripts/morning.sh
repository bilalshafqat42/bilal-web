#!/bin/zsh
# Morning check, run by launchd every weekday at 9:00 and at login.
#
# Runs the four measurements in order and writes one report:
#   1. SEO-SNAPSHOT.md refreshed from Performo
#   2. npm run daily        page scores against yesterday and last week
#   3. npm run audit        every sitemap URL: broken pages, titles, thin pages
#   4. keyword-watch.mjs    rankings this week against last week
# then shows a Mac notification with the result.
#
# The report goes to .seo-snapshots/morning/YYYY-MM-DD.md (gitignored).
# It runs once a day: a second run the same day (login after the 9:00 run)
# exits straight away. Pass --force to run it again anyway.

export PATH="/usr/local/bin:/opt/homebrew/bin:/usr/bin:/bin:$PATH"
ROOT="${0:A:h:h}"
PERFORMO="${PERFORMO_DIR:-$ROOT/../performo/performo/web}"
TODAY=$(TZ=Asia/Dubai date +%Y-%m-%d)
DOW=$(TZ=Asia/Dubai date +%u)   # 1 Monday ... 7 Sunday
DIR="$ROOT/.seo-snapshots/morning"
OUT="$DIR/$TODAY.md"
mkdir -p "$DIR"

if [[ "$1" != "--force" ]]; then
  [[ -f "$OUT" ]] && exit 0
  (( DOW > 5 )) && exit 0
fi

# Wait up to five minutes for the network after waking or logging in.
for i in {1..30}; do
  curl -s -o /dev/null --max-time 5 https://www.google.com && break
  sleep 10
done

cd "$ROOT" || exit 1
problems=()
run() {   # run <label> <command...>
  local label=$1; shift
  echo "\n## $label\n\n\`\`\`" >> "$OUT"
  "$@" 2>&1 | grep -v -E "ExperimentalWarning|MODULE_TYPELESS|Reparsing as ES module|To eliminate this warning|trace-warnings" >> "$OUT"
  local code=${pipestatus[1]}
  echo "\`\`\`\n\nexit code $code" >> "$OUT"
  return $code
}

echo "# Morning check $TODAY\n\nStarted $(TZ=Asia/Dubai date +%H:%M) Dubai time." > "$OUT"

run "SEO snapshot" zsh -c "cd '$PERFORMO' && node scripts/export-seo-snapshot.mjs --company 'Bilal Shafqat Digital'" \
  || problems+=("SEO snapshot failed")
run "Page scores (npm run daily)" npm run --silent daily || problems+=("page scores failed")
run "Site audit (npm run audit)" npm run --silent audit || problems+=("broken pages")
run "Keyword watch" node scripts/keyword-watch.mjs
case $? in
  0) ;;
  2) problems+=("$(grep -m1 '^  ALARMS:' "$OUT" | sed 's/^  ALARMS: //')") ;;
  *) problems+=("keyword watch failed") ;;
esac

if (( ${#problems} )); then
  summary="Needs a look: ${(j:; :)problems}"
else
  summary="All fine: no broken pages, no keyword drops"
fi
echo "\n## Summary\n\n$summary\n\nFinished $(TZ=Asia/Dubai date +%H:%M)." >> "$OUT"

osascript -e "display notification \"${summary//\"/'} Type 'morning report' in Claude.\" with title \"Website morning check\" sound name \"Glass\"" 2>/dev/null
exit 0
