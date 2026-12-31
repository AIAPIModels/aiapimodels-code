#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
python3 build.py
out="$PWD/AIAPIModels-Code-2.0.6-preview-arm64.dmg"
stage=$(mktemp -d "$PWD/build/stage.XXXXXX")
ditto 'build/AIAPIModels Code 2.0.app' "$stage/AIAPIModels Code 2.0.app"
ln -s /Applications "$stage/Applications"
cp README.txt "$stage/"
plutil -create xml1 "$stage/GitHub.webloc"
plutil -insert URL -string "https://github.com/AIAPIModels/aiapimodels-code" "$stage/GitHub.webloc"
hdiutil create -volname "AIAPIModels Code 2.0" -srcfolder "$stage" -format UDZO -fs HFS+ "$out"
hdiutil verify "$out" | tail -3
shasum -a 256 "$out"
