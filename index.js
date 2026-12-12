// src/bridge.ts
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
// package.json
var version = "0.3.4";
var optionalDependencies = {
  "@xingwangzhe/bfs-rs-linux-x64-gnu": "workspace:*",
  "@xingwangzhe/bfs-rs-win32-x64-msvc": "workspace:*",
  "@xingwangzhe/bfs-rs-linux-x64-musl": "workspace:*",
  "@xingwangzhe/bfs-rs-linux-arm64-gnu": "workspace:*",
  "@xingwangzhe/bfs-rs-darwin-arm64": "workspace:*",
  "@xingwangzhe/bfs-rs-darwin-x64": "workspace:*"
};

// src/bridge.ts
var load = createRequire(import.meta.url);
function linuxAbi() {
  try {
    return readFileSync("/usr/bin/ldd", "utf8").includes("musl") ? "musl" : "gnu";
  } catch {
    const report = process.report?.getReport();
    return report?.sharedObjects?.some((path) => /(?:ld-|libc\.)musl/.test(path)) ? "musl" : "gnu";
  }
}
function binding() {
  const env = process.env;
  if (env.NAPI_RS_FORCE_WASI === "error" || env.NAPI_RS_WASI_FLAVOR) {
    throw new Error("bfs-rs ships native binaries only; no WASI target is packaged");
  }
  if (env.NAPI_RS_NATIVE_LIBRARY_PATH)
    return load(env.NAPI_RS_NATIVE_LIBRARY_PATH);
  const { arch, platform } = process;
  const abi = platform === "linux" ? "-" + linuxAbi() : platform === "win32" ? "-msvc" : "";
  const target = platform + "-" + arch + abi;
  const pkg = "@xingwangzhe/bfs-rs-" + target;
  if (!Object.hasOwn(optionalDependencies, pkg))
    throw new Error("Unsupported bfs-rs target: " + target);
  const local = "./bfs-rs." + target + ".node";
  try {
    return load(local);
  } catch (error) {
    if (error.code !== "MODULE_NOT_FOUND")
      throw error;
  }
  const enforce = env.NAPI_RS_ENFORCE_VERSION_CHECK;
  if (enforce && enforce !== "0") {
    const installed = load(pkg + "/package.json").version;
    if (installed.split("+")[0] !== version.split("+")[0]) {
      throw new Error("Native binding package version mismatch: " + installed + " vs " + version);
    }
  }
  return load(pkg);
}
var native = binding();
var __napiBindingTarget = native.__napiBindingTarget ?? "native";
var {
  BfsGraph,
  bfsAll,
  bfsAllHistogram,
  bfsBatch,
  bfsBatchHistogram,
  bfsMergedHistogram,
  bfsOne,
  bfsOneHistogram,
  bfsPath,
  createBfsGraph
} = native;
export {
  BfsGraph,
  __napiBindingTarget,
  bfsAll,
  bfsAllHistogram,
  bfsBatch,
  bfsBatchHistogram,
  bfsMergedHistogram,
  bfsOne,
  bfsOneHistogram,
  bfsPath,
  createBfsGraph
};
