// The checks that decide whether a commit may be merged, run on this machine.
//
//   pnpm ci:local              every check, then the result is written on the commit in GitHub
//   pnpm ci:local --no-linux   skip the Linux leg (no Docker needed for it)
//   pnpm ci:local --amd64      also run the Linux leg on x64, emulated (slow)
//   pnpm ci:local --no-publish do not write the result on the commit
//   pnpm ci:local --only=e2e   run the named checks only (comma separated); never published
//
// It stands in for the GitHub Actions workflow, which costs minutes this project does not pay for.
// What it runs, and where:
//   this machine (macOS)   check · web build · api · e2e in Chromium, Firefox and WebKit · golden in three browsers
//   Linux, in Docker       check · golden in three browsers, on the commit itself (not on the working tree)
// Windows is not covered: nothing here can run it.
//
// The api and e2e checks get a database of their own, started for the run and removed after it.
import { execFileSync, spawn, spawnSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "../..");
const args = process.argv.slice(2);
const flag = (name) => args.includes(`--${name}`);
const only = args.find((a) => a.startsWith("--only="))?.slice(7).split(",");
const logs = join(root, ".ci-local");
mkdirSync(logs, { recursive: true });

const sh = (cmd, a, opts = {}) => execFileSync(cmd, a, { cwd: root, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], ...opts }).trim();
const quiet = (cmd, a) => spawnSync(cmd, a, { cwd: root, stdio: "ignore" }).status === 0;

const sha = sh("git", ["rev-parse", "HEAD"]);
const dirty = sh("git", ["status", "--porcelain"]) !== "";
const playwright = JSON.parse(readFileSync(join(root, "package.json"), "utf8")).devDependencies["@playwright/test"];
const pnpm = JSON.parse(readFileSync(join(root, "package.json"), "utf8")).packageManager;

/** Runs one check, with its output in a file, and says how it went. */
function run(name, cmd, a, env = {}) {
  return new Promise((resolve) => {
    const started = Date.now();
    const file = join(logs, `${name.replace(/[^a-z0-9]+/gi, "-")}.log`);
    let out = "";
    const child = spawn(cmd, a, { cwd: root, env: { ...process.env, CI: "", ...env } });
    child.stdout.on("data", (d) => { out += d; });
    child.stderr.on("data", (d) => { out += d; });
    child.on("close", (code) => {
      writeFileSync(file, out);
      const seconds = Math.round((Date.now() - started) / 1000);
      console.log(`${code === 0 ? "pass" : "FAIL"}  ${name.padEnd(28)} ${String(seconds).padStart(4)} s${code === 0 ? "" : `   see ${file}`}`);
      resolve({ name, ok: code === 0, seconds });
    });
  });
}

// ---- The database of the run ----
const DB_NAME = "ductila-ci-pg";
const DB_PORT = 54331;
const DB_URL = `postgres://postgres:dev@localhost:${DB_PORT}/strukt_test`;
function startDatabase() {
  // -v: the Postgres image keeps its data in an anonymous volume, which `rm -f` alone leaves behind (about 50 MB a run).
  quiet("docker", ["rm", "-f", "-v", DB_NAME]);
  sh("docker", ["run", "-d", "--name", DB_NAME, "-e", "POSTGRES_PASSWORD=dev", "-e", "POSTGRES_DB=strukt_test", "-p", `127.0.0.1:${DB_PORT}:5432`, "postgres:17-alpine"]);
  // Asked over TCP: during its first start Postgres answers on its socket before it listens on the network.
  for (let i = 0; i < 60; i++) {
    if (quiet("docker", ["exec", DB_NAME, "pg_isready", "-h", "127.0.0.1", "-U", "postgres", "-d", "strukt_test"])) return;
    spawnSync("sleep", ["1"]);
  }
  throw new Error("the database did not start");
}
const stopDatabase = () => quiet("docker", ["rm", "-f", "-v", DB_NAME]);

// ---- The Linux leg: the commit, copied into a container that has the three browsers ----
function linux(platform) {
  const image = `mcr.microsoft.com/playwright:v${playwright}-noble`;
  const script = [
    "set -e",
    "mkdir -p /work && cd /work && tar -xf /commit.tar",
    `npm install -g ${pnpm} >/dev/null 2>&1`,
    "pnpm config set store-dir /pnpm-store >/dev/null",
    "pnpm install --frozen-lockfile",
    "pnpm check",
    // No screen: the golden run uses no WebGL, and xvfb-run was seen to hang here before it started the command.
    "pnpm golden:browsers",
  ].join("\n");
  const tar = join(logs, "commit.tar");
  sh("git", ["archive", "--format=tar", "-o", tar, "HEAD"]);
  return run(`linux ${platform.split("/")[1]}: check, golden`, "docker", ["run", "--rm", "--platform", platform, "-v", `${tar}:/commit.tar:ro`, "-v", "ductila-ci-pnpm:/pnpm-store", image, "bash", "-c", script]);
}

// ---- The checks ----
const CHECKS = {
  check: () => run("check", "pnpm", ["check"]),
  build: () => run("web: typecheck, build", "pnpm", ["--filter", "@strukt/web", "typecheck"]).then((r) => (r.ok ? run("web: build", "pnpm", ["build:web"]) : r)),
  api: () => run("api", "pnpm", ["test:api"], { TEST_DATABASE_URL: DB_URL }),
  e2e: () => run("e2e: three browsers", "pnpm", ["test:e2e"], { TEST_DATABASE_URL: DB_URL }),
  golden: () => run("golden: three browsers", "pnpm", ["golden:browsers"]),
  linux: () => linux("linux/arm64"),
  amd64: () => linux("linux/amd64"),
};
const wanted = only ?? ["check", "build", "api", "e2e", "golden", ...(flag("no-linux") ? [] : ["linux"]), ...(flag("amd64") ? ["amd64"] : [])];
for (const name of wanted) if (!CHECKS[name]) { console.error(`no such check: ${name}. They are: ${Object.keys(CHECKS).join(", ")}`); process.exit(2); }

const needsDocker = wanted.some((n) => ["api", "e2e", "linux", "amd64"].includes(n));
if (needsDocker && !quiet("docker", ["info"])) { console.error("Docker is not running. The api, e2e and Linux checks need it."); process.exit(2); }

console.log(`commit ${sha.slice(0, 7)}${dirty ? "  (the working tree has changes that are not committed: the result will not be published)" : ""}`);
const results = [];
const needsDatabase = wanted.some((n) => n === "api" || n === "e2e");
try {
  if (needsDatabase) startDatabase();
  // One after another: the browsers and the build already use every core.
  for (const name of wanted) results.push(await CHECKS[name]());
} finally {
  if (needsDatabase) stopDatabase();
}

const failed = results.filter((r) => !r.ok);
const total = results.reduce((s, r) => s + r.seconds, 0);
console.log(`\n${failed.length === 0 ? "All passed" : `${failed.length} failed: ${failed.map((r) => r.name).join("; ")}`} in ${Math.round(total / 60)} min. Logs: ${logs}`);

// ---- The result, written on the commit so the pull request shows it ----
const full = !only && !flag("no-linux");
if (flag("no-publish") || only || dirty) {
  if (!flag("no-publish")) console.log("Not published: only a full run on a clean commit is.");
} else {
  const pushed = sh("git", ["branch", "-r", "--contains", sha]) !== "";
  if (!pushed) console.log("Not published: the commit is not on GitHub yet. Push it and run again with --only left out.");
  else {
    const repo = sh("gh", ["repo", "view", "--json", "nameWithOwner", "-q", ".nameWithOwner"]);
    const state = failed.length === 0 ? "success" : "failure";
    const what = failed.length === 0 ? `${results.length} checks passed on macOS${full ? " and Linux" : ""}, ${Math.round(total / 60)} min` : `failed: ${failed.map((r) => r.name).join("; ")}`.slice(0, 140);
    sh("gh", ["api", `repos/${repo}/statuses/${sha}`, "-f", `state=${state}`, "-f", `context=${full ? "ci/local" : "ci/local (no Linux)"}`, "-f", `description=${what}`]);
    console.log(`Published on ${sha.slice(0, 7)}: ${state}.`);
  }
}
process.exit(failed.length === 0 ? 0 : 1);
