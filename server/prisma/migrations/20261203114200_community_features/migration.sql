ALTER TABLE "Project"
ADD COLUMN "voiceScript" TEXT NOT NULL DEFAULT '',
ADD COLUMN "captions" TEXT NOT NULL DEFAULT '';

CREATE INDEX "Project_isPublished_createdAt_idx"
ON "Project"("isPublished", "createdAt");

CREATE INDEX "Project_isPublished_aspectRatio_createdAt_idx"
ON "Project"("isPublished", "aspectRatio", "createdAt");

CREATE TABLE "ProjectLike" (
    "userId" TEXT NOT NULL,
    "projectId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "ProjectLike_pkey" PRIMARY KEY ("userId", "projectId")
);

CREATE INDEX "ProjectLike_projectId_createdAt_idx"
ON "ProjectLike"("projectId", "createdAt");

ALTER TABLE "ProjectLike"
ADD CONSTRAINT "ProjectLike_userId_fkey"
FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "ProjectLike"
ADD CONSTRAINT "ProjectLike_projectId_fkey"
FOREIGN KEY ("projectId") REFERENCES "Project"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "ProjectBookmark" (
    "userId" TEXT NOT NULL,
    "projectId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "ProjectBookmark_pkey" PRIMARY KEY ("userId", "projectId")
);

CREATE INDEX "ProjectBookmark_projectId_createdAt_idx"
ON "ProjectBookmark"("projectId", "createdAt");

ALTER TABLE "ProjectBookmark"
ADD CONSTRAINT "ProjectBookmark_userId_fkey"
FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "ProjectBookmark"
ADD CONSTRAINT "ProjectBookmark_projectId_fkey"
FOREIGN KEY ("projectId") REFERENCES "Project"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "UserFollow" (
    "followerId" TEXT NOT NULL,
    "followingId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "UserFollow_pkey" PRIMARY KEY ("followerId", "followingId"),
    CONSTRAINT "UserFollow_no_self_follow" CHECK ("followerId" <> "followingId")
);

CREATE INDEX "UserFollow_followingId_createdAt_idx"
ON "UserFollow"("followingId", "createdAt");

ALTER TABLE "UserFollow"
ADD CONSTRAINT "UserFollow_followerId_fkey"
FOREIGN KEY ("followerId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "UserFollow"
ADD CONSTRAINT "UserFollow_followingId_fkey"
FOREIGN KEY ("followingId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "Collection" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "Collection_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "Collection_userId_name_key"
ON "Collection"("userId", "name");

CREATE INDEX "Collection_userId_createdAt_idx"
ON "Collection"("userId", "createdAt");

ALTER TABLE "Collection"
ADD CONSTRAINT "Collection_userId_fkey"
FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "CollectionProject" (
    "collectionId" TEXT NOT NULL,
    "projectId" TEXT NOT NULL,
    "addedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "CollectionProject_pkey" PRIMARY KEY ("collectionId", "projectId")
);

CREATE INDEX "CollectionProject_projectId_idx"
ON "CollectionProject"("projectId");

ALTER TABLE "CollectionProject"
ADD CONSTRAINT "CollectionProject_collectionId_fkey"
FOREIGN KEY ("collectionId") REFERENCES "Collection"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "CollectionProject"
ADD CONSTRAINT "CollectionProject_projectId_fkey"
FOREIGN KEY ("projectId") REFERENCES "Project"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "ProjectView" (
    "id" TEXT NOT NULL,
    "projectId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "ProjectView_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "ProjectView_projectId_createdAt_idx"
ON "ProjectView"("projectId", "createdAt");

ALTER TABLE "ProjectView"
ADD CONSTRAINT "ProjectView_projectId_fkey"
FOREIGN KEY ("projectId") REFERENCES "Project"("id") ON DELETE CASCADE ON UPDATE CASCADE;
