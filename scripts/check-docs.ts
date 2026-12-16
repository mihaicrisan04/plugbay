// Fails when the docs point at a repo file or a `mise run` task that does not exist.
// Run from anywhere: bun scripts/check-docs.ts (or `mise run check:docs`)
//
// What it checks, in AGENTS.md files, README.md files, CONTRIBUTING.md, skills and docs/:
// - every relative markdown link, resolved from the doc's folder
// - every word that looks like a repo path (backticked or not, outside code fences): it counts
//   when its first segment exists at the repo root or next to the doc, and must then exist there.
//   A path starting `src/`, `tests/` or `examples/` with no such folder next to the doc must
//   name `apps/cli/` (docs/decisions excepted). Words with globs, placeholders, URLs, `~`, `$`, a leading `/`, `./` or `../` are skipped
// - every `mise run <task>`, code fences included, against the tasks in mise.toml
// What it does not check: paths inside code fences, anchors, words without a `/`, paths git
// ignores (local-only, never in a fresh checkout), and apps/web/archive (historical prototypes).
import { existsSync, readFileSync } from "node:fs";
import { join, posix } from "node:path";
import { $ } from "bun";

const DOCS = [
  "**/AGENTS.md",
  "**/README.md",
  "CONTRIBUTING.md",
  ".agents/skills/*/SKILL.md",
  "docs/**/*.md",
]
  .map((glob) => `:(glob)${glob}`)
  .concat(":(exclude)apps/web/archive");

// globs, placeholders, URLs, home, variables, absolute or dot-relative paths, ellipses
const NOT_A_PATH = /[*<>{}$…]|\.\.\.|^[~/]|^\.\.?\/|:\/\/|^-/;
// built or installed locally, never in a fresh checkout
const LOCAL_ONLY = /^(target|node_modules|\.git)(\/|$)/;
// `src/main.rs:12`, `docs/x.md#heading`, and the punctuation prose puts around a word
const SUFFIX = /(:\d[\d-]*|#.*)$/;
const LEADING = /^[("'[]+/;
const TRAILING = /[)"'\],.;:!?]+$/;
// the CLI's folders, which moved under apps/cli; decisions are history and keep the old paths
const CLI_FOLDER = /^(src|tests|examples)$/;
const HISTORY = /^docs\/decisions(\/|$)/;

/** Repo-relative paths are posix and normalised; `exists` answers for one of them. */
export type Exists = (path: string) => boolean;

export function docProblems(
  doc: string,
  text: string,
  exists: Exists,
  tasks: Set<string>,
): string[] {
  const folder = posix.dirname(doc);
  const problems: string[] = [];
  let fenced = false;
  text.split("\n").forEach((line, index) => {
    const at = `${doc}:${index + 1}`;
    for (const [, task] of line.matchAll(/mise run (?:-\S+ )*([^\s`'"]+)/g)) {
      const name = task?.replace(TRAILING, "") ?? "";
      if (!NOT_A_PATH.test(name) && !tasks.has(name)) {
        problems.push(`${at}: no mise task ${name}`);
      }
    }
    if (line.trimStart().startsWith("```")) fenced = !fenced;
    if (fenced) return;

    for (const [, target] of line.matchAll(/\]\(([^)\s]+)[^)]*\)/g)) {
      const problem = linkProblem(folder, target ?? "", exists);
      if (problem) problems.push(`${at}: ${problem}`);
    }
    const prose = line.replace(/\]\([^)]*\)/g, "]");
    for (const word of prose.split(/[\s`]+/)) {
      const problem = pathProblem(folder, word, exists);
      if (problem) problems.push(`${at}: ${problem}`);
    }
  });
  return problems;
}

function linkProblem(
  folder: string,
  target: string,
  exists: Exists,
): string | undefined {
  if (/^([a-z]+:|#)/i.test(target)) return; // a URL, mailto or an anchor in the same doc
  const path = posix.normalize(
    posix.join(folder, target.replace(/[#?].*$/, "")),
  );
  if (path.startsWith("../")) return `link ${target} leaves the repo`;
  if (!exists(path.replace(/\/$/, ""))) return `broken link ${target}`;
}

function pathProblem(
  folder: string,
  word: string,
  exists: Exists,
): string | undefined {
  const path = word
    .replace(LEADING, "")
    .replace(TRAILING, "")
    .replace(SUFFIX, "")
    .replace(/\/$/, "");
  if (!path.includes("/") || NOT_A_PATH.test(path) || LOCAL_ONLY.test(path)) {
    return;
  }
  const first = path.split("/")[0] ?? "";
  if (
    CLI_FOLDER.test(first) &&
    !exists(posix.join(folder, first)) &&
    !HISTORY.test(folder)
  ) {
    return `${path} should be apps/cli/${path}`;
  }
  const bases = ["", folder === "." ? "" : folder]
    .filter((base, i, all) => all.indexOf(base) === i)
    .filter((base) => exists(posix.join(base, first)));
  if (bases.length && !bases.some((base) => exists(posix.join(base, path)))) {
    return `no ${path}`;
  }
}

if (import.meta.main) {
  const root = join(import.meta.dir, "..");
  const docs = (
    await $`git ls-files --cached --others --exclude-standard -- ${DOCS}`
      .cwd(root)
      .text()
  )
    .split("\n")
    .filter((doc) => doc && existsSync(join(root, doc)));
  const tasks = new Set(
    Object.keys(
      (
        Bun.TOML.parse(readFileSync(join(root, "mise.toml"), "utf8")) as {
          tasks: Record<string, unknown>;
        }
      ).tasks,
    ),
  );
  // the trailing `/` lets a pattern like `docs/research/` match a folder that is not there
  const ignoredByGit = (path: string) =>
    [path, `${path}/`].some(
      (candidate) =>
        Bun.spawnSync(["git", "check-ignore", "--quiet", candidate], {
          cwd: root,
        }).exitCode === 0,
    );
  const exists: Exists = (path) =>
    existsSync(join(root, path)) || ignoredByGit(path);
  const problems = docs.flatMap((doc) =>
    docProblems(doc, readFileSync(join(root, doc), "utf8"), exists, tasks),
  );

  console.log(`check-docs: ${docs.length} docs checked`);
  if (problems.length) {
    console.error(problems.join("\n"));
    process.exit(1);
  }
}
