import { writeRoute } from "@/features/mayap/events/event-routes";
import { markAll, setMark } from "@/features/mayap/events/event-queries";
import { markChange } from "@/features/mayap/events/event-rules";

type RouteParams = { params: Promise<{ id: string }> };

export async function POST(request: Request, { params }: RouteParams) {
  const { id } = await params;
  return writeRoute(request, markChange, (context, data) => ("all" in data ? markAll(context, id, data.personIds) : setMark(context, id, data.personId, data.present)));
}
