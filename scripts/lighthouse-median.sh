#!/bin/zsh
# Lighthouse, three runs per page, median score per category.
#
#   zsh scripts/lighthouse-median.sh http://localhost:3100 before / /services/seo
#
# Added 2026-12-29 for the navbar redesign. One run swings by a few points on
# its own, so a before/after comparison of single runs reports noise as a
# change. Three runs and the middle one is the agreed measure; a drop of more
# than 3 points is investigated. Results land in .seo-records/lighthouse/.
set -e
BASE=$1; LABEL=$2; shift 2
OUT=.seo-records/lighthouse/$LABEL
mkdir -p $OUT
export CHROME_PATH="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
for p in "$@"; do
  n=$(echo "$p" | sed 's#^/$#home#; s#^/##; s#/#-#g')
  for i in 1 2 3; do
    npx -y lighthouse "$BASE$p" --quiet --chrome-flags="--headless=new" \
      --only-categories=performance,accessibility,best-practices,seo \
      --output=json --output-path="$OUT/$n-$i.json" >/dev/null 2>&1
  done
done
node -e '
const fs=require("fs"),dir=process.argv[1];
const runs={};
for(const f of fs.readdirSync(dir).filter(f=>f.endsWith(".json"))){
  const page=f.replace(/-\d\.json$/,""),r=JSON.parse(fs.readFileSync(dir+"/"+f));
  for(const [k,c] of Object.entries(r.categories))((runs[page]??={})[k]??=[]).push(Math.round(c.score*100));
}
const med=a=>a.sort((x,y)=>x-y)[Math.floor(a.length/2)];
const out={};for(const [p,cats] of Object.entries(runs)){out[p]={};for(const [k,v] of Object.entries(cats))out[p][k]={median:med([...v]),runs:v}}
fs.writeFileSync(dir+"/median.json",JSON.stringify(out,null,1));
for(const [p,c] of Object.entries(out))console.log(p.padEnd(16),Object.entries(c).map(([k,v])=>k+" "+v.median+" ("+v.runs.join("/")+")").join("  "));
' $OUT
