// Does a new copy of `template/` work? The two Deploy buttons copy that folder alone, and an install at this
// repository's root cannot answer: it uses the root's lock file. So this copies the folder to a place outside
// the repository and does there what the buttons do: `npm ci`, the types, the Vercel build, the Worker's
// build, and a deploy that stops before the upload (no account). Run it with `npm run test:template`.

import { cpSync, mkdtempSync, rmSync } from "node:fs";
import { execSync } from "node:child_process";
import { tmpdir } from "node:os";
import { basename, join } from "node:path";
import { fileURLToPath } from "node:url";

const template = fileURLToPath(new URL("../template", import.meta.url));
const copy = mkdtempSync(join(tmpdir(), "nano-unlock-template-"));
// What a build or an owner leaves there, and Git does not carry.
const LEFT = /^(node_modules|\.next|\.open-next|\.wrangler|\.vercel|\.env|\.env\.local|\.dev\.vars|next-env\.d\.ts|.*\.tsbuildinfo)$/;

try {
  cpSync(template, copy, { recursive: true, filter: (from) => from === template || !LEFT.test(basename(from)) });
  // `npm ci` refuses a lock file that does not agree with package.json; the adapter refuses a Next.js that it
  // cannot run (its peer range).
  for (const command of ["npm ci", "npm run typecheck", "npm run build", "npx --no-install opennextjs-cloudflare build", "npx --no-install wrangler deploy --dry-run"]) {
    console.log(`\n== ${command}`);
    execSync(command, { cwd: copy, stdio: "inherit" });
  }
  console.log("\nA new copy of the template installs and builds.");
} catch {
  console.error("\nFAIL: a new copy of the template does not work. The Deploy buttons are broken.");
  process.exitCode = 1;
} finally {
  rmSync(copy, { recursive: true, force: true });
}
