export type EventTypeRecord = { id: string; name: string; active: boolean };
export type CheckerChoice = { userId: string; name: string };
export type EventFile = { name: string; url: string };
export type EventDetails = { title: string; details: string; files: EventFile[] };
export type EventRecord = { id: string; typeId: string; type: string; date: string; checkerUserId: string; checker: string; weekly: boolean; finished: boolean; present: number; total: number; title: string; files: number };
export type EventsData = { today: string; canManage: boolean; events: EventRecord[]; types: EventTypeRecord[]; checkers: CheckerChoice[] };

// What a checker gets about a person: a name, a team and marks. Never contact details or birthdays.
export type SheetPerson = { id: string; name: string; teamIds: string[]; team: string; present: boolean | null; lastTwo: boolean[] };
export type SheetData = EventDetails & { id: string; type: string; date: string; checker: string; finished: boolean; future: boolean; people: SheetPerson[]; teams: { id: string; name: string }[] };

export type ReportData = { types: EventTypeRecord[]; typeId: string; dates: { id: string; date: string; present: number }[]; people: { id: string; name: string; marks: (boolean | null)[] }[] };

export type Written<T = object> = ({ ok: true } & T) | { ok: false; status: 400 | 403 | 404 | 409; error: string };
