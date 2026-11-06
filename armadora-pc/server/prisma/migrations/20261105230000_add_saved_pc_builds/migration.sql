CREATE TABLE "PcBuild" (
    "id" SERIAL NOT NULL,
    "name" TEXT NOT NULL,
    "totalPrice" DOUBLE PRECISION NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "userId" INTEGER NOT NULL,

    CONSTRAINT "PcBuild_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "BuildItem" (
    "id" SERIAL NOT NULL,
    "quantity" INTEGER NOT NULL DEFAULT 1,
    "buildId" INTEGER NOT NULL,
    "productId" INTEGER NOT NULL,

    CONSTRAINT "BuildItem_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "PcBuild_userId_createdAt_idx" ON "PcBuild"("userId", "createdAt");
CREATE UNIQUE INDEX "BuildItem_buildId_productId_key" ON "BuildItem"("buildId", "productId");

ALTER TABLE "PcBuild"
ADD CONSTRAINT "PcBuild_userId_fkey"
FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "BuildItem"
ADD CONSTRAINT "BuildItem_buildId_fkey"
FOREIGN KEY ("buildId") REFERENCES "PcBuild"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "BuildItem"
ADD CONSTRAINT "BuildItem_productId_fkey"
FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
