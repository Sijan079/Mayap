import { writeRoute } from "@/features/mayap/events/event-routes";
import { addVisitor } from "@/features/mayap/events/event-queries";
import { newVisitor } from "@/features/mayap/events/event-rules";

type RouteParams = { params: Promise<{ id: string }> };

export async function POST(request: Request, { params }: RouteParams) {
  const { id } = await params;
  return writeRoute(request, newVisitor, (context, data) => addVisitor(context, id, data));
}
