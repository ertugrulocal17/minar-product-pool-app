import { PrismaClient } from "@prisma/client";
import bcrypt from "bcrypt";
const prisma = new PrismaClient();
// prisma/seed.js

async function main() {
  console.log("🌱 Seeding started...");

  // 1. Roller
  const roles = ["ADMIN", "PLANLAMA", "ARGE", "PAKETLEME", "READONLY"];
  await Promise.all(
    roles.map(name =>
      prisma.role.upsert({
        where: { name },
        update: {},
        create: { name },
      })
    )
  );

  // 2. Admin kullanıcı
  const adminRole = await prisma.role.findUnique({ where: { name: "ADMIN" } });
  const hash = await bcrypt.hash("admin123", 10);
  await prisma.user.upsert({
    where: { email: "admin@minar.com" },
    update: {},
    create: {
      name: "Admin",
      email: "admin@minar.com",
      passwordHash: hash,
      roleId: adminRole.id,
    },
  });

  // 3. Kategoriler (ana + alt)
  const categories = {
    "Zigon Sehpa": [],
    "Yemek Masası & Sandalye": [
      "Bench ve Sandalye",
      "Yemek Masası",
      "Yemek Masası Takımı",
    ],
    "Yatak Odası Takımı": [],
    Yatak: [],
    "Yan Sehpa": [],
    "TV Ünitesi": [],
    Sifonyer: [],
    Portmanto: [],
    "Oyuncu Masası": [],
    "Oyuncu Koltuğu": [],
    "Oturma Odası Takımı": [],
    "Orta Sehpa": [],
    "Makyaj Masası": [],
    Konsol: [],
    Komodin: [],
    "Koltuk & Berjer": [
      "Berjer",
      "İkili Koltuk",
      "Kırlent & Minder",
      "Koltuk Takımı",
      "Köşe Koltuk",
      "Puf",
      "Üçlü Koltuk",
    ],
    Kitaplık: [],
    Karyola: [],
    "Duvar Rafı": [],
    Dresuar: [],
    "Dekoratif Ayna": [],
    "Çalışma Masası": [],
    "Baza Başlık Yatak Seti": [],
    "Baza Başlık Seti": [],
    "Baza Başlığı": [],
    "Banyo Dolabı": [],
    Ayakkabılık: [],
    Dolap: ["Çok Amaçlı Dolap", "Çok Amaçlı Sürgülü Dolap"],
    Gardrop: [
      "1 Kapılı Dolap & Gardırop",
      "2 Kapılı Dolap & Gardırop",
      "3 Kapılı Dolap & Gardırop",
      "4 Kapılı Dolap & Gardırop",
      "5 Kapılı Dolap & Gardırop",
      "6 Kapılı Dolap & Gardırop",
      "7 Kapılı Dolap & Gardırop",
      "8 Kapılı Dolap & Gardırop",
      "Giyinme Dolabı",
      "Köşe Dolap & Gardırop",
      "Sürgülü Dolap & Gardırop",
      "Yüklük",
    ],
    "Hazır Mutfak Dolabı": [
      "100 Cm Hazır Mutfak Dolabı",
      "105 Cm Hazır Mutfak Dolabı",
      "110 Cm Hazır Mutfak Dolabı",
      "120 Cm Hazır Mutfak Dolabı",
      "125 Cm Hazır Mutfak Dolabı",
      "130 Cm Hazır Mutfak Dolabı",
      "135 Cm Hazır Mutfak Dolabı",
      "140 Cm Hazır Mutfak Dolabı",
      "145 Cm Hazır Mutfak Dolabı",
      "150 Cm Hazır Mutfak Dolabı",
      "155 Cm Hazır Mutfak Dolabı",
      "160 Cm Hazır Mutfak Dolabı",
      "165 Cm Hazır Mutfak Dolabı",
      "170 Cm Hazır Mutfak Dolabı",
      "175 Cm Hazır Mutfak Dolabı",
      "180 Cm Hazır Mutfak Dolabı",
      "185 Cm Hazır Mutfak Dolabı",
      "190 Cm Hazır Mutfak Dolabı",
      "195 Cm Hazır Mutfak Dolabı",
      "200 Cm Hazır Mutfak Dolabı",
      "205 Cm Hazır Mutfak Dolabı",
      "210 Cm Hazır Mutfak Dolabı",
      "215 Cm Hazır Mutfak Dolabı",
      "220 Cm Hazır Mutfak Dolabı",
      "225 Cm Hazır Mutfak Dolabı",
      "230 Cm Hazır Mutfak Dolabı",
      "235 Cm Hazır Mutfak Dolabı",
      "240 Cm Hazır Mutfak Dolabı",
      "245 Cm Hazır Mutfak Dolabı",
      "250 Cm Hazır Mutfak Dolabı",
      "255 Cm Hazır Mutfak Dolabı",
      "260 Cm Hazır Mutfak Dolabı",
      "265 Cm Hazır Mutfak Dolabı",
      "270 Cm Hazır Mutfak Dolabı",
      "275 Cm Hazır Mutfak Dolabı",
      "280 Cm Hazır Mutfak Dolabı",
      "285 Cm Hazır Mutfak Dolabı",
      "290 Cm Hazır Mutfak Dolabı",
      "295 Cm Hazır Mutfak Dolabı",
      "300 Cm Hazır Mutfak Dolabı",
      "60 Cm Hazır Mutfak Dolabı",
      "80 Cm Hazır Mutfak Dolabı",
      "90 Cm Hazır Mutfak Dolabı",
      "Boy Dolabı",
      "Hazır Mutfak Alt Modül",
      "Hazır Mutfak Köşe Modül",
      "Hazır Mutfak Üst Modül",
      "Köşe Mutfak Dolabı",
    ],
  };

  const categoryMap = {};
  for (const [parentName, children] of Object.entries(categories)) {
    const parent = await prisma.category.upsert({
      where: { name: parentName },
      update: {},
      create: { name: parentName },
    });
    categoryMap[parentName] = parent;

    for (const childName of children) {
      const child = await prisma.category.upsert({
        where: { name: childName },
        update: {},
        create: { name: childName, parentId: parent.id },
      });
      categoryMap[childName] = child;
    }
  }

  // 4. CategoryField’ler
  const fields = {
    Konsol: ["renk", "malzeme", "cekmeceliMi", "aynaVarMi"],
    Ayakkabılık: [
      "modeli",
      "kilitliMi",
      "oturakliMi",
      "renk",
      "malzeme",
      "cekmeceSayisi",
      "rafSayisi",
      "cekmeceliMi",
      "kapakSayisi",
    ],
    "Makyaj Masası": [
      "renk",
      "malzeme",
      "cekmeceliMi",
      "rafliMi",
      "aynaVarMi",
      "ayakliMi",
      "isikliMi",
    ],
    "Yan Sehpa": [
      "renk",
      "malzeme",
      "sekil",
      "aynaliMi",
      "tekerlekliMi",
      "sehpaYuzeyMalzeme",
      "gazetelikliMi",
      "katlanirMi",
      "model",
      "zigonAyakOzellik",
      "cekmeceSayisi",
      "rafSayisi",
      "cekmeceliMi",
      "rafliMi",
    ],
    "Zigon Sehpa": [
      "renk",
      "malzeme",
      "sehpaSekli",
      "aynaliMi",
      "tekerlekliMi",
      "sehpaYuzeyMalzemesi",
      "ayakTuru",
      "cekmeceliMi",
      "parcaSayisi",
    ],
    "TV Ünitesi": [
      "renk",
      "malzeme",
      "kitaplikliMi",
      "somineliMi",
      "haziranliMi",
      "ayakliMi",
      "aynaliMi",
      "ekranBoyutu",
      "cekmeceSayisi",
      "rafSayisi",
      "cekmeceliMi",
      "kapakSayisi",
    ],
    "Yemek Masası": [
      "kapasite",
      "modeli",
      "ayakMalzeme",
      "bankliMi",
      "sekil",
      "renk",
      "malzeme",
    ],
    "Duvar Rafı": ["sekli", "ayakliMi", "renk", "malzeme", "bolmeSayisi"],
    "Dekoratif Ayna": [
      "kullanim",
      "aynaModeli",
      "aynaOzellik",
      "renk",
      "malzeme",
    ],
    Komodin: [
      "cekmeceliMi",
      "ayakliMi",
      "tekerlekliMi",
      "kullanimAlani",
      "renk",
      "malzeme",
      "cekmeceSayisi",
    ],
    "Çalışma Masası": [
      "tekerlekliMi",
      "renk",
      "malzeme",
      "kapakliMi",
      "cekmeceSayisi",
      "rafSayisi",
      "cekmeceliMi",
      "kapakSayisi",
      "rafOlcusu",
    ],
    Gardrop: [
      "renk",
      "malzeme",
      "aynaliMi",
      "ayakliMi",
      "cekmeceSayisi",
      "rafSayisi",
      "cekmeceliMi",
      "kapakSayisi",
    ],
    Sifonyer: [
      "aynaliMi",
      "dolapliMi",
      "ayakliMi",
      "kullanimYeri",
      "renk",
      "malzeme",
      "kapakliMi",
      "cekmeceSayisi",
      "cekmeceliMi",
      "kapakSayisi",
    ],
    "Baza Başlığı": ["renk", "govdeMalzeme"],
    Yatak: [
      "malzeme",
      "ebat",
      "ciftTarafliKullanim",
      "tipi",
      "pedliMi",
      "ortopedik",
      "yatakYuzeyOzellik",
      "yatakSungerOzellik",
    ],
    "Hazır Mutfak Dolabı": [
      "modeli",
      "supurgelikVarMi",
      "renk",
      "malzeme",
      "kapakMalzeme",
      "cekmeceSayisi",
      "rafSayisi",
      "govdeMalzemesi",
    ],
  };

  for (const [catName, fieldKeys] of Object.entries(fields)) {
    const cat = categoryMap[catName];
    if (!cat) continue;

    for (const key of fieldKeys) {
      await prisma.categoryField.upsert({
        where: { categoryId_key: { categoryId: cat.id, key } },
        update: {},
        create: {
          categoryId: cat.id,
          key,
          label: key,
          fieldType: key.toLowerCase().includes("mi") ? "BOOLEAN" : "STRING",
          isRequired: false,
        },
      });
    }
  }

  console.log("✅ Seed tamamlandı!");
}

main()
  .then(() => prisma.$disconnect())
  .catch(e => {
    console.error(e);
    prisma.$disconnect();
    process.exit(1);
  });
