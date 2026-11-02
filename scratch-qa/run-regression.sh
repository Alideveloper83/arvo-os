#!/bin/bash
cd "C:/Users/X-CODEMON/Desktop/X/arvo-os" || exit 1
LOG=scratch-qa/regression-$(date +%Y%m%d-%H%M%S).log
: > "$LOG"
for f in suite-a suite-b suite-c suite-d suite-e-mobile suite-f-notifications suite-g-identity-settings suite-h-p0 suite-i-orphans suite-j-workspace suite-k-batch2 suite-l-sprint suite-m-arch suite-n-review suite-o-local-notifications suite-p-a11y suite-q-corrections suite-r-interrupt; do
  echo "===== START $f $(date +%H:%M:%S) =====" >> "$LOG"
  node "scratch-qa/$f.mjs" >> "$LOG" 2>&1
  echo "===== END $f exit=$? $(date +%H:%M:%S) =====" >> "$LOG"
done
echo "ALL DONE" >> "$LOG"
