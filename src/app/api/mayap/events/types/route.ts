import { writeRoute } from "@/features/mayap/events/event-routes";
import { createType } from "@/features/mayap/events/event-queries";
import { newType } from "@/features/mayap/events/event-rules";

export async function POST(request: Request) {
  return writeRoute(request, newType, (context, data) => createType(context, data.name));
}
