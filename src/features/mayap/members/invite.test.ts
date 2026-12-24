import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import type { Prisma } from "@prisma/client";
import { isGlobalApiPathForProxy } from "../../../lib/proxy-paths.ts";
import { mailSettings } from "../../../lib/mail-settings.ts";
import { inviteEmail } from "./invite-email.ts";
import { acceptInvite, INVITE_DAYS, mayInvite, parseInvite } from "./invite-rules.ts";

const read = (file: string) => readFileSync(file, "utf8");
const now = new Date("2026-12-24T08:00:00Z");

// A tiny stand-in for the database that applies the same conditions the real update is given.
function fakeDb(invite: { email?: string; status?: string; expiresAt?: Date; off?: boolean; role?: string }, membership?: { role: string; status: string }) {
  const row = { id: "i1", email: "ana@example.com", status: "PENDING", expiresAt: new Date("2026-12-30T00:00:00Z"), workspaceId: "w1", role: "MEMBER", off: false, ...invite };
  const state = { row, membership };
  const tx = {
    workspaceInvitation: {
      updateMany: async ({ where, data }: { where: { id: string; email: string; status: string; expiresAt: { gt: Date }; workspace: { deactivatedAt: null } }; data: object }) => {
        const hit = where.id === row.id && where.email === row.email && where.status === row.status && row.expiresAt > where.expiresAt.gt && where.workspace.deactivatedAt === null && !row.off;
        if (hit) Object.assign(row, data);
        return { count: hit ? 1 : 0 };
      },
      findUniqueOrThrow: async () => ({ workspaceId: row.workspaceId, role: row.role, workspace: { slug: "youth" } }),
    },
    workspaceMembership: {
      createMany: async ({ data, skipDuplicates }: { data: { role: string; status: string }[]; skipDuplicates: boolean }) => {
        assert.equal(skipDuplicates, true);
        state.membership ??= { role: data[0].role, status: data[0].status };
      },
      findUniqueOrThrow: async () => ({ status: state.membership?.status }),
    },
  };
  return { tx: tx as unknown as Prisma.TransactionClient, state };
}
const accept = (db: ReturnType<typeof fakeDb>, email = "ana@example.com") => acceptInvite(db.tx, { inviteId: "i1", user: { id: "u1", email }, now });

export async function runMayapInviteTests() {
  assert.deepEqual(parseInvite({ email: " Ana@Example.com ", role: "MEMBER" }), { ok: true, data: { email: "ana@example.com", role: "MEMBER" } });
  assert.deepEqual(parseInvite({ email: "ana", role: "MEMBER" }), { ok: false, error: "Enter a full email address." });
  assert.equal(parseInvite({ email: "ana@example.com", role: "OWNER" }).ok, false);

  // The link has a time limit; the access it gives does not, and the screen says so.
  assert.equal(INVITE_DAYS, 30);
  assert.match(read("src/features/mayap/app/settings-members.tsx"), /Join within \{INVITE_DAYS\} days\. Access doesn&apos;t expire\./);

  // Only an Owner makes Admins, and a Member invites nobody.
  assert.equal(mayInvite("OWNER", "ADMIN"), true);
  assert.equal(mayInvite("ADMIN", "MEMBER"), true);
  assert.equal(mayInvite("ADMIN", "ADMIN"), false);
  assert.equal(mayInvite("MEMBER", "MEMBER"), false);

  const fresh = fakeDb({});
  assert.deepEqual(await accept(fresh), { ok: true, slug: "youth" });
  assert.deepEqual(fresh.state.membership, { role: "MEMBER", status: "ACTIVE" });
  // One use only.
  assert.equal((await accept(fresh)).ok, false);

  // Another email, an old, cancelled or switched-off invite gives nothing.
  for (const db of [fakeDb({ expiresAt: new Date("2026-12-24T07:59:00Z") }), fakeDb({ status: "REVOKED" }), fakeDb({ off: true })]) {
    assert.equal((await accept(db)).ok, false);
    assert.equal(db.state.membership, undefined);
  }
  const other = fakeDb({});
  assert.equal((await accept(other, "ben@example.com")).ok, false);
  assert.equal(other.state.membership, undefined);
  assert.equal(other.state.row.status, "PENDING");

  // An invite never changes a role someone already has, or lets a suspended person back in.
  const admin = fakeDb({}, { role: "ADMIN", status: "ACTIVE" });
  assert.equal((await accept(admin)).ok, true);
  assert.deepEqual(admin.state.membership, { role: "ADMIN", status: "ACTIVE" });
  const suspended = fakeDb({}, { role: "MEMBER", status: "SUSPENDED" });
  assert.equal((await accept(suspended)).ok, false);
  assert.deepEqual(suspended.state.membership, { role: "MEMBER", status: "SUSPENDED" });

  // The person is not in the workspace yet, so this one address works outside a workspace.
  assert.equal(isGlobalApiPathForProxy("/api/invitations/3f2b8c1e-1111-4222-8333-944455557777/accept"), true);
  assert.equal(isGlobalApiPathForProxy("/api/invitations"), false);
  assert.equal(isGlobalApiPathForProxy("/api/invitations/a/b/accept"), false);

  // Each route checks where the request came from, then who is asking.
  const base = "src/app/api/workspaces/[workspaceSlug]/members/invitations";
  for (const [file, check] of [[`${base}/route.ts`, 'requireExplicitWorkspaceRole("ADMIN")'], [`${base}/[invitationId]/route.ts`, 'requireExplicitWorkspaceRole("ADMIN")'], ["src/app/api/invitations/[invitationId]/accept/route.ts", "requireAuthenticatedUser()"]]) {
    const source = read(file);
    const origin = source.indexOf("requireSameOrigin(request)");
    assert.ok(origin !== -1 && source.indexOf(check, origin) > origin, file);
    assert.doesNotMatch(source, /inviteUserByEmail|getErrorMessage/, file);
  }
  // The email says who, where and the link. Names people typed are text, never code.
  const mail = inviteEmail({ inviter: "Ana <b>", workspace: "Youth & \"Choir\"\r\nBcc: x@example.com", link: "https://app.example.com/workspaces?invite=i1" });
  assert.equal(mail.subject, 'Join Youth & "Choir" Bcc: x@example.com on Mayap');
  assert.match(mail.text, /https:\/\/app\.example\.com\/workspaces\?invite=i1/);
  assert.match(mail.text, /within 30 days/);
  assert.match(mail.html, /Ana &lt;b&gt;/);
  assert.match(mail.html, /Youth &amp; &quot;Choir&quot;/);
  assert.doesNotMatch(mail.html, /<b>/);
  // Google shows the code in groups of four, so spaces are fine. Without both settings nothing is sent.
  assert.deepEqual(mailSettings({ MAIL_USER: " mayap@example.com ", MAIL_APP_PASSWORD: "abcd efgh ijkl mnop" }), { user: "mayap@example.com", pass: "abcdefghijklmnop" });
  assert.equal(mailSettings({ MAIL_USER: "mayap@example.com" }), null);
  const post = read(`${base}/route.ts`);
  // The link in the email uses the site's own address, never one the caller sent.
  assert.match(post, /shareableOrigin\(\{ appUrl: process\.env\.APP_URL/);
  assert.match(read("src/features/mayap/members/invite-queries.ts"), /INVITES_PER_DAY\) return \{ ok: false, status: 429/);

  // Signing in alone never adds anyone to a workspace.
  assert.doesNotMatch(read("src/app/auth/callback/route.ts"), /workspaceMembership|invitation/i);

  // Someone without People access lands on Events, and is not shown tabs that would not open.
  assert.match(read("src/app/w/[workspaceSlug]/[[...path]]/page.tsx"), /canViewPeople\(context\)\) \? "people" : "events"/);
  assert.match(read("src/app/w/[workspaceSlug]/layout.tsx"), /canViewPeople\(context\)/);
  assert.doesNotMatch(read("src/features/mayap/workspaces/workspaces-client.tsx"), /\/people`/);
}
