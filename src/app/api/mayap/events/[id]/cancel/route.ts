import { writeRoute } from "@/features/mayap/events/event-routes";
import { cancelEvent } from "@/features/mayap/events/event-queries";
import { eventCancel } from "@/features/mayap/events/event-rules";

type RouteParams = { params: Promise<{ id: string }> };

export async function POST(request: Request, { params }: RouteParams) {
  const { id } = await params;
  return writeRoute(request, eventCancel, (context, data) => cancelEvent(context, id, data.scope));
}
