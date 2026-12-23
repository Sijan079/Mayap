-- CreateEnum
CREATE TYPE "PersonFieldType" AS ENUM ('TEXT', 'NUMBER', 'DATE', 'YES_NO');

-- CreateTable
CREATE TABLE "PersonField" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "nameKey" TEXT NOT NULL,
    "type" "PersonFieldType" NOT NULL,
    "adminOnly" BOOLEAN NOT NULL DEFAULT false,
    "archivedAt" TIMESTAMP(3),
    "createdByUserId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PersonField_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PersonFieldValue" (
    "personId" TEXT NOT NULL,
    "fieldId" TEXT NOT NULL,
    "value" TEXT NOT NULL,

    CONSTRAINT "PersonFieldValue_pkey" PRIMARY KEY ("personId","fieldId")
);

-- CreateIndex
CREATE UNIQUE INDEX "PersonField_workspaceId_nameKey_key" ON "PersonField"("workspaceId", "nameKey");

-- CreateIndex
CREATE INDEX "PersonFieldValue_fieldId_idx" ON "PersonFieldValue"("fieldId");

-- AddForeignKey
ALTER TABLE "PersonField" ADD CONSTRAINT "PersonField_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PersonFieldValue" ADD CONSTRAINT "PersonFieldValue_personId_fkey" FOREIGN KEY ("personId") REFERENCES "Person"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PersonFieldValue" ADD CONSTRAINT "PersonFieldValue_fieldId_fkey" FOREIGN KEY ("fieldId") REFERENCES "PersonField"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- The app reads these through its own server only.
ALTER TABLE "PersonField" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE "PersonField" FROM anon, authenticated;
ALTER TABLE "PersonFieldValue" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE "PersonFieldValue" FROM anon, authenticated;
