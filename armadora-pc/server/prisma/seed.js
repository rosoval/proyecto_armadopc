require('dotenv').config();

const { PrismaClient } = require('@prisma/client');
const { PrismaPg } = require('@prisma/adapter-pg');
const { Pool } = require('pg');

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const prisma = new PrismaClient({ adapter: new PrismaPg(pool) });

const catalog = [
  {
    name: 'Procesadores (CPU)',
    products: [
      ['Intel Core i5-2500K', 'Intel Core de segunda generación.', 35, 'LGA1155'],
      ['Intel Core i7-2700K', 'Intel Core de segunda generación.', 45, 'LGA1155'],
      ['Intel Core i5-3570K', 'Intel Core de tercera generación.', 40, 'LGA1155'],
      ['Intel Core i7-3770K', 'Intel Core de tercera generación.', 55, 'LGA1155'],
      ['Intel Core i5-4460', 'Intel Core de cuarta generación.', 45, 'LGA1150'],
      ['Intel Core i7-4790K', 'Intel Core de cuarta generación.', 65, 'LGA1150'],
      ['Intel Core i5-4690K', 'Intel Core de cuarta generación.', 50, 'LGA1150'],
      ['Intel Core i7-5775C', 'Intel Core de quinta generación.', 70, 'LGA1150'],
      ['Intel Core i5-6400', 'Intel Core de sexta generación.', 45, 'LGA1151'],
      ['Intel Core i7-6700K', 'Intel Core de sexta generación.', 65, 'LGA1151'],
      ['Intel Core i5-7400', 'Intel Core de séptima generación.', 50, 'LGA1151'],
      ['Intel Core i7-7700K', 'Intel Core de séptima generación.', 75, 'LGA1151'],
      ['Intel Core i3-8100', 'Intel Core de octava generación.', 55, 'LGA1151'],
      ['Intel Core i5-8400', 'Intel Core de octava generación.', 65, 'LGA1151'],
      ['Intel Core i7-8700K', 'Intel Core de octava generación.', 95, 'LGA1151'],
      ['Intel Core i5-9400F', 'Intel Core de novena generación.', 75, 'LGA1151'],
      ['Intel Core i7-9700K', 'Intel Core de novena generación.', 120, 'LGA1151'],
      ['Intel Core i9-9900K', 'Intel Core de novena generación.', 150, 'LGA1151'],
      ['Intel Core i3-10100', 'Intel Core de décima generación.', 75, 'LGA1200'],
      ['Intel Core i5-10400F', 'Intel Core de décima generación.', 95, 'LGA1200'],
      ['Intel Core i7-10700K', 'Intel Core de décima generación.', 150, 'LGA1200'],
      ['Intel Core i9-10900K', 'Intel Core de décima generación.', 190, 'LGA1200'],
      ['Intel Core i5-11400F', 'Intel Core de undécima generación.', 110, 'LGA1200'],
      ['Intel Core i7-11700K', 'Intel Core de undécima generación.', 175, 'LGA1200'],
      ['Intel Core i5-12400F', 'Intel Core de duodécima generación.', 150, 'LGA1700'],
      ['Intel Core i7-12700K', 'Intel Core de duodécima generación.', 250, 'LGA1700'],
      ['Intel Core i9-12900K', 'Intel Core de duodécima generación.', 330, 'LGA1700'],
      ['Intel Core i5-13400F', 'Intel Core de decimotercera generación.', 180, 'LGA1700'],
      ['Intel Core i7-13700K', 'Intel Core de decimotercera generación.', 350, 'LGA1700'],
      ['Intel Core i9-13900K', 'Intel Core de decimotercera generación.', 480, 'LGA1700'],
      ['Intel Core i5-14400F', 'Intel Core de decimocuarta generación.', 200, 'LGA1700'],
      ['Intel Core i7-14700K', 'Intel Core de decimocuarta generación.', 390, 'LGA1700'],
      ['Intel Core i9-14900K', 'Intel Core de decimocuarta generación.', 550, 'LGA1700'],
      ['Intel Core Ultra 5 245K', 'Intel Core Ultra de escritorio, serie 2.', 300, 'LGA1851'],
      ['Intel Core Ultra 7 265K', 'Intel Core Ultra de escritorio, serie 2.', 400, 'LGA1851'],
      ['Intel Core Ultra 9 285K', 'Intel Core Ultra de escritorio, serie 2.', 550, 'LGA1851'],
      ['AMD FX-6300', 'Procesador AMD FX para plataforma AM3+.', 30, 'AM3+'],
      ['AMD FX-8350', 'Procesador AMD FX para plataforma AM3+.', 45, 'AM3+'],
      ['AMD Ryzen 3 1200', 'Ryzen de primera generación.', 35, 'AM4'],
      ['AMD Ryzen 5 1600', 'Ryzen de primera generación.', 50, 'AM4'],
      ['AMD Ryzen 7 1800X', 'Ryzen de primera generación.', 75, 'AM4'],
      ['AMD Ryzen 5 2600', 'Ryzen de segunda generación.', 55, 'AM4'],
      ['AMD Ryzen 7 2700X', 'Ryzen de segunda generación.', 75, 'AM4'],
      ['AMD Ryzen 5 3600', 'Ryzen de tercera generación.', 75, 'AM4'],
      ['AMD Ryzen 7 3700X', 'Ryzen de tercera generación.', 100, 'AM4'],
      ['AMD Ryzen 9 3900X', 'Ryzen de tercera generación.', 150, 'AM4'],
      ['AMD Ryzen 5 5600', 'Ryzen de quinta generación.', 120, 'AM4'],
      ['AMD Ryzen 5 5600X', 'Ryzen de quinta generación.', 140, 'AM4'],
      ['AMD Ryzen 7 5800X', 'Ryzen de quinta generación.', 190, 'AM4'],
      ['AMD Ryzen 7 5800X3D', 'Ryzen con 3D V-Cache para AM4.', 280, 'AM4'],
      ['AMD Ryzen 9 5950X', 'Ryzen de quinta generación.', 350, 'AM4'],
      ['AMD Ryzen 5 7500F', 'Ryzen de escritorio para plataforma AM5.', 160, 'AM5'],
      ['AMD Ryzen 5 7600', 'Ryzen de escritorio para plataforma AM5.', 190, 'AM5'],
      ['AMD Ryzen 7 7700X', 'Ryzen de escritorio para plataforma AM5.', 280, 'AM5'],
      ['AMD Ryzen 7 7800X3D', 'Ryzen AM5 con 3D V-Cache.', 400, 'AM5'],
      ['AMD Ryzen 9 7900X', 'Ryzen de escritorio para plataforma AM5.', 400, 'AM5'],
      ['AMD Ryzen 9 7950X', 'Ryzen de escritorio para plataforma AM5.', 520, 'AM5'],
      ['AMD Ryzen 5 9600X', 'Ryzen serie 9000 para plataforma AM5.', 280, 'AM5'],
      ['AMD Ryzen 7 9700X', 'Ryzen serie 9000 para plataforma AM5.', 360, 'AM5'],
      ['AMD Ryzen 7 9800X3D', 'Ryzen serie 9000 con 3D V-Cache.', 480, 'AM5'],
      ['AMD Ryzen 9 9900X', 'Ryzen serie 9000 para plataforma AM5.', 430, 'AM5'],
      ['AMD Ryzen 9 9950X', 'Ryzen serie 9000 para plataforma AM5.', 600, 'AM5'],
    ].map(([name, description, price, socket]) => ({
      name, description, price, socket,
    })),
  },
  {
    name: 'Placas Madre (Motherboard)',
    products: [
      ['ASUS P8H61-M', 'Placa Intel H61 para procesadores LGA1155.', 45, 'LGA1155', 'DDR3'],
      ['Gigabyte GA-B75M-D3H', 'Placa Intel B75 para procesadores LGA1155.', 55, 'LGA1155', 'DDR3'],
      ['ASUS H81M-A', 'Placa Intel H81 para procesadores LGA1150.', 50, 'LGA1150', 'DDR3'],
      ['Gigabyte GA-Z97X-UD3H', 'Placa Intel Z97 para procesadores LGA1150.', 90, 'LGA1150', 'DDR3'],
      ['ASUS Z97-A', 'Placa Intel Z97 para procesadores LGA1150.', 85, 'LGA1150', 'DDR3'],
      ['ASUS Z170-A', 'Placa Intel Z170 para procesadores LGA1151.', 90, 'LGA1151', 'DDR4'],
      ['MSI B250M PRO-VD', 'Placa Intel B250 para procesadores LGA1151.', 65, 'LGA1151', 'DDR4'],
      ['ASUS PRIME Z370-A', 'Placa Intel Z370 para procesadores LGA1151.', 110, 'LGA1151', 'DDR4'],
      ['Gigabyte Z390 AORUS PRO', 'Placa Intel Z390 para procesadores LGA1151.', 130, 'LGA1151', 'DDR4'],
      ['MSI MAG B460M MORTAR', 'Placa Intel B460 para procesadores LGA1200.', 100, 'LGA1200', 'DDR4'],
      ['ASUS TUF GAMING Z590-PLUS', 'Placa Intel Z590 para procesadores LGA1200.', 180, 'LGA1200', 'DDR4'],
      ['MSI PRO B660M-A DDR4', 'Placa Intel B660 para LGA1700 y DDR4.', 140, 'LGA1700', 'DDR4'],
      ['MSI PRO B660M-A DDR5', 'Placa Intel B660 para LGA1700 y DDR5.', 155, 'LGA1700', 'DDR5'],
      ['Gigabyte Z790 AORUS ELITE AX DDR5', 'Placa Intel Z790 para LGA1700 y DDR5.', 260, 'LGA1700', 'DDR5'],
      ['ASUS TUF GAMING B760-PLUS WIFI DDR4', 'Placa Intel B760 para LGA1700 y DDR4.', 180, 'LGA1700', 'DDR4'],
      ['MSI MAG Z890 TOMAHAWK WIFI', 'Placa Intel Z890 para procesadores LGA1851.', 320, 'LGA1851', 'DDR5'],
      ['ASUS M5A78L-M LX PLUS', 'Placa AMD AM3+ para procesadores FX.', 50, 'AM3+', 'DDR3'],
      ['Gigabyte GA-990FXA-UD3', 'Placa AMD 990FX para procesadores AM3+.', 90, 'AM3+', 'DDR3'],
      ['ASUS PRIME B450M-A II', 'Placa AMD B450 para procesadores AM4.', 80, 'AM4', 'DDR4'],
      ['Gigabyte B450M DS3H', 'Placa AMD B450 para procesadores AM4.', 80, 'AM4', 'DDR4'],
      ['MSI MAG B550 TOMAHAWK', 'Placa AMD B550 para procesadores AM4.', 150, 'AM4', 'DDR4'],
      ['ASUS TUF GAMING X570-PLUS', 'Placa AMD X570 para procesadores AM4.', 190, 'AM4', 'DDR4'],
      ['MSI PRO B650M-A WIFI', 'Placa AMD B650 para procesadores AM5.', 180, 'AM5', 'DDR5'],
      ['Gigabyte B650 AORUS ELITE AX', 'Placa AMD B650 para procesadores AM5.', 220, 'AM5', 'DDR5'],
      ['ASUS ROG STRIX X670E-E GAMING WIFI', 'Placa AMD X670E para procesadores AM5.', 450, 'AM5', 'DDR5'],
      ['MSI MAG X870 TOMAHAWK WIFI', 'Placa AMD X870 para procesadores AM5.', 300, 'AM5', 'DDR5'],
    ].map(([name, description, price, socket, ramType]) => ({
      name, description, price, socket, ramType,
    })),
  },
  {
    name: 'Memorias RAM',
    products: [
      ['Kingston HyperX Fury 8GB DDR3', 'Módulo DDR3 de 8 GB.', 18, 'DDR3'],
      ['Crucial 8GB DDR3-1600', 'Módulo DDR3 de 8 GB a 1600 MT/s.', 20, 'DDR3'],
      ['Kingston 16GB DDR3 Kit', 'Kit DDR3 de 16 GB.', 38, 'DDR3'],
      ['Corsair Vengeance 16GB DDR4', 'Kit DDR4 de 16 GB.', 38, 'DDR4'],
      ['Kingston Fury Beast 16GB DDR4', 'Kit DDR4 de 16 GB.', 40, 'DDR4'],
      ['Corsair Vengeance 32GB DDR4', 'Kit DDR4 de 32 GB.', 65, 'DDR4'],
      ['Kingston Fury Beast 32GB DDR4', 'Kit DDR4 de 32 GB.', 68, 'DDR4'],
      ['Corsair Vengeance 16GB DDR5', 'Kit DDR5 de 16 GB.', 55, 'DDR5'],
      ['Kingston Fury Beast 32GB DDR5', 'Kit DDR5 de 32 GB.', 90, 'DDR5'],
      ['Corsair Vengeance 32GB DDR5', 'Kit DDR5 de 32 GB.', 95, 'DDR5'],
      ['G.Skill Flare X5 32GB DDR5', 'Kit DDR5 de 32 GB para AMD EXPO.', 100, 'DDR5'],
      ['Kingston Fury Beast 64GB DDR5', 'Kit DDR5 de 64 GB.', 175, 'DDR5'],
    ].map(([name, description, price, ramType]) => ({
      name, description, price, ramType,
    })),
  },
  {
    name: 'Tarjetas Gráficas (GPU)',
    products: [
      ['NVIDIA GeForce GTX 750 Ti 2GB', 'GPU NVIDIA Maxwell de entrada.', 45],
      ['NVIDIA GeForce GTX 960 4GB', 'GPU NVIDIA Maxwell.', 55],
      ['NVIDIA GeForce GTX 1050 Ti 4GB', 'GPU NVIDIA Pascal de bajo consumo.', 75],
      ['NVIDIA GeForce GTX 1060 6GB', 'GPU NVIDIA Pascal para juegos 1080p.', 90],
      ['NVIDIA GeForce GTX 1650 4GB', 'GPU NVIDIA Turing de entrada.', 120],
      ['NVIDIA GeForce GTX 1660 SUPER 6GB', 'GPU NVIDIA Turing para juegos 1080p.', 150],
      ['NVIDIA GeForce RTX 2060 6GB', 'GPU NVIDIA con Ray Tracing de primera generación.', 180],
      ['NVIDIA GeForce RTX 3060 12GB', 'GPU NVIDIA Ampere con 12 GB de VRAM.', 270],
      ['NVIDIA GeForce RTX 3060 Ti 8GB', 'GPU NVIDIA Ampere para juegos 1440p.', 300],
      ['NVIDIA GeForce RTX 3070 8GB', 'GPU NVIDIA Ampere para juegos 1440p.', 350],
      ['NVIDIA GeForce RTX 3080 10GB', 'GPU NVIDIA Ampere de alto rendimiento.', 480],
      ['NVIDIA GeForce RTX 3090 24GB', 'GPU NVIDIA Ampere con 24 GB de VRAM.', 750],
      ['NVIDIA GeForce RTX 4060 8GB', 'GPU NVIDIA Ada Lovelace de bajo consumo.', 300],
      ['NVIDIA GeForce RTX 4060 Ti 16GB', 'GPU NVIDIA Ada Lovelace con 16 GB de VRAM.', 430],
      ['NVIDIA GeForce RTX 4070 SUPER 12GB', 'GPU NVIDIA Ada Lovelace para juegos 1440p.', 600],
      ['NVIDIA GeForce RTX 4080 SUPER 16GB', 'GPU NVIDIA Ada Lovelace de alto rendimiento.', 1000],
      ['NVIDIA GeForce RTX 4090 24GB', 'GPU NVIDIA Ada Lovelace de gama entusiasta.', 1800],
      ['NVIDIA GeForce RTX 5060 8GB', 'GPU NVIDIA GeForce serie 50.', 300],
      ['NVIDIA GeForce RTX 5070 12GB', 'GPU NVIDIA GeForce serie 50.', 550],
      ['NVIDIA GeForce RTX 5080 16GB', 'GPU NVIDIA GeForce serie 50.', 1000],
      ['NVIDIA GeForce RTX 5090 32GB', 'GPU NVIDIA GeForce serie 50.', 2000],
      ['AMD Radeon HD 7850 2GB', 'GPU AMD Radeon HD para juegos de su generación.', 40],
      ['AMD Radeon R9 280X 3GB', 'GPU AMD Radeon R9.', 55],
      ['AMD Radeon RX 560 4GB', 'GPU AMD Polaris de entrada.', 65],
      ['AMD Radeon RX 580 8GB', 'GPU AMD Polaris para juegos 1080p.', 90],
      ['AMD Radeon RX 5500 XT 8GB', 'GPU AMD RDNA de entrada.', 110],
      ['AMD Radeon RX 5600 XT 6GB', 'GPU AMD RDNA para juegos 1080p.', 140],
      ['AMD Radeon RX 5700 XT 8GB', 'GPU AMD RDNA para juegos 1440p.', 180],
      ['AMD Radeon RX 6600 8GB', 'GPU AMD RDNA 2 para juegos 1080p.', 200],
      ['AMD Radeon RX 6650 XT 8GB', 'GPU AMD RDNA 2 para juegos 1080p.', 240],
      ['AMD Radeon RX 6700 XT 12GB', 'GPU AMD RDNA 2 para juegos 1440p.', 300],
      ['AMD Radeon RX 6800 XT 16GB', 'GPU AMD RDNA 2 de alto rendimiento.', 430],
      ['AMD Radeon RX 6950 XT 16GB', 'GPU AMD RDNA 2 de gama alta.', 550],
      ['AMD Radeon RX 7600 8GB', 'GPU AMD RDNA 3 para juegos 1080p.', 250],
      ['AMD Radeon RX 7700 XT 12GB', 'GPU AMD RDNA 3 para juegos 1440p.', 380],
      ['AMD Radeon RX 7800 XT 16GB', 'GPU AMD RDNA 3 para juegos 1440p.', 500],
      ['AMD Radeon RX 7900 GRE 16GB', 'GPU AMD RDNA 3 para juegos 1440p.', 550],
      ['AMD Radeon RX 7900 XT 20GB', 'GPU AMD RDNA 3 de alto rendimiento.', 700],
      ['AMD Radeon RX 7900 XTX 24GB', 'GPU AMD RDNA 3 de gama entusiasta.', 950],
      ['AMD Radeon RX 9070 16GB', 'GPU AMD Radeon serie 9000.', 600],
      ['AMD Radeon RX 9070 XT 16GB', 'GPU AMD Radeon serie 9000.', 700],
    ].map(([name, description, price]) => ({ name, description, price })),
  },
  {
    name: 'Almacenamiento',
    products: [
      ['WD Blue HDD 1TB 7200RPM', 'Disco duro SATA de 1 TB.', 40],
      ['Seagate Barracuda HDD 2TB', 'Disco duro SATA de 2 TB.', 55],
      ['WD Blue HDD 4TB', 'Disco duro SATA de 4 TB.', 90],
      ['Kingston A400 SSD 240GB', 'SSD SATA de 2.5 pulgadas, 240 GB.', 22],
      ['Crucial MX500 SSD 500GB', 'SSD SATA de 2.5 pulgadas, 500 GB.', 38],
      ['Samsung 870 EVO SSD 1TB', 'SSD SATA de 2.5 pulgadas, 1 TB.', 85],
      ['Kingston NV2 NVMe 500GB', 'SSD NVMe M.2 de 500 GB.', 35],
      ['Crucial P3 NVMe 1TB', 'SSD NVMe M.2 de 1 TB.', 60],
      ['WD Blue SN580 NVMe 1TB', 'SSD NVMe M.2 de 1 TB.', 70],
      ['Samsung 990 EVO NVMe 2TB', 'SSD NVMe M.2 de 2 TB.', 140],
      ['WD Black SN850X NVMe 2TB', 'SSD NVMe M.2 de alto rendimiento, 2 TB.', 170],
    ].map(([name, description, price]) => ({ name, description, price })),
  },
  {
    name: 'Fuentes de Poder (PSU)',
    products: [
      ['Corsair CV550 550W', 'Fuente de 550 W con certificación 80 Plus Bronze.', 55, 550],
      ['Corsair CV650 650W', 'Fuente de 650 W con certificación 80 Plus Bronze.', 70, 650],
      ['Cooler Master MWE 650 Bronze V2', 'Fuente de 650 W con certificación 80 Plus Bronze.', 75, 650],
      ['Seasonic Focus GX-750', 'Fuente modular de 750 W con certificación 80 Plus Gold.', 120, 750],
      ['Corsair RM750e 750W', 'Fuente modular de 750 W con certificación 80 Plus Gold.', 110, 750],
      ['MSI MAG A850GL PCIE5 850W', 'Fuente modular ATX 3.0 de 850 W, 80 Plus Gold.', 120, 850],
      ['Corsair RM850x 850W', 'Fuente modular de 850 W con certificación 80 Plus Gold.', 145, 850],
      ['be quiet! Pure Power 12 M 1000W', 'Fuente modular ATX 3.0 de 1000 W, 80 Plus Gold.', 180, 1000],
      ['Corsair RM1000x 1000W', 'Fuente modular de 1000 W con certificación 80 Plus Gold.', 190, 1000],
    ].map(([name, description, price, wattage]) => ({
      name, description, price, wattage,
    })),
  },
];

async function seedCategory({ name, products }) {
  const category = await prisma.category.upsert({
    where: { name },
    update: {},
    create: { name },
  });

  for (const product of products) {
    const { name: productName, ...data } = product;
    const existing = await prisma.product.findFirst({
      where: { categoryId: category.id, name: productName },
      select: { id: true },
    });

    if (existing) {
      await prisma.product.update({ where: { id: existing.id }, data });
    } else {
      await prisma.product.create({
        data: { ...data, name: productName, categoryId: category.id },
      });
    }
  }
}

async function main() {
  for (const category of catalog) {
    await seedCategory(category);
    console.log(`Catálogo actualizado: ${category.name}`);
  }
  console.log('Catálogo de componentes actualizado sin borrar datos existentes.');
}

main()
  .catch((error) => {
    console.error('Error al actualizar el catálogo:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
    await pool.end();
  });
