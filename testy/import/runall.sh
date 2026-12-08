#!/bin/sh
# runall.sh <app.html> <outdir>
cd /home/user/work
for s in 0 1 2 3; do NODE_PATH=/home/user/tools/node_modules:$(npm root -g) node run.js $PWD/$1 sh$s $2 > log-$2-$s.txt 2>&1 & done; wait
