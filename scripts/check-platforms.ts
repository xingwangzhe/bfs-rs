// Run before publishing: a local native binary must not mask a missing package.
import assert from "node:assert/strict";
import { readFileSync, statSync } from "node:fs";

const read = (path: string) => JSON.parse(readFileSync(path, "utf8"));
const pkg = read("package.json");
assert.equal(pkg.type, "module");
assert.equal(pkg.main, "index.js");
assert.deepEqual(pkg.files.toSorted(), ["index.d.ts", "index.js"]);
assert.equal(Object.keys(pkg.optionalDependencies).length, pkg.napi.targets.length);
for (const target of pkg.napi.targets as string[]) {
  const [arch, , os, abi] = target.split("-");
  const cpu = new Map([["x86_64", "x64"], ["aarch64", "arm64"]]).get(arch);
  assert.ok(cpu);
  const platform = os === "windows" ? "win32" : os;
  const label = [platform, cpu, abi].filter(Boolean).join("-");
  const dir = "npm/" + label;
  const binary = read(dir + "/package.json");
  assert.equal(binary.name, pkg.name + "-" + label);
  assert.equal(binary.version, pkg.version);
  assert.ok(["workspace:*", pkg.version].includes(pkg.optionalDependencies[binary.name]));
  assert.deepEqual(binary.os, [platform]);
  assert.deepEqual(binary.cpu, [cpu]);
  if (os === "linux") assert.deepEqual(binary.libc, [abi === "gnu" ? "glibc" : abi]);
  assert.equal(binary.main, pkg.napi.binaryName + "." + label + ".node");
  assert.deepEqual(binary.files, [binary.main]);
  if (process.argv.includes("--artifacts")) assert.ok(statSync(dir + "/" + binary.main).size > 0);
}
