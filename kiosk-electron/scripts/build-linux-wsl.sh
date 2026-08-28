#!/usr/bin/env bash
# Build the Ubuntu artifacts (.deb + .AppImage) inside WSL.
#
#   npm run dist:wsl            (from Windows; runs this in the "Ubuntu" distro)
#   bash scripts/build-linux-wsl.sh   (from inside WSL)
#
# Sources are copied to a Linux-side directory (node_modules on /mnt/c is slow and
# the Windows node_modules contains the Windows Electron binary), built there, and
# the artifacts are copied back to kiosk-electron/dist/.
set -euo pipefail

SRC="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
BUILD="${KIOSK_BUILD_DIR:-$HOME/build/datenkrake-kiosk}"
NODE_VERSION="${NODE_VERSION:-22.12.0}"

# Ignore Windows binaries leaking in through WSL interop (npm.cmd, node.exe, …).
export PATH="/usr/local/bin:/usr/bin:/bin:/usr/sbin:/sbin"

if ! command -v node >/dev/null || [[ "$(node -v)" != v22* ]]; then
  echo "installing node v$NODE_VERSION to /usr/local"
  tmp=$(mktemp -d)
  curl -fsSL "https://nodejs.org/dist/v$NODE_VERSION/node-v$NODE_VERSION-linux-x64.tar.xz" -o "$tmp/node.tar.xz"
  tar -xJf "$tmp/node.tar.xz" -C /usr/local --strip-components=1
  rm -rf "$tmp"
fi
echo "node $(node -v), npm $(npm -v)"

mkdir -p "$BUILD"
rsync -a --delete \
  --exclude node_modules --exclude dist --exclude '.git' \
  "$SRC/" "$BUILD/"

cd "$BUILD"
rm -rf dist
if [[ -f package-lock.json ]]; then npm ci --no-audit --no-fund; else npm install --no-audit --no-fund; fi
npx electron-builder --linux deb AppImage

mkdir -p "$SRC/dist"
cp -v dist/*.deb dist/*.AppImage "$SRC/dist/"
echo
echo "artifacts in $SRC/dist:"
ls -la "$SRC/dist"/*.deb "$SRC/dist"/*.AppImage
