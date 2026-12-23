import { z } from "zod";

export const MAX_PENDING_REQUESTS = 3;

const NO_CONTROL_CHARACTERS = /^[^\u0000-\u001f\u007f]*$/;
const NO_CONTROL_EXCEPT_NEWLINE = /^[^\u0000-\u0009\u000b-\u001f\u007f]*$/;

const WorkspaceRequestSchema = z.object({
  workspaceName: z.string().trim().min(2, "Enter a workspace name.").max(80, "That name is too long.").regex(NO_CONTROL_CHARACTERS, "Use plain text."),
  churchName: z.string().trim().min(2, "Enter the church name.").max(120, "That name is too long.").regex(NO_CONTROL_CHARACTERS, "Use plain text."),
  purpose: z.string().trim().max(500, "Keep it under 500 characters.").regex(NO_CONTROL_EXCEPT_NEWLINE, "Use plain text.").optional().default(""),
});

export type WorkspaceRequestInput = z.infer<typeof WorkspaceRequestSchema>;

export function parseWorkspaceRequest(value: unknown) {
  return WorkspaceRequestSchema.safeParse(value);
}
