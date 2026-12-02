#!/bin/bash
# One instrumented run. Usage: ./run-one.sh <policy> <tag>
cd "$(dirname "$0")"; mkdir -p results/stats
STATS=results/stats/db-$1-$2.json node db.mjs & DB=$!
POLICY=$1 STATS=results/stats/api-$1-$2.json node api.mjs & API=$!
sleep 1
POLICY=$1 OUT=results/stats/run-$1-$2.json STATS=results/stats/client-$1-$2.json node loadgen.mjs
kill -TERM $API $DB 2>/dev/null; wait $API $DB 2>/dev/null
echo "done $1 $2"
