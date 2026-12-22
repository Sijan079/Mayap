import { z } from "zod";

export const FeedbackSubmissionSchema = z.object({
  kind: z.enum(["ISSUE", "FEEDBACK"]),
  message: z.string().trim().min(1, "Please enter a message").max(5000, "Message is too long"),
});

export const ErrorNotificationSchema = z.object({
  message: z.string().trim().min(1).max(500),
  details: z.string().trim().min(1).max(1000),
  page: z.string().trim().min(1).max(1000),
});

