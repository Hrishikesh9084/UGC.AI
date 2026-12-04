CREATE TABLE "ProjectComment" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "projectId" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "ProjectComment_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "ProjectComment_projectId_createdAt_idx"
ON "ProjectComment"("projectId", "createdAt");

CREATE INDEX "ProjectComment_userId_createdAt_idx"
ON "ProjectComment"("userId", "createdAt");

ALTER TABLE "ProjectComment"
ADD CONSTRAINT "ProjectComment_userId_fkey"
FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "ProjectComment"
ADD CONSTRAINT "ProjectComment_projectId_fkey"
FOREIGN KEY ("projectId") REFERENCES "Project"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "ProjectRepost" (
    "userId" TEXT NOT NULL,
    "projectId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "ProjectRepost_pkey" PRIMARY KEY ("userId", "projectId")
);

CREATE INDEX "ProjectRepost_projectId_createdAt_idx"
ON "ProjectRepost"("projectId", "createdAt");

ALTER TABLE "ProjectRepost"
ADD CONSTRAINT "ProjectRepost_userId_fkey"
FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "ProjectRepost"
ADD CONSTRAINT "ProjectRepost_projectId_fkey"
FOREIGN KEY ("projectId") REFERENCES "Project"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "ClerkSubscription" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "clerkSubscriptionId" TEXT,
    "planSlug" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "periodEnd" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "ClerkSubscription_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "ClerkSubscription_userId_planSlug_status_idx"
ON "ClerkSubscription"("userId", "planSlug", "status");

CREATE INDEX "ClerkSubscription_clerkSubscriptionId_idx"
ON "ClerkSubscription"("clerkSubscriptionId");

ALTER TABLE "ClerkSubscription"
ADD CONSTRAINT "ClerkSubscription_userId_fkey"
FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
