import { expect, test } from "bun:test";
import { type Edge, jsViolations, rustViolations } from "./check-deps";

const members = [
  "plugbay",
  "plugbay-gateway",
  "plugbay-router",
  "plugbay-oauth",
  "plugbay-vault",
  "plugbay-core",
  "plugbay-protocol",
  "plugbay-testing",
];

function check(edge: Edge): string[] {
  return rustViolations(members, [edge]);
}

test("a downward edge is allowed, also across layers", () => {
  expect(
    check({ from: "plugbay-router", to: "plugbay-oauth", kind: "normal" }),
  ).toEqual([]);
  expect(
    check({ from: "plugbay-gateway", to: "plugbay-core", kind: "normal" }),
  ).toEqual([]);
});

test("an upward edge is named with the rule", () => {
  expect(
    check({ from: "plugbay-core", to: "plugbay-router", kind: "normal" }),
  ).toEqual([
    "plugbay-core → plugbay-router (normal): dependencies point downward only: apps → router → oauth, vault → core → protocol (no same-layer edges)",
  ]);
});

test("a sideways edge between oauth and vault is not allowed", () => {
  expect(
    check({ from: "plugbay-oauth", to: "plugbay-vault", kind: "normal" }),
  ).toHaveLength(1);
});

test("an upward dev-dependency is not allowed either", () => {
  expect(
    check({ from: "plugbay-core", to: "plugbay-router", kind: "dev" }),
  ).toHaveLength(1);
});

test("cli and gateway never depend on each other", () => {
  expect(
    check({ from: "plugbay", to: "plugbay-gateway", kind: "normal" }),
  ).toEqual([
    "plugbay → plugbay-gateway (normal): cli and gateway never import each other; move what both need down into a crate",
  ]);
  expect(
    check({ from: "plugbay-gateway", to: "plugbay", kind: "dev" }),
  ).toHaveLength(1);
});

test("a crate never depends on an app", () => {
  expect(
    check({ from: "plugbay-router", to: "plugbay", kind: "normal" }),
  ).toEqual([
    "plugbay-router → plugbay (normal): nothing depends on an app; move what is shared down into a crate",
  ]);
});

test("testing is allowed as a dev-dependency only", () => {
  expect(
    check({ from: "plugbay-core", to: "plugbay-testing", kind: "dev" }),
  ).toEqual([]);
  expect(
    check({ from: "plugbay-core", to: "plugbay-testing", kind: "normal" }),
  ).toEqual([
    "plugbay-core → plugbay-testing (normal): plugbay-testing is only ever a dev-dependency",
  ]);
  expect(
    check({ from: "plugbay", to: "plugbay-testing", kind: "build" }),
  ).toHaveLength(1);
});

test("testing may depend on any crate", () => {
  expect(
    check({ from: "plugbay-testing", to: "plugbay-router", kind: "normal" }),
  ).toEqual([]);
});

test("an external dependency is not checked", () => {
  expect(check({ from: "plugbay-core", to: "serde", kind: "normal" })).toEqual(
    [],
  );
});

test("a member missing from the table fails until it is placed", () => {
  expect(rustViolations([...members, "plugbay-billing"], [])).toEqual([
    "plugbay-billing: not in the layer table at the top of scripts/check-deps.ts; place every new crate in a layer deliberately",
  ]);
});

test("JS packages may depend only on the api client among workspace packages", () => {
  const packages = [
    { name: "@plugbay/api-client", dependencies: [] },
    { name: "@plugbay/dashboard", dependencies: ["@plugbay/api-client"] },
    { name: "@plugbay/web", dependencies: ["@plugbay/dashboard", "astro"] },
  ];
  expect(jsViolations(packages)).toEqual([
    "@plugbay/web → @plugbay/dashboard: JS packages depend on no workspace package but @plugbay/api-client; apps never import each other",
  ]);
});
