export function hasWebGL(): boolean {
  try {
    if (typeof window === "undefined" || !("WebGLRenderingContext" in window)) return false;
    const c = document.createElement("canvas");
    return !!(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    return false;
  }
}
