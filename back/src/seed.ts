import bcrypt from "bcryptjs";
import { readFile } from "node:fs/promises";
import { prisma } from "./db.js";

const photo = async (name: string) => ({
  create: { data: new Uint8Array(await readFile(new URL(`../assets/${name}.jpg`, import.meta.url))) },
});

const minutes = (n: number) => new Date(Date.now() + n * 60_000);

async function main() {
  await prisma.$executeRaw`TRUNCATE "Ban", "Notification", "News", "PrivateMessage", "Message", "Bid", "LotPhoto", "Lot", "User" RESTART IDENTITY CASCADE`;

  const adminHash = await bcrypt.hash("Admin123!", 10);
  const userHash = await bcrypt.hash("User123!", 10);

  const admin = await prisma.user.create({
    data: { email: "admin@enchere.test", username: "Commissaire", passwordHash: adminHash, role: "ADMIN" },
  });
  const chaimaa = await prisma.user.create({
    data: { email: "chaimaa@enchere.test", username: "Chaimaa", passwordHash: userHash },
  });
  const farid = await prisma.user.create({
    data: { email: "farid@enchere.test", username: "Farid", passwordHash: userHash },
  });

  const montre = await prisma.lot.create({
    data: {
      title: "Montre de gousset en argent",
      description: "Montre mécanique ancienne, cadran émaillé à chiffres romains, en état de marche.",
      startPrice: 100,
      currentPrice: 130,
      durationSeconds: 600,
      status: "OPEN",
      startsAt: minutes(0),
      endsAt: minutes(10),
      photo: await photo("montre"),
    },
  });

  await prisma.lot.create({
    data: {
      title: "Lampe Art déco",
      description: "Lampe de table des années 1920, motif géométrique aux tons chauds.",
      startPrice: 80,
      currentPrice: 80,
      durationSeconds: 900,
      status: "OPEN",
      startsAt: minutes(0),
      endsAt: minutes(15),
      photo: await photo("lampe"),
    },
  });

  await prisma.lot.create({
    data: {
      title: "Appareil photo argentique",
      description: "Boîtier télémétrique FED-5S avec son objectif Jupiter-8 de 50 mm.",
      startPrice: 150,
      currentPrice: 150,
      durationSeconds: 300,
      status: "SCHEDULED",
      startsAt: minutes(60),
      photo: await photo("appareil"),
    },
  });

  const vase = await prisma.lot.create({
    data: {
      title: "Vase en céramique",
      description: "Vase émaillé dans des tons bleus et verts, pièce unique.",
      startPrice: 50,
      currentPrice: 90,
      durationSeconds: 300,
      status: "CLOSED",
      startsAt: minutes(-30),
      endsAt: minutes(-25),
      winnerId: chaimaa.id,
      photo: await photo("vase"),
    },
  });

  await prisma.bid.createMany({
    data: [
      { lotId: montre.id, userId: chaimaa.id, amount: 110 },
      { lotId: montre.id, userId: farid.id, amount: 130 },
      { lotId: vase.id, userId: farid.id, amount: 70 },
      { lotId: vase.id, userId: chaimaa.id, amount: 90 },
    ],
  });

  await prisma.message.createMany({
    data: [
      { lotId: montre.id, userId: chaimaa.id, text: "Bonjour, la montre fonctionne toujours ?" },
      { lotId: montre.id, userId: farid.id, text: "Oui, c'est indiqué dans la description." },
    ],
  });

  await prisma.news.createMany({
    data: [
      { authorId: admin.id, title: "Ouverture des ventes", content: "La montre et la lampe sont en vente maintenant." },
      { authorId: admin.id, title: "Prochaine vente", content: "L'appareil photo argentique passe en vente dans une heure." },
    ],
  });

  await prisma.notification.createMany({
    data: [
      { userId: chaimaa.id, text: "Vous avez remporté le lot « Vase en céramique »." },
      { userId: chaimaa.id, text: "Vous avez été surenchéri sur « Montre de gousset en argent »." },
    ],
  });

  console.log("Fixtures chargées : 3 comptes, 4 lots, 4 offres, 2 messages, 2 actualités, 2 notifications.");
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
