"use client";

import { useSyncExternalStore } from "react";
import {
  clearState,
  emptyState,
  loadState,
  saveState,
  STORAGE_KEY,
  type StoredState,
} from "./storage";

/*
 * A tiny external store over localStorage. Components read with useStoredState()
 * and write with updateState(). Changes in another tab arrive via the "storage" event.
 */

const SERVER_STATE: StoredState = emptyState();
let cache: StoredState | null = null;
let lastWriteFailed = false;
const listeners = new Set<() => void>();

const browserStore = () => (typeof window === "undefined" ? null : window.localStorage);

function emit() {
  for (const l of listeners) l();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (e: StorageEvent) => {
    if (e.key === STORAGE_KEY || e.key === null) {
      cache = null;
      listener();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

function getSnapshot(): StoredState {
  if (cache) return cache;
  const store = browserStore();
  cache = store ? loadState(store) : emptyState();
  return cache;
}

const getServerSnapshot = () => SERVER_STATE;

export function useStoredState(): StoredState {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

const noopSubscribe = () => () => {};

/** True after hydration in the browser. Use it to avoid showing "empty" states before data loads. */
export function useHydrated(): boolean {
  return useSyncExternalStore(noopSubscribe, () => true, () => false);
}

export function updateState(fn: (s: StoredState) => StoredState): void {
  const next = fn(getSnapshot());
  cache = next;
  const store = browserStore();
  lastWriteFailed = store ? !saveState(store, next) : true;
  emit();
}

export function resetAllData(): void {
  const store = browserStore();
  if (store) clearState(store);
  cache = emptyState();
  emit();
}

export const storageWriteFailed = () => lastWriteFailed;
