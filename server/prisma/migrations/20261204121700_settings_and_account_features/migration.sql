CREATE TABLE "UserSettings" (
    "userId" TEXT NOT NULL,
    "theme" TEXT NOT NULL DEFAULT 'dark',
    "accentColor" TEXT NOT NULL DEFAULT '#4f46e5',
    "language" TEXT NOT NULL DEFAULT 'en',
    "dashboardLayout" TEXT NOT NULL DEFAULT 'comfortable',
    "reducedMotion" BOOLEAN NOT NULL DEFAULT false,
    "defaultAspectRatio" TEXT NOT NULL DEFAULT '9:16',
    "defaultImageModel" TEXT NOT NULL DEFAULT 'gemini-3-pro-image-preview',
    "defaultVideoModel" TEXT NOT NULL DEFAULT 'veo-3.1-generate-preview',
    "defaultImageQuality" TEXT NOT NULL DEFAULT 'standard',
    "defaultVideoQuality" TEXT NOT NULL DEFAULT '720p',
    "defaultVideoDuration" INTEGER NOT NULL DEFAULT 5,
    "defaultVoiceAgentId" TEXT NOT NULL DEFAULT '',
    "defaultVoiceRate" DOUBLE PRECISION NOT NULL DEFAULT 1.0,
    "defaultVoicePitch" DOUBLE PRECISION NOT NULL DEFAULT 1.0,
    "autoGenerateCaptions" BOOLEAN NOT NULL DEFAULT false,
    "autoSaveGenerations" BOOLEAN NOT NULL DEFAULT true,
    "profileVisibility" TEXT NOT NULL DEFAULT 'public',
    "showActivityStatus" BOOLEAN NOT NULL DEFAULT false,
    "allowFollowers" BOOLEAN NOT NULL DEFAULT true,
    "allowComments" BOOLEAN NOT NULL DEFAULT true,
    "allowReposts" BOOLEAN NOT NULL DEFAULT true,
    "allowDownloads" BOOLEAN NOT NULL DEFAULT true,
    "defaultPublishingVisibility" TEXT NOT NULL DEFAULT 'private',
    "creatorBio" TEXT NOT NULL DEFAULT '',
    "creatorPortfolioUrl" TEXT NOT NULL DEFAULT '',
    "creatorSocialLinks" JSONB NOT NULL DEFAULT '{}',
    "notificationPreferences" JSONB NOT NULL DEFAULT '{}',
    "notificationChannels" JSONB NOT NULL DEFAULT '{"inApp":true,"email":false,"browserPush":false}',
    "defaultExportFormat" TEXT NOT NULL DEFAULT 'mp4',
    "autoDeleteDays" INTEGER NOT NULL DEFAULT 0,
    "watermarkEnabled" BOOLEAN NOT NULL DEFAULT false,
    "enabledServices" JSONB NOT NULL DEFAULT '{}',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "UserSettings_pkey" PRIMARY KEY ("userId")
);

CREATE TABLE "CreditTransaction" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "projectId" TEXT,
    "type" TEXT NOT NULL,
    "amount" INTEGER NOT NULL,
    "description" TEXT NOT NULL,
    "externalId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CreditTransaction_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "Notification" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "href" TEXT NOT NULL DEFAULT '',
    "readAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Notification_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "SupportTicket" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "subject" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'open',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SupportTicket_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "UserBlock" (
    "blockerId" TEXT NOT NULL,
    "blockedId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "UserBlock_pkey" PRIMARY KEY ("blockerId", "blockedId")
);

ALTER TABLE "Project"
    ADD COLUMN "isSaved" BOOLEAN NOT NULL DEFAULT true,
    ADD COLUMN "temporaryExpiresAt" TIMESTAMP(3),
    ADD COLUMN "uploadedImageBytes" INTEGER[] NOT NULL DEFAULT ARRAY[]::INTEGER[],
    ADD COLUMN "generatedImageBytes" INTEGER NOT NULL DEFAULT 0,
    ADD COLUMN "generatedVideoBytes" INTEGER NOT NULL DEFAULT 0,
    ADD COLUMN "generatedAudioBytes" INTEGER NOT NULL DEFAULT 0;

CREATE UNIQUE INDEX "CreditTransaction_externalId_key" ON "CreditTransaction"("externalId");
CREATE INDEX "CreditTransaction_userId_createdAt_idx" ON "CreditTransaction"("userId", "createdAt");
CREATE INDEX "Notification_userId_createdAt_idx" ON "Notification"("userId", "createdAt");
CREATE INDEX "Notification_userId_readAt_idx" ON "Notification"("userId", "readAt");
CREATE INDEX "SupportTicket_userId_createdAt_idx" ON "SupportTicket"("userId", "createdAt");
CREATE INDEX "UserBlock_blockedId_createdAt_idx" ON "UserBlock"("blockedId", "createdAt");

ALTER TABLE "UserSettings"
    ADD CONSTRAINT "UserSettings_userId_fkey"
    FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "CreditTransaction"
    ADD CONSTRAINT "CreditTransaction_userId_fkey"
    FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE,
    ADD CONSTRAINT "CreditTransaction_projectId_fkey"
    FOREIGN KEY ("projectId") REFERENCES "Project"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "Notification"
    ADD CONSTRAINT "Notification_userId_fkey"
    FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "SupportTicket"
    ADD CONSTRAINT "SupportTicket_userId_fkey"
    FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "UserBlock"
    ADD CONSTRAINT "UserBlock_blockerId_fkey"
    FOREIGN KEY ("blockerId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE,
    ADD CONSTRAINT "UserBlock_blockedId_fkey"
    FOREIGN KEY ("blockedId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
