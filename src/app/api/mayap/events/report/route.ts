import { readRoute } from "@/features/mayap/events/event-routes";
import { getReport } from "@/features/mayap/events/event-queries";

export async function GET(request: Request) {
  const search = new URL(request.url).searchParams;
  const length = search.get("length") === "2" ? 2 : 4;
  return readRoute(request, (context) => getReport(context, search.get("typeId") ?? "", length));
}
