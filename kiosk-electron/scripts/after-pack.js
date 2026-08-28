'use strict';
// electron-builder afterPack hook (Linux only): rename the real executable to
// <name>.bin and put build/launcher.sh in its place, so that /usr/bin/<name>
// (deb) and the AppImage entry point run the display/auth-aware wrapper.
const fs = require('node:fs');
const path = require('node:path');

exports.default = async function afterPack(context) {
  if (context.electronPlatformName !== 'linux') return;
  const exe = context.packager.executableName;
  const dir = context.appOutDir;
  const real = path.join(dir, exe);
  const bin = path.join(dir, exe + '.bin');
  if (!fs.existsSync(real)) throw new Error(`afterPack: ${real} not found`);
  fs.renameSync(real, bin);
  fs.copyFileSync(path.join(__dirname, '..', 'build', 'launcher.sh'), real);
  fs.chmodSync(real, 0o755);
  fs.chmodSync(bin, 0o755);
  console.log(`  • afterPack: ${exe} is now the launcher wrapper, real binary at ${exe}.bin`);
};
