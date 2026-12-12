// Labels must match @napi-rs/cli's platformArchABI names exactly.
export const targets: Record<string, string> = {
  "x86_64-pc-windows-msvc": "win32-x64-msvc",
  "i686-pc-windows-msvc": "win32-ia32-msvc",
  "aarch64-pc-windows-msvc": "win32-arm64-msvc",
  "x86_64-apple-darwin": "darwin-x64",
  "aarch64-apple-darwin": "darwin-arm64",
  "x86_64-unknown-linux-gnu": "linux-x64-gnu",
  "x86_64-unknown-linux-musl": "linux-x64-musl",
  "aarch64-unknown-linux-gnu": "linux-arm64-gnu",
  "aarch64-unknown-linux-musl": "linux-arm64-musl",
  "armv7-unknown-linux-gnueabihf": "linux-arm-gnueabihf",
  "aarch64-linux-android": "android-arm64",
  "armv7-linux-androideabi": "android-arm-eabi",
  "x86_64-unknown-freebsd": "freebsd-x64",
  "wasm32-wasip1-threads": "wasm32-wasi",
};

export function nativeTarget(platform: string, arch: string, linuxAbi: () => string): string {
  const base = platform + "-" + arch;
  if (platform === "android" && arch === "arm") return base + "-eabi";
  if (platform === "win32") return base + "-msvc";
  if (platform !== "linux") return base;
  const abi = linuxAbi();
  return base + "-" + (arch === "arm" && abi === "gnu" ? "gnueabihf" : abi);
}
