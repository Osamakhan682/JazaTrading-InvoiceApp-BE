-- AlterTable
ALTER TABLE "Invoice" ADD COLUMN     "currency" TEXT NOT NULL DEFAULT 'Dollar',
ADD COLUMN     "shippingTerm" TEXT NOT NULL DEFAULT 'FOB';
