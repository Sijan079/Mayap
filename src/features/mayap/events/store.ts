"use client";

import { useSyncExternalStore } from "react";
import { weeklyDates, type Marks } from "./attendance";
import { ATTENDEES, SAMPLE_DATES, type EventType } from "./sample-events";

// Changes live in memory, so they carry between the three screens until the page is reloaded.
const initial = { dates: SAMPLE_DATES, people: ATTENDEES };
let state = initial;
const listeners = new Set<() => void>();

function set(next: typeof state) {
  state = next;
  for (const listener of listeners) listener();
}
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => void listeners.delete(listener);
};

export const useEventStore = () => useSyncExternalStore(subscribe, () => state, () => initial);

export function addEvent(input: { type: EventType; date: string; checker: string; weekly: boolean }) {
  const added = weeklyDates(input.date, input.weekly ? 4 : 1).map((date, index) => ({ id: `n${state.dates.length + index}`, type: input.type, date, checker: input.checker, marks: {} }));
  set({ ...state, dates: [...state.dates, ...added] });
}

export const saveMarks = (id: string, marks: Marks) => set({ ...state, dates: state.dates.map((item) => (item.id === id ? { ...item, marks } : item)) });

export function addVisitor(name: string, team: string, since: string) {
  const id = `v${state.people.length}`;
  set({ ...state, people: [...state.people, { id, name, team, since }] });
  return id;
}
