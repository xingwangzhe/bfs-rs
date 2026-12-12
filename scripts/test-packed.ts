// Run on Linux x64 GNU after napi artifacts, outside the source tree.
// npm pack --ignore-scripts deliberately avoids the publishing lifecycle.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { renameSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const cwd = mkdtempSync(join(tmpdir(), "bfs-consumer-"));
try {
  for (const dir of ["npm/wasm32-wasi", ".", "npm/linux-x64-gnu"]) {
    const json = execFileSync("npm", ["pack", "--silent", "--json", "--ignore-scripts", resolve(dir)], { cwd, encoding: "utf8" });
    // npm 11 returns an array; npm 12 keys reports by package name.
    const [pack] = Object.values<{name: string; filename: string; files: {path: string}[]}>(JSON.parse(json));
    if (dir === "npm/wasm32-wasi") {
      writeFileSync(join(cwd, "package.json"), JSON.stringify({
        type: "module", private: true, optionalDependencies: { [pack.name]: "file:./" + pack.filename },
      }));
      execFileSync("npm", ["install", "--cpu=wasm32", "--ignore-scripts", "--no-audit", "--no-fund"], { cwd, stdio: "inherit" });
      continue;
    }
    const dest = join(cwd, "node_modules", pack.name);
    mkdirSync(dest, { recursive: true });
    execFileSync("tar", ["-xzf", pack.filename, "--strip-components=1", "-C", dest], { cwd });
    const binaries = pack.files.filter((file: { path: string }) => file.path.endsWith(".node"));
    assert.equal(binaries.length, dir === "." ? 0 : 1);
  }
  writeFileSync(join(cwd, "smoke.js"), `
    import assert from "node:assert/strict";
    import * as api from "@xingwangzhe/bfs-rs";
    assert.equal(api.__napiBindingTarget, process.argv[2]);
    assert.equal(Object.keys(api).length, 11);
    const g = api.createBfsGraph(Uint32Array.of(1,0), Uint32Array.of(0,1,2), 2);
    assert.equal(g.mergedHistogram().histogram[0], 2);
    assert.deepEqual(g.path(0,1).path, [0,1]);
  `);
  for (const runtime of ["node", "bun"]) {
    execFileSync(runtime, ["smoke.js", "native"], {
      cwd, stdio: "inherit",
      env: { ...process.env, NAPI_RS_FORCE_WASI: "", NAPI_RS_NATIVE_LIBRARY_PATH: "", NAPI_RS_ENFORCE_VERSION_CHECK: "1" },
    });
    console.log(runtime + " split-package ESM smoke passed");
  }
  for (const force of ["error", ""]) {
    if (!force) renameSync(join(cwd, "node_modules/@xingwangzhe/bfs-rs-linux-x64-gnu"), join(cwd, "removed-native"));
    execFileSync("node", ["smoke.js", "wasm32-wasi"], {
      cwd, stdio: "inherit", timeout: 30000,
      env: { ...process.env, NAPI_RS_NATIVE_LIBRARY_PATH: "", NAPI_RS_ENFORCE_VERSION_CHECK: "1", NAPI_RS_FORCE_WASI: force },
    });
    console.log("Node WASI " + (force ? "forced" : "fallback") + " passed");
  }
} finally {
  rmSync(cwd, { recursive: true, force: true });
}
