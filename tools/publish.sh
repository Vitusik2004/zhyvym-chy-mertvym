#!/usr/bin/env bash
# Sends a new version of the package to npm: tools/publish.sh <package>. Only .github/workflows/game.yml calls it, because npm trusts that very file and nobody else.
# npm looks through every new version for some minutes before it shows it. That is why
#   - a number that npm has already taken but does not show yet is stepped over;
#   - the job ends only when the version can really be taken, so the next one starts from the right number.
set -euo pipefail
cd "$(dirname "$0")/.."
name=$1 pause=${PAUSE:-10} checks=${CHECKS:-90} log=$(mktemp)
after=$(npm view "$name" versions --json | node -e '
  const L=[].concat(JSON.parse(require("fs").readFileSync(0,"utf8")||"[]")).filter(v=>/^\d+\.\d+\.\d+$/.test(v)).map(v=>v.split(".").map(Number));
  console.log((L.sort((a,b)=>a[0]-b[0]||a[1]-b[1]||a[2]-b[2]).pop()||[]).join("."))')
v=
for _ in $(seq 1 25); do
  node tools/pack.mjs --out .pack --after "$after"
  next=$(node -p 'JSON.parse(require("fs").readFileSync(".pack/package.json","utf8")).version')
  if (cd .pack && npm publish --access public) >"$log" 2>&1; then v=$next; break; fi
  if ! grep -qiE 'previously published|already (exists|been|published|staged)|E409|EPUBLISHCONFLICT' "$log"; then cat "$log"; exit 1; fi
  echo "Номер $next уже зайнято, беру наступний."
  after=$next
done
[ -n "$v" ] || { cat "$log"; exit 1; }
echo "npm прийняв версію $v."
for _ in $(seq 1 "$checks"); do
  if [ "$(npm view "$name@$v" version 2>/dev/null || true)" = "$v" ]; then echo "Версія $v уже доступна всім копіям гри."; exit 0; fi
  sleep "$pause"
done
echo "::warning::npm ще перевіряє версію $v. Вона з'явиться сама, робити нічого не треба."
