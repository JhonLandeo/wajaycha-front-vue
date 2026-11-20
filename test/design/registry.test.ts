import { describe, expect, it } from "vitest";
import { COMPONENT_REGISTRY } from "../../src/design/registry";

const RAW = import.meta.glob("../../src/components/*.vue", {
  query: "?raw",
  import: "default",
  eager: true,
}) as Record<string, string>;

const FILES = Object.keys(RAW)
  .map((file) => file.split("/").pop() ?? "")
  .sort();

const sourceOf = (name: string): string =>
  RAW[`../../src/components/${name}`] ?? "";

describe("component registry", () => {
  it("keeps every src/components file registered", () => {
    const registered = COMPONENT_REGISTRY.map((entry) => entry.name).sort();
    expect(registered).toEqual(FILES);
  });

  it("registers no duplicated names or paths", () => {
    const names = COMPONENT_REGISTRY.map((entry) => entry.name);
    const paths = COMPONENT_REGISTRY.map((entry) => entry.path);

    expect(new Set(names).size).toBe(names.length);
    expect(new Set(paths).size).toBe(paths.length);
  });

  it("points every entry at an existing file", () => {
    for (const entry of COMPONENT_REGISTRY) {
      expect(FILES, entry.name).toContain(entry.name);
      expect(entry.path, entry.name).toBe(`src/components/${entry.name}`);
    }
  });

  it("keeps stable, stateless primitives free of network and Pinia", () => {
    const pure = COMPONENT_REGISTRY.filter(
      (entry) =>
        entry.layer === "primitive" &&
        entry.status === "stable" &&
        !entry.stateful,
    );

    expect(pure.length).toBeGreaterThan(0);

    for (const entry of pure) {
      const source = sourceOf(entry.name);
      expect(source, entry.name).not.toMatch(
        /@\/repositories|@\/stores|from ["']axios["']|from ["']pinia["']/,
      );
      expect(source, entry.name).toMatch(/<script[^>]*lang="ts"/);
    }
  });
});
