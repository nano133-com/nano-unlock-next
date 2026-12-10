// Builds the Cloudflare Worker with the OpenNext adapter (`npm run preview`, `npm run deploy`).
//
// In a lone copy of this folder (the "Deploy" buttons) it only runs the adapter. Inside the nano-unlock-next
// repository, npm installs the tools one folder up, and the adapter takes the folder of the NEAREST lock file
// as the root of everything: with this folder's package-lock.json in place it would not find Next.js. So there
// the lock file, which only a lone copy uses, steps aside while the adapter runs, and comes back after it.

import { existsSync, renameSync, rmSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const folder = fileURLToPath(new URL("..", import.meta.url));
const lock = `${folder}package-lock.json`;
const aside = `${lock}.aside`;

const putBack = () => {
  if (existsSync(aside)) renameSync(aside, lock);
};
// A build that was killed leaves the file aside. If Git or npm has made the lock file again since then, that one is newer.
if (existsSync(lock)) rmSync(aside, { force: true });
else putBack();

// A stop (Ctrl-C) ends the adapter; this script still lives to put the file back.
for (const signal of ["SIGINT", "SIGTERM", "SIGHUP"]) process.on(signal, () => {});

if (!existsSync(`${folder}node_modules/next`) && existsSync(lock)) renameSync(lock, aside);
let result;
try {
  result = spawnSync("opennextjs-cloudflare", ["build"], { cwd: folder, stdio: "inherit", shell: process.platform === "win32" });
} finally {
  putBack();
}
if (result.error) console.error(result.error.message);
process.exit(result.status ?? 1);
