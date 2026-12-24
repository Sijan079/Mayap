import { INVITE_DAYS } from "./invite-rules.ts";

const oneLine = (value: string) => value.replace(/\s+/g, " ").trim();
const escape = (value: string) => value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");

// The invite as an email. People type the names, so they are always written as plain text.
export function inviteEmail(input: { inviter: string; workspace: string; link: string }) {
  const inviter = oneLine(input.inviter);
  const workspace = oneLine(input.workspace);
  const line = `${inviter} invited you to ${workspace} on Mayap.`;
  const how = `Sign in with this email address, then tap Join within ${INVITE_DAYS} days. Your access doesn't expire.`;
  return {
    subject: `Join ${workspace} on Mayap`,
    text: `${line}\n\n${input.link}\n\n${how}`,
    html: `<div style="font-family:Arial,sans-serif;font-size:16px;line-height:24px;color:#1f1d1a;max-width:480px">
<p>${escape(line)}</p>
<p><a href="${escape(input.link)}" style="display:inline-block;background:#2f49b8;color:#ffffff;text-decoration:none;font-weight:bold;padding:12px 24px;border-radius:10px">Open the invite</a></p>
<p>${escape(how)}</p>
<p style="font-size:14px;color:#5f5a52">If the button does not work, open this link:<br>${escape(input.link)}</p>
</div>`,
  };
}
