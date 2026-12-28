-- CreateTable
CREATE TABLE "LotPhoto" (
    "lotId" INTEGER NOT NULL,
    "data" BYTEA NOT NULL,

    CONSTRAINT "LotPhoto_pkey" PRIMARY KEY ("lotId")
);

-- AddForeignKey
ALTER TABLE "LotPhoto" ADD CONSTRAINT "LotPhoto_lotId_fkey" FOREIGN KEY ("lotId") REFERENCES "Lot"("id") ON DELETE CASCADE ON UPDATE CASCADE;

