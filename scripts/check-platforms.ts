// Run before publishing: a local native binary must not mask a missing package.
import { targets, nativeTarget } from "../src/targets";
import assert from "node:assert/strict";
import { readFileSync, lstatSync } from "node:fs";

const read = (path: string) => JSON.parse(readFileSync(path, "utf8"));
const pkg = read("package.json");
assert.equal(pkg.type, "module");
assert.equal(pkg.main, "index.js");
assert.deepEqual(pkg.files.toSorted(), ["index.d.ts", "index.js"]);
assert.equal(Object.keys(pkg.optionalDependencies).length, pkg.napi.targets.length);
assert.deepEqual(pkg.napi.targets.toSorted(), Object.keys(targets).sort());
for (const label of Object.values(targets)) {
  const [platform, cpu, abi] = label.split("-");
  const dir = "npm/" + label;
  const binary = read(dir + "/package.json");
  assert.equal(binary.name, pkg.name + "-" + label);
  assert.equal(binary.version, pkg.version);
  assert.ok(["workspace:*", pkg.version].includes(pkg.optionalDependencies[binary.name]));
  if (label === "wasm32-wasi") {
    assert.deepEqual(binary.cpu, ["wasm32"]);
    assert.equal(binary.os, undefined);
    assert.equal(binary.main, "bfs-rs.wasi.cjs");
    assert.deepEqual(binary.files.toSorted(), [
      "bfs-rs.wasm32-wasi.wasm", "bfs-rs.wasi.cjs", "bfs-rs.wasi.d.cts",
      "bfs-rs.wasi-browser.js", "wasi-worker.mjs", "wasi-worker-browser.mjs",
    ].sort());
  } else {
    assert.equal(nativeTarget(platform, cpu, () => abi === "musl" ? "musl" : "gnu"), label);
    assert.deepEqual(binary.os, [platform]);
    assert.deepEqual(binary.cpu, [cpu]);
    if (platform === "linux" && cpu !== "arm") assert.deepEqual(binary.libc, [abi === "gnu" ? "glibc" : abi]);
    assert.equal(binary.main, pkg.napi.binaryName + "." + label + ".node");
    assert.deepEqual(binary.files, [binary.main]);
  }
  if (process.argv.includes("--artifacts")) for (const file of binary.files) {
    const stat = lstatSync(dir + "/" + file);
    assert.ok(stat.isFile() && stat.size > 0, file);
  }
}
