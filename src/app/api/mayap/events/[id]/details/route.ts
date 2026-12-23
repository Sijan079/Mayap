import { writeRoute } from "@/features/mayap/events/event-routes";
import { saveDetails } from "@/features/mayap/events/event-queries";
import { eventDetails } from "@/features/mayap/events/event-rules";

type RouteParams = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, { params }: RouteParams) {
  const { id } = await params;
  return writeRoute(request, eventDetails, (context, data) => saveDetails(context, id, data));
}
