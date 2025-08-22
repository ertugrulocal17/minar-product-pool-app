/*
  Warnings:

  - You are about to drop the column `olcuDerinlik` on the `Product` table. All the data in the column will be lost.
  - You are about to drop the column `olcuGenislik` on the `Product` table. All the data in the column will be lost.
  - You are about to drop the column `olcuYukseklik` on the `Product` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE `Product` DROP COLUMN `olcuDerinlik`,
    DROP COLUMN `olcuGenislik`,
    DROP COLUMN `olcuYukseklik`,
    ADD COLUMN `derinlik` DECIMAL(10, 2) NULL,
    ADD COLUMN `genislik` DECIMAL(10, 2) NULL,
    ADD COLUMN `yukseklik` DECIMAL(10, 2) NULL;
