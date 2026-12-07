"use client";

import { useSyncExternalStore } from "react";

type Snapshot = string | number | boolean | bigint | symbol | null | undefined;

const unsubscribe = () => {};
const subscribe = () => unsubscribe;

export function useClientValue<T extends Snapshot>(read: () => T, serverValue: T): T {
  return useSyncExternalStore(subscribe, read, () => serverValue);
}
