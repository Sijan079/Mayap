import { Prisma } from "@prisma/client";

// The database refused a second row with the same unique value.
export const isTaken = (error: unknown) => error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002";
