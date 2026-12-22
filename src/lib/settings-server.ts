import type { Prisma, PrismaClient } from "@prisma/client";
import { DEFAULT_MINISTRIES } from "./ministries";

type SettingsClient = Pick<PrismaClient, "ministry"> | Prisma.TransactionClient;

export async function seedMinistries(client: SettingsClient, workspaceId: string) {
  await client.ministry.createMany({
    data: DEFAULT_MINISTRIES.map((ministry) => ({ ...ministry, workspaceId })),
    skipDuplicates: true,
  });
}
