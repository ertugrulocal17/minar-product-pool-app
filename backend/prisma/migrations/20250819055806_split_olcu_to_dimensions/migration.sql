/*
  Warnings:

  - You are about to drop the column `olcu` on the `Product` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE `Product` DROP COLUMN `olcu`,
    ADD COLUMN `olcuDerinlik` DECIMAL(10, 2) NULL,
    ADD COLUMN `olcuGenislik` DECIMAL(10, 2) NULL,
    ADD COLUMN `olcuYukseklik` DECIMAL(10, 2) NULL;
