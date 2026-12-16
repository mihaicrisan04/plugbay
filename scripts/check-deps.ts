// Fails when a workspace dependency breaks the monorepo rules ("Monorepo layout", Rules, in
// docs/decisions/2026-12-16-v1-cloud-gateway-and-monorepo.md). Reads `cargo metadata` and the JS
// workspace's package.json files.
// Run from anywhere: bun scripts/check-deps.ts (or `mise run check:deps`)
import { join } from "node:path";

// Dependencies point downward only: apps → router → oauth, vault → core → protocol.
// A crate may depend only on crates in a lower layer, so same-layer edges (oauth ↔ vault)
// and the two apps depending on each other are not allowed. A new crate fails the check
// until it is placed here.
export const RUST_LAYERS: string[][] = [
  ["plugbay", "plugbay-gateway"],
  ["plugbay-router"],
  ["plugbay-oauth", "plugbay-vault"],
  ["plugbay-core"],
  ["plugbay-protocol"],
];
export const RUST_APPS = RUST_LAYERS[0] ?? [];

// Test support may depend on any crate, but is only ever a dev-dependency of others.
export const DEV_ONLY_CRATE = "plugbay-testing";

// TypeScript talks to Rust only through the generated client: the one workspace package a JS
// package may depend on. Apps never import each other.
export const JS_BRIDGE = "@plugbay/api-client";

const DOWNWARD_ONLY =
  "dependencies point downward only: apps → router → oauth, vault → core → protocol (no same-layer edges)";

export type DependencyKind = "normal" | "dev" | "build";
export type Edge = { from: string; to: string; kind: DependencyKind };

function layerOf(name: string): number | undefined {
  const layer = RUST_LAYERS.findIndex((names) => names.includes(name));
  return layer === -1 ? undefined : layer;
}

function describe(edge: Edge): string {
  return `${edge.from} → ${edge.to} (${edge.kind})`;
}

/** Every rule an edge between Rust workspace members breaks. */
export function rustViolations(members: string[], edges: Edge[]): string[] {
  const violations: string[] = [];
  for (const member of members) {
    if (member !== DEV_ONLY_CRATE && layerOf(member) === undefined) {
      violations.push(
        `${member}: not in the layer table at the top of scripts/check-deps.ts; place every new crate in a layer deliberately`,
      );
    }
  }
  for (const edge of edges) {
    if (!members.includes(edge.to)) continue;
    const violation = rustEdgeViolation(edge);
    if (violation) violations.push(`${describe(edge)}: ${violation}`);
  }
  return violations;
}

function rustEdgeViolation(edge: Edge): string | undefined {
  if (edge.to === DEV_ONLY_CRATE) {
    return edge.kind === "dev"
      ? undefined
      : `${DEV_ONLY_CRATE} is only ever a dev-dependency`;
  }
  if (RUST_APPS.includes(edge.to)) {
    return RUST_APPS.includes(edge.from)
      ? "cli and gateway never import each other; move what both need down into a crate"
      : "nothing depends on an app; move what is shared down into a crate";
  }
  if (edge.from === DEV_ONLY_CRATE) return undefined;
  const from = layerOf(edge.from);
  const to = layerOf(edge.to);
  if (from === undefined || to === undefined) return undefined; // reported as an unknown member
  return to > from ? undefined : DOWNWARD_ONLY;
}

export type JsPackage = { name: string; dependencies: string[] };

/** Every JS workspace package that depends on a workspace package other than the bridge. */
export function jsViolations(packages: JsPackage[]): string[] {
  const workspaceNames = packages.map((jsPackage) => jsPackage.name);
  const violations: string[] = [];
  for (const jsPackage of packages) {
    for (const dependency of jsPackage.dependencies) {
      if (workspaceNames.includes(dependency) && dependency !== JS_BRIDGE) {
        violations.push(
          `${jsPackage.name} → ${dependency}: JS packages depend on no workspace package but ${JS_BRIDGE}; apps never import each other`,
        );
      }
    }
  }
  return violations;
}

type CargoMetadata = {
  packages: {
    name: string;
    dependencies: { name: string; kind: "dev" | "build" | null }[];
  }[];
};

const ROOT = join(import.meta.dir, "..");

function readRust(): { members: string[]; edges: Edge[] } {
  const cargo = Bun.spawnSync(
    ["cargo", "metadata", "--format-version", "1", "--no-deps"],
    { cwd: ROOT },
  );
  if (cargo.exitCode !== 0) {
    throw new Error(`cargo metadata failed:\n${cargo.stderr.toString()}`);
  }
  const metadata = JSON.parse(cargo.stdout.toString()) as CargoMetadata;
  const members = metadata.packages.map((rustPackage) => rustPackage.name);
  const edges = metadata.packages.flatMap((rustPackage) =>
    rustPackage.dependencies.map(
      (dependency): Edge => ({
        from: rustPackage.name,
        to: dependency.name,
        kind: dependency.kind ?? "normal",
      }),
    ),
  );
  return { members, edges };
}

type PackageJson = {
  name?: string;
  workspaces?: string[];
  dependencies?: Record<string, string>;
  devDependencies?: Record<string, string>;
  peerDependencies?: Record<string, string>;
  optionalDependencies?: Record<string, string>;
};

async function readJs(): Promise<JsPackage[]> {
  const root = (await Bun.file(
    join(ROOT, "package.json"),
  ).json()) as PackageJson;
  const packages: JsPackage[] = [];
  for (const pattern of root.workspaces ?? []) {
    for (const path of new Bun.Glob(`${pattern}/package.json`).scanSync(ROOT)) {
      const manifest = (await Bun.file(join(ROOT, path)).json()) as PackageJson;
      packages.push({
        name: manifest.name ?? path,
        dependencies: Object.keys({
          ...manifest.dependencies,
          ...manifest.devDependencies,
          ...manifest.peerDependencies,
          ...manifest.optionalDependencies,
        }),
      });
    }
  }
  return packages;
}

if (import.meta.main) {
  const rust = readRust();
  const js = await readJs();
  if (js.length === 0) {
    console.error(
      "check-deps: found no JS workspace packages; the workspaces in package.json match nothing",
    );
    process.exit(1);
  }
  const violations = [
    ...rustViolations(rust.members, rust.edges),
    ...jsViolations(js),
  ];
  if (violations.length > 0) {
    for (const violation of violations) {
      console.error(`check-deps: ${violation}`);
    }
    console.error(
      "check-deps: the rules are in docs/decisions/2026-12-16-v1-cloud-gateway-and-monorepo.md, Monorepo layout",
    );
    process.exit(1);
  }
  console.log(
    `check-deps: ${rust.members.length} crates and ${js.length} JS packages, every workspace edge follows the layers`,
  );
}
