// Invented sample data for the Mayap UI check. No real names; the screens do not read the database yet.

export type SamplePerson = { id: string; name: string; team: string; phone: string; email: string; added: string; birthday: string; role: "Member" | "Visitor" };

export const sampleTeams = [
  { name: "Worship", people: 14, leader: "Grace Villanueva" },
  { name: "Media", people: 9, leader: "Ben Garcia" },
  { name: "Ushers", people: 11, leader: "Maria Santos" },
  { name: "Leaders", people: 6, leader: "Jun Dela Cruz" },
];

export const samplePeople: SamplePerson[] = [
  { id: "p1", name: "Grace Villanueva", team: "Worship", phone: "0927 555 0103", email: "grace.v@mail.com", added: "Dec 12", birthday: "March 9", role: "Member" },
  { id: "p2", name: "Ben Garcia", team: "Media", phone: "0918 555 0147", email: "ben.g@mail.com", added: "Dec 14", birthday: "July 2", role: "Member" },
  { id: "p3", name: "Maria Santos", team: "Ushers", phone: "0917 555 0182", email: "maria.s@mail.com", added: "Dec 20", birthday: "January 21", role: "Member" },
  { id: "p4", name: "Jun Dela Cruz", team: "Worship", phone: "0935 555 0119", email: "jun.dc@mail.com", added: "Dec 21", birthday: "May 30", role: "Member" },
  { id: "p5", name: "Rica Mendoza", team: "Media", phone: "0928 555 0164", email: "rica.m@mail.com", added: "Dec 21", birthday: "October 4", role: "Member" },
  { id: "p6", name: "Paolo Reyes", team: "Ushers", phone: "0916 555 0128", email: "paolo.r@mail.com", added: "Dec 22", birthday: "August 17", role: "Visitor" },
  { id: "p7", name: "Joy Lim", team: "Worship", phone: "0915 555 0140", email: "joy.l@mail.com", added: "Dec 22", birthday: "December 1", role: "Member" },
];

export const sampleMembers = [
  { name: "Grace Villanueva", email: "grace.v@mail.com", role: "OWNER" as const },
  { name: "Ben Garcia", email: "ben.g@mail.com", role: "ADMIN" as const },
  { name: "Maria Santos", email: "maria.s@mail.com", role: "ADMIN" as const },
  { name: "Jun Dela Cruz", email: "jun.dc@mail.com", role: "MEMBER" as const },
  { name: "Rica Mendoza", email: "rica.m@mail.com", role: "MEMBER" as const },
];

export const SAMPLE_PEOPLE_TOTAL = 48;
