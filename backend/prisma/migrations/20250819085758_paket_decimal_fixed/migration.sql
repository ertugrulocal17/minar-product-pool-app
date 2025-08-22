/*
  Warnings:

  - You are about to alter the column `en` on the `Package` table. The data in that column could be lost. The data in that column will be cast from `Decimal(65,30)` to `Decimal(10,2)`.
  - You are about to alter the column `boy` on the `Package` table. The data in that column could be lost. The data in that column will be cast from `Decimal(65,30)` to `Decimal(10,2)`.
  - You are about to alter the column `yukseklik` on the `Package` table. The data in that column could be lost. The data in that column will be cast from `Decimal(65,30)` to `Decimal(10,2)`.
  - You are about to alter the column `kilo` on the `Package` table. The data in that column could be lost. The data in that column will be cast from `Decimal(65,30)` to `Decimal(10,2)`.

*/
-- AlterTable
ALTER TABLE `Package` MODIFY `en` DECIMAL(10, 2) NOT NULL,
    MODIFY `boy` DECIMAL(10, 2) NOT NULL,
    MODIFY `yukseklik` DECIMAL(10, 2) NOT NULL,
    MODIFY `kilo` DECIMAL(10, 2) NOT NULL;
