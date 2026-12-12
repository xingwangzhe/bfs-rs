// src/targets.ts
function nativeTarget(platform, arch, linuxAbi) {
  const base = platform + "-" + arch;
  if (platform === "android" && arch === "arm")
    return base + "-eabi";
  if (platform === "win32")
    return base + "-msvc";
  if (platform !== "linux")
    return base;
  const abi = linuxAbi();
  return base + "-" + (arch === "arm" && abi === "gnu" ? "gnueabihf" : abi);
}

// src/bridge.ts
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
// package.json
var version = "0.3.5";
var optionalDependencies = {
  "@xingwangzhe/bfs-rs-android-arm-eabi": "workspace:*",
  "@xingwangzhe/bfs-rs-android-arm64": "workspace:*",
  "@xingwangzhe/bfs-rs-darwin-arm64": "workspace:*",
  "@xingwangzhe/bfs-rs-darwin-x64": "workspace:*",
  "@xingwangzhe/bfs-rs-freebsd-x64": "workspace:*",
  "@xingwangzhe/bfs-rs-linux-arm-gnueabihf": "workspace:*",
  "@xingwangzhe/bfs-rs-linux-arm64-gnu": "workspace:*",
  "@xingwangzhe/bfs-rs-linux-arm64-musl": "workspace:*",
  "@xingwangzhe/bfs-rs-linux-x64-gnu": "workspace:*",
  "@xingwangzhe/bfs-rs-linux-x64-musl": "workspace:*",
  "@xingwangzhe/bfs-rs-wasm32-wasi": "workspace:*",
  "@xingwangzhe/bfs-rs-win32-arm64-msvc": "workspace:*",
  "@xingwangzhe/bfs-rs-win32-ia32-msvc": "workspace:*",
  "@xingwangzhe/bfs-rs-win32-x64-msvc": "workspace:*"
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
function resolveTarget(target) {
  const env = process.env;
  const pkg = "@xingwangzhe/bfs-rs-" + target;
  if (!Object.hasOwn(optionalDependencies, pkg))
    throw new Error("Unsupported bfs-rs target: " + target);
  const local = target === "wasm32-wasi" ? "./bfs-rs.wasi.cjs" : "./bfs-rs." + target + ".node";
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
function binding() {
  const { NAPI_RS_NATIVE_LIBRARY_PATH: override, NAPI_RS_FORCE_WASI: force, NAPI_RS_WASI_FLAVOR: flavor } = process.env;
  if (flavor && flavor !== "wasm32-wasi")
    throw new Error("Unsupported WASI flavor: " + flavor);
  const wasm = () => resolveTarget("wasm32-wasi");
  const native = () => override ? load(override) : resolveTarget(nativeTarget(process.platform, process.arch, linuxAbi));
  const strict = force === "error" || Boolean(flavor);
  const preferWasi = strict || force === "true";
  const errors = [];
  for (const attempt of strict ? [wasm] : preferWasi ? [wasm, native] : [native, wasm]) {
    try {
      return attempt();
    } catch (error) {
      errors.push(error);
    }
  }
  throw new AggregateError(errors, "Cannot load bfs-rs. Enable optional dependencies or install WASI: npm install --cpu=wasm32 @xingwangzhe/bfs-rs@" + version);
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
