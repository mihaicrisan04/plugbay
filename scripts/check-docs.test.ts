import { expect, test } from "bun:test";
import { docProblems } from "./check-docs";

const files = new Set([
  "docs",
  "docs/roadmap.md",
  "docs/decisions",
  "docs/decisions/2026-12-16-v1.md",
  "apps",
  "apps/cli",
  "apps/cli/src",
  "apps/cli/src/main.rs",
]);
const exists = (path: string) => files.has(path);
const tasks = new Set(["check", "cli"]);

function problems(doc: string, text: string): string[] {
  return docProblems(doc, text, exists, tasks);
}

test("a backticked path that is gone is reported with its line", () => {
  expect(problems("AGENTS.md", "intro\nsee `docs/gone.md`")).toEqual([
    "AGENTS.md:2: no docs/gone.md",
  ]);
});

test("a bare path in prose counts too", () => {
  expect(problems("crates/core/README.md", "(docs/gone.md, v1)")).toEqual([
    "crates/core/README.md:1: no docs/gone.md",
  ]);
});

test("relative links resolve from the doc's folder", () => {
  expect(
    problems("docs/roadmap.md", "[v1](decisions/2026-12-16-v1.md)"),
  ).toEqual([]);
  expect(problems("docs/roadmap.md", "[gone](gone.md#vision)")).toEqual([
    "docs/roadmap.md:1: broken link gone.md#vision",
  ]);
  expect(problems("docs/roadmap.md", "[up](../../x.md)")).toEqual([
    "docs/roadmap.md:1: link ../../x.md leaves the repo",
  ]);
});

test("urls, anchors, globs, placeholders and outside paths are skipped", () => {
  const text = [
    "[site](https://example.com/docs/x.md) [here](#vision)",
    "`docs/*.md` `docs/decisions/YYYY-<slug>.md` `~/docs/x` `/docs/x`",
    "`$HOME/docs/x` `./docs/x` github.com/docs/x",
  ].join("\n");
  expect(problems("README.md", text)).toEqual([]);
});

test("a path whose first segment is unknown is not checked", () => {
  expect(problems("README.md", "`lib/report.rs` and state/index.toml")).toEqual(
    [],
  );
});

test("a path next to the doc is checked from the doc's folder", () => {
  expect(problems("apps/cli/AGENTS.md", "`src/main.rs`")).toEqual([]);
  expect(problems("apps/cli/AGENTS.md", "`src/gone.rs`")).toEqual([
    "apps/cli/AGENTS.md:1: no src/gone.rs",
  ]);
});

test("paths in code fences are skipped, mise tasks are not", () => {
  const text = ["```sh", "cat docs/gone.md", "mise run nope", "```"].join("\n");
  expect(problems("AGENTS.md", text)).toEqual([
    "AGENTS.md:3: no mise task nope",
  ]);
});

test("mise tasks are matched after flags and trailing punctuation", () => {
  expect(
    problems(
      "AGENTS.md",
      "run `mise run -q cli -- ls`, then `mise run check`.",
    ),
  ).toEqual([]);
});

test("a CLI path without apps/cli is reported, except next to the CLI and in decisions", () => {
  expect(problems("crates/core/README.md", "`src/main.rs`")).toEqual([
    "crates/core/README.md:1: src/main.rs should be apps/cli/src/main.rs",
  ]);
  expect(problems("apps/cli/AGENTS.md", "`src/main.rs`")).toEqual([]);
  expect(problems("docs/decisions/2026-12-16-v1.md", "`src/x.rs`")).toEqual([]);
});
