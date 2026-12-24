import { createTransport } from "nodemailer";
import { mailSettings } from "./mail-settings";

// Sends one email from the app's Gmail account. False when no account is set up; throws when Gmail refuses it.
export async function sendMail(message: { to: string; subject: string; text: string; html: string }) {
  const auth = mailSettings(process.env);
  if (!auth) return false;
  const transport = createTransport({ service: "gmail", auth, connectionTimeout: 8_000, greetingTimeout: 8_000, socketTimeout: 12_000 });
  try {
    await transport.sendMail({ ...message, to: { name: "", address: message.to }, from: { name: "Mayap", address: auth.user } });
    return true;
  } finally {
    transport.close();
  }
}
