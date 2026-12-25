#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
app="build/AIAPIModels Code.app"
image="build/AIAPIModels-Code-0.2.0-arm64.dmg"
codesign --verify --deep --strict "$app"
stage=$(mktemp -d "$PWD/build/installer.XXXXXX")
ditto "$app" "$stage/AIAPIModels Code.app"
ln -s /Applications "$stage/Applications"
hdiutil create -volname "AIAPIModels Code" -srcfolder "$stage" -format UDZO -fs HFS+ "$image"
hdiutil verify "$image"
shasum -a 256 "$image"
