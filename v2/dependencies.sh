#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
mkdir build
cd build
curl -fLsS --retry 3 https://github.com/pingdotgg/t3code/releases/download/v0.1.18/T3-Code-0.1.18-arm64.zip -o base.zip
echo '6258ec9b50e7e7cff76aabff9ac3cc2213391f757f06f541cd3331b7b860142d  base.zip' | shasum -a 256 -c -
ditto -xk base.zip .
mv 'T3 Code (Beta).app' base.app
curl -fLsS --retry 3 https://registry.npmjs.org/opencode-darwin-arm64/-/opencode-darwin-arm64-1.19.6.tgz -o engine.tgz
test "$(openssl dgst -sha512 -binary engine.tgz | openssl base64 -A)" = 'GZjEsOTlr/e8fUF+lsFtTJGNIyHfUZcN9+iN6uXAbsH6t1PJABZrWE+5Lu2raX7g/EUXXCCB9NJ9L0AyMcWkKA=='
tar xzf engine.tgz package/bin/opencode
