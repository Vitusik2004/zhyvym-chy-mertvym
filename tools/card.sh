#!/usr/bin/env bash
# The two steps of the job «card» in .github/workflows/game.yml. Everything comes through variables; the text of the issue (CARD) is only data.
#   check    CARD, LOGIN, AGREED, NUMBER → players/ and answer.txt; writes code, sha, photo, done to GITHUB_OUTPUT
#   answer   CODE, SHA, PHOTO, NUMBER    → the comment under the issue; a photo that waits is shown to the author
set -u
bot() { git -c user.name='github-actions[bot]' -c user.email='41898282+github-actions[bot]@users.noreply.github.com' "$@"; }
case "$1" in
check)
  opts=(--by "$LOGIN")
  # the label means «yes» only to the card which the author has been shown: its sum is in the last answer of this job
  if [ -n "$AGREED" ]; then
    seen=$(gh issue view "$NUMBER" --json comments --jq '[.comments[] | select(.author.login == "github-actions" or .author.login == "github-actions[bot]") | .body | capture("card:(?<s>[0-9a-f]{20})") | .s] | last // ""')
    opts+=(--ok --seen "$seen")
  fi
  node tools/players.mjs accept "${opts[@]}" > answer.txt; code=$?
  cat answer.txt
  echo "code=$code" >> "$GITHUB_OUTPUT"
  if [ "$code" = 0 ] && [ -n "$(git status --porcelain players)" ]; then
    git add players && bot commit -qm 'Картка капітана на дошці'
    for n in 1 2 3; do bot pull -q --rebase && git push -q && echo 'done=1' >> "$GITHUB_OUTPUT" && exit 0; sleep 3; done
    echo 'Не вдалося записати картку. Спробуй ще раз трохи згодом.' > answer.txt
    exit 1
  fi
  exit 0 ;;
answer)
  [ -s answer.txt ] || echo 'Щось пішло не так, автор подивиться.' > answer.txt
  if [ "$CODE" = 0 ]; then
    printf '\n\nДошка в грі оновиться за кілька хвилин: досить відкрити гру знову.\n' >> answer.txt
    gh issue comment "$NUMBER" --body-file answer.txt
    gh issue close "$NUMBER"
    git push -q origin --delete "photo-$NUMBER" 2>/dev/null || true
  elif [ "$CODE" = 2 ]; then
    # the photo lies in a branch of its own until the issue is closed; the name is the sum of the card, so an older picture is never shown instead
    if [ -n "$PHOTO" ] && [ -f "$PHOTO" ]; then
      name=$(basename "$PHOTO"); blob=$(git hash-object -w "$PHOTO"); tree=$(printf '100644 blob %s\t%s\n' "$blob" "$name" | git mktree)
      commit=$(bot commit-tree "$tree" -m 'Фото чекає на автора')
      git push -qf origin "$commit:refs/heads/photo-$NUMBER" && printf '\n\n![Фото на картці](https://raw.githubusercontent.com/%s/photo-%s/%s)\n' "$GH_REPO" "$NUMBER" "$name" >> answer.txt
    fi
    printf '\n\nАвторе, якщо все гаразд, додай мітку «прийняти». Якщо ні, закрий це повідомлення.\n<!-- card:%s -->\n' "$SHA" >> answer.txt
    gh label create 'прийняти' --color 2ea44f --description 'Автор згоден: картка йде на дошку' 2>/dev/null || true
    gh issue edit "$NUMBER" --remove-label 'прийняти' >/dev/null 2>&1 || true
    gh issue comment "$NUMBER" --body-file answer.txt
  else
    printf '\n\nМожна виправити це повідомлення: перевірка почнеться знову.\n' >> answer.txt
    gh issue comment "$NUMBER" --body-file answer.txt
  fi ;;
*) echo 'bash tools/card.sh check | answer'; exit 1 ;;
esac
