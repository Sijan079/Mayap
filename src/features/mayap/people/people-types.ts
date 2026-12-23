export type PersonListItem = { id: string; name: string; teamIds: string[]; team: string; status: string; added: string };
export type PersonDetailRecord = PersonListItem & {
  birthday: string;
  firstName: string;
  lastName: string;
  statusCode: string;
  gender: string | null;
  birthdate: string;
  baptismStatus: string;
  baptismDate: string;
  phone: string;
  email: string;
  notes: string;
  fields: (PersonFieldRecord & { value: string })[];
};

export type PersonFieldRecord = { id: string; name: string; type: "TEXT" | "NUMBER" | "DATE" | "YES_NO"; adminOnly: boolean };
export type PeopleListResult = { items: PersonListItem[]; total: number; page: number; pageSize: number; canCreate?: boolean; canEdit?: boolean; canExport?: boolean; canImport?: boolean };
export type TeamRecord = { id: string; name: string; people: number; leader: string | null; leaderId: string | null };
export type TeamsResult = { teams: TeamRecord[]; noTeam: number };
