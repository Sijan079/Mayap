-- CreateEnum
CREATE TYPE "WorkspaceRequestStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED');

-- CreateTable
CREATE TABLE "WorkspaceRequest" (
    "id" TEXT NOT NULL,
    "requesterId" TEXT NOT NULL,
    "workspaceName" TEXT NOT NULL,
    "churchName" TEXT NOT NULL,
    "purpose" TEXT NOT NULL DEFAULT '',
    "status" "WorkspaceRequestStatus" NOT NULL DEFAULT 'PENDING',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "WorkspaceRequest_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "WorkspaceRequest_requesterId_status_idx" ON "WorkspaceRequest"("requesterId", "status");

-- CreateIndex
CREATE INDEX "WorkspaceRequest_status_createdAt_idx" ON "WorkspaceRequest"("status", "createdAt");

-- AddForeignKey
ALTER TABLE "WorkspaceRequest" ADD CONSTRAINT "WorkspaceRequest_requesterId_fkey" FOREIGN KEY ("requesterId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Closed to the public database roles, like the other identity tables.
ALTER TABLE "WorkspaceRequest" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE "WorkspaceRequest" FROM anon, authenticated;
