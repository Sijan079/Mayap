import { readRoute, writeRoute } from "@/features/mayap/events/event-routes";
import { getSheet, updateEvent } from "@/features/mayap/events/event-queries";
import { eventChange } from "@/features/mayap/events/event-rules";

type RouteParams = { params: Promise<{ id: string }> };

export async function GET(request: Request, { params }: RouteParams) {
  const { id } = await params;
  return readRoute(request, (context) => getSheet(context, id));
}

export async function PATCH(request: Request, { params }: RouteParams) {
  const { id } = await params;
  return writeRoute(request, eventChange, (context, data) => updateEvent(context, id, data));
}
