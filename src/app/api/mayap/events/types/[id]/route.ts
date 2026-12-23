import { writeRoute } from "@/features/mayap/events/event-routes";
import { updateType } from "@/features/mayap/events/event-queries";
import { typeChange } from "@/features/mayap/events/event-rules";

type RouteParams = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, { params }: RouteParams) {
  const { id } = await params;
  return writeRoute(request, typeChange, (context, data) => updateType(context, id, data));
}
