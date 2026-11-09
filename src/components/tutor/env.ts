"use client";

import { useSyncExternalStore } from "react";

const QUERY = "(prefers-reduced-motion: reduce)";

function subscribeMotion(cb: () => void) {
  const mq = window.matchMedia(QUERY);
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
}

/** Live prefers-reduced-motion. Server and first paint assume reduced (no motion). */
export function useReducedMotion(): boolean {
  return useSyncExternalStore(
    subscribeMotion,
    () => window.matchMedia(QUERY).matches,
    () => true,
  );
}

let webgl: boolean | null = null;

/** Whether this browser can create a WebGL context. Checked once, then cached. */
export function hasWebGL(): boolean {
  if (webgl !== null) return webgl;
  try {
    const c = document.createElement("canvas");
    webgl = !!(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    webgl = false;
  }
  return webgl;
}

const noop = () => () => {};

/** WebGL support as a hook (false on the server and before hydration). */
export function useWebGL(): boolean {
  return useSyncExternalStore(noop, hasWebGL, () => false);
}
