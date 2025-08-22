/*
  Warnings:

  - You are about to drop the column `derinlik` on the `Product` table. All the data in the column will be lost.
  - You are about to drop the column `genislik` on the `Product` table. All the data in the column will be lost.
  - You are about to drop the column `yukseklik` on the `Product` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE `Product` DROP COLUMN `derinlik`,
    DROP COLUMN `genislik`,
    DROP COLUMN `yukseklik`,
    ADD COLUMN `olcuDerinlik` DECIMAL(10, 2) NULL,
    ADD COLUMN `olcuGenislik` DECIMAL(10, 2) NULL,
    ADD COLUMN `olcuYukseklik` DECIMAL(10, 2) NULL;
