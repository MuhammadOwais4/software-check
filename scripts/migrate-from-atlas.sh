#!/usr/bin/env bash
# Copies the OLD Atlas database into the new local Mongo container.
# Run on the VPS from the project folder (/opt/software-check).
#
# Set these in the shell only (never write the Atlas URI into a file):
#   export ATLAS_URI='mongodb+srv://USER:PASSWORD@cluster-host/'
#   export ATLAS_DB='old-database-name'
#   bash scripts/migrate-from-atlas.sh
set -euo pipefail

: "${ATLAS_URI:?Set ATLAS_URI first}"
: "${ATLAS_DB:?Set ATLAS_DB first (old database name in Atlas)}"

TARGET_DB="software-check"
DUMP_DIR="/opt/swc-dump"
LOCAL_URI="mongodb://127.0.0.1:27017"

rm -rf "$DUMP_DIR" && mkdir -p "$DUMP_DIR"

echo "==> Dumping $ATLAS_DB from Atlas"
mongodump --uri="$ATLAS_URI" --db="$ATLAS_DB" --out="$DUMP_DIR"

echo "==> Restoring into local database $TARGET_DB"
mongorestore --uri="$LOCAL_URI" \
  --nsFrom="$ATLAS_DB.*" --nsTo="$TARGET_DB.*" \
  --drop "$DUMP_DIR/$ATLAS_DB"

echo "==> Collection counts in $TARGET_DB"
mongosh --quiet "$LOCAL_URI/$TARGET_DB" --eval '
  db.getCollectionNames().forEach(c => print(c.padEnd(40), db[c].countDocuments()))
' 2>/dev/null || docker exec swc-mongo mongosh --quiet "$TARGET_DB" --eval '
  db.getCollectionNames().forEach(c => print(c.padEnd(40), db[c].countDocuments()))
'

echo "==> Done. Dump kept at $DUMP_DIR (delete it when you are sure)."
