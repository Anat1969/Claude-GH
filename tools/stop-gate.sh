#!/usr/bin/env bash
# שער סוף הודעה (ענת, 01.12.2026: "תמיד תמזג ותפרוס", ו"בעברית בבקשה").
# שני כללים שנשברו יותר מפעמיים הפכו לבדיקה אחת, שרצה כ-Stop hook בכל ריפו של אפליקציה ובסביבת הענן:
#   1. עברית: ההודעה האחרונה לענת נבדקת ב-tools/hebrew-check.mjs.
#   2. מיזוג: אין שינויים שלא נשמרו, אין קומיטים שלא נדחפו, ואין ענף עבודה עם קומיטים שלא הגיעו ל-main.
# חוסם פעם אחת (exit 2) עם הסבר בעברית. בפעם השנייה (stop_hook_active) עובר, כדי שאפשר יהיה להסביר חסם אמיתי.
# התקנה בריפו: node tools/install-codemap-hook.mjs <repoDir> (מוסיף את ה-hook בכל רמה).
# ידני: echo '{}' | bash tools/stop-gate.sh
set -uo pipefail

input=$(cat 2>/dev/null || true)
case "$input" in *'"stop_hook_active":true'*|*'"stop_hook_active": true'*) exit 0;; esac

problems=""

# 1. עברית
here="$(cd "$(dirname "${BASH_SOURCE[0]:-$0}")" 2>/dev/null && pwd)"
hc="$here/hebrew-check.mjs"
if [ ! -f "$hc" ]; then
  hc="${TMPDIR:-/tmp}/anat-hebrew-check.mjs"
  curl -fsS -m 10 -o "$hc" https://raw.githubusercontent.com/Anat1969/Claude-GH/main/tools/hebrew-check.mjs 2>/dev/null || hc=""
fi
if [ -n "$hc" ] && command -v node >/dev/null; then
  heb=$(printf '%s' "$input" | node "$hc" --hook 2>&1 >/dev/null)
  [ $? -eq 2 ] && problems+="$heb"$'\n'
fi

# 2. מיזוג: הריפו של השיחה, ובסביבת הענן גם הריפו שלצידו (שיחה שעובדת על כמה אפליקציות)
proj="${CLAUDE_PROJECT_DIR:-$PWD}"
repos=()
top=$(git -C "$proj" rev-parse --show-toplevel 2>/dev/null) && repos+=("$top")
# בענן: הריפו שלצד הריפו של השיחה. שיחה על כמה ריפו נפתחת בתיקייה שמעליהם (למשל /home/user),
# ואז מחפשים בתוכה, לא מעליה (02.12.2026: השער לא בדק מיזוג בשיחה של שלוש אפליקציות).
if [ -n "${CLAUDE_CODE_REMOTE_SDK_URL:-}${CLAUDE_CODE_REMOTE:-}" ]; then
  scan="$(dirname "${top:-$proj}")"; [ -z "${top:-}" ] && scan="$proj"
  for d in "$scan"/*/ "$scan"/*/*/; do
    d="${d%/}"; [ -d "$d/.git" ] && [ "$d" != "${top:-}" ] && repos+=("$d")
  done
fi

for r in "${repos[@]}"; do
  name=$(basename "$r")
  br=$(git -C "$r" symbolic-ref --short -q HEAD || echo "")
  dirty=$(git -C "$r" status --porcelain --untracked-files=no 2>/dev/null | wc -l | tr -d ' ')
  [ "$dirty" != "0" ] && problems+="- $name: $dirty קבצים עם שינויים שלא נשמרו בקומיט."$'\n'
  base=""
  for b in main master; do git -C "$r" rev-parse -q --verify "refs/remotes/origin/$b" >/dev/null && { base="origin/$b"; break; }; done
  [ -z "$base" ] && continue
  # refspec מפורש: בשכפול רדוד או חלקי, "fetch origin main" לבד לא מעדכן את origin/main, והשער מתריע לשווא
  timeout 15 git -C "$r" fetch -q origin "+refs/heads/${base#origin/}:refs/remotes/$base" 2>/dev/null
  # גם ענף העבודה, באותה דרך: בשכפול רדוד העותק המקומי שלו לא מתעדכן, והשער מנה קומיטים שכבר נדחפו (02.12.2026)
  [ -n "$br" ] && timeout 15 git -C "$r" fetch -q origin "+refs/heads/$br:refs/remotes/origin/$br" 2>/dev/null
  # ענף שכולו כבר ב-main (למשל ענף עבודה שנבנה מחדש על main אחרי מיזוג) אין בו מה לדחוף ולמזג (02.12.2026)
  git -C "$r" merge-base --is-ancestor HEAD "$base" 2>/dev/null && continue
  if [ -n "$br" ]; then
    up=$(git -C "$r" rev-parse -q --verify "refs/remotes/origin/$br" >/dev/null && echo "origin/$br" || echo "")
    if [ -z "$up" ]; then
      n=$(git -C "$r" cherry "$base" HEAD 2>/dev/null | grep -c '^+')
      [ "$n" -gt 0 ] && problems+="- $name: הענף $br לא נדחף ($n קומיטים)."$'\n'
    else
      n=$(git -C "$r" rev-list --count "$up..HEAD" 2>/dev/null || echo 0)
      [ "$n" -gt 0 ] && problems+="- $name: $n קומיטים ב-$br שלא נדחפו."$'\n'
    fi
  fi
  if [ -n "$br" ] && [ "$br" != "${base#origin/}" ]; then
    n=$(git -C "$r" cherry "$base" HEAD 2>/dev/null | grep -c '^+')
    if [ "$n" -gt 0 ]; then
      mb=$(git -C "$r" merge-base "$base" HEAD 2>/dev/null)
      files=$(git -C "$r" diff --name-only "$mb" HEAD 2>/dev/null)
      if [ -n "$files" ] && ! git -C "$r" diff --quiet "$base" HEAD -- $files 2>/dev/null; then
        problems+="- $name: הענף $br מחזיק $n קומיטים שלא מוזגו ל-${base#origin/}. כלל ענת: תמיד ממזגים ופורסים, ובודקים שהפריסה READY."$'\n'
      fi
    fi
  fi
done

if [ -n "$problems" ]; then
  printf 'שער סוף הודעה: לפני שמוסרים לענת, לסגור:\n%s' "$problems" >&2
  exit 2
fi
exit 0
