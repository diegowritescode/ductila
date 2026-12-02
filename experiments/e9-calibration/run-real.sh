#!/bin/bash
# Runs the real system once per policy and repetition. Usage: ./run-real.sh [reps]
set -e
cd "$(dirname "$0")"
REPS=${1:-2}
mkdir -p results
for rep in $(seq 1 $REPS); do
  for policy in none naive backoff budget; do
    node db.mjs & DB=$!
    POLICY=$policy node api.mjs & API=$!
    sleep 1
    POLICY=$policy OUT=results/real-$policy-$rep.json node loadgen.mjs
    kill $API $DB 2>/dev/null || true
    wait $API $DB 2>/dev/null || true
    echo "done $policy rep $rep"
  done
done
