import { readRoute, writeRoute } from "@/features/mayap/events/event-routes";
import { createEvent, listEvents } from "@/features/mayap/events/event-queries";
import { newEvent } from "@/features/mayap/events/event-rules";

export async function GET(request: Request) {
  return readRoute(request, listEvents);
}

export async function POST(request: Request) {
  return writeRoute(request, newEvent, createEvent);
}
