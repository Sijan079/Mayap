import { writeRoute } from "@/features/mayap/events/event-routes";
import { finishEvent } from "@/features/mayap/events/event-queries";

type RouteParams = { params: Promise<{ id: string }> };

export async function POST(request: Request, { params }: RouteParams) {
  const { id } = await params;
  return writeRoute(request, null, (context) => finishEvent(context, id));
}
