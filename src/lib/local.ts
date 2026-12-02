"use client";

// Everything "identity" lives in localStorage — no accounts needed.

/** `secret` proves to the server that these answers are mine. Never shown to anyone. */
export type Me = { id: string; name: string; secret: string };
export type Recent = { id: string; title: string; emoji: string };

const read = <T,>(k: string, fallback: T): T => {
  try {
    const v = localStorage.getItem(k);
    return v ? JSON.parse(v) : fallback;
  } catch {
    return fallback;
  }
};

export const getMe = (eventId: string) => read<Me | null>(`mp:me:${eventId}`, null);
export const setMe = (eventId: string, me: Me) => localStorage.setItem(`mp:me:${eventId}`, JSON.stringify(me));
export const clearMe = (eventId: string) => localStorage.removeItem(`mp:me:${eventId}`);

export const getLastName = () => read<string>("mp:name", "");
export const setLastName = (n: string) => localStorage.setItem("mp:name", JSON.stringify(n));

export const getRecents = () => read<Recent[]>("mp:recents", []);
export function addRecent(r: Recent) {
  const list = [r, ...getRecents().filter((x) => x.id !== r.id)].slice(0, 6);
  localStorage.setItem("mp:recents", JSON.stringify(list));
}

export const newId = () =>
  typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : Math.random().toString(36).slice(2) + Date.now().toString(36);
