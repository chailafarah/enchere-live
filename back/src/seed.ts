import bcrypt from "bcryptjs";
import { prisma } from "./db.js";

const minutes = (n: number) => new Date(Date.now() + n * 60_000);

async function main() {
  await prisma.$executeRaw`TRUNCATE "Ban", "Notification", "News", "Message", "Bid", "Lot", "User" RESTART IDENTITY CASCADE`;

  const adminHash = await bcrypt.hash("Admin123!", 10);
  const userHash = await bcrypt.hash("User123!", 10);

  const admin = await prisma.user.create({
    data: { email: "admin@enchere.test", username: "Commissaire", passwordHash: adminHash, role: "ADMIN" },
  });
  const alice = await prisma.user.create({
    data: { email: "alice@enchere.test", username: "Alice", passwordHash: userHash },
  });
  const bob = await prisma.user.create({
    data: { email: "bob@enchere.test", username: "Bob", passwordHash: userHash },
  });

  const montre = await prisma.lot.create({
    data: {
      title: "Montre de gousset en argent",
      description: "Montre mécanique de 1910, boîtier gravé, en état de marche.",
      startPrice: 100,
      currentPrice: 130,
      durationSeconds: 600,
      status: "OPEN",
      startsAt: minutes(0),
      endsAt: minutes(10),
    },
  });

  await prisma.lot.create({
    data: {
      title: "Lampe Art déco",
      description: "Lampe de bureau en laiton, abat-jour en verre opalin.",
      startPrice: 80,
      currentPrice: 80,
      durationSeconds: 900,
      status: "OPEN",
      startsAt: minutes(0),
      endsAt: minutes(15),
    },
  });

  await prisma.lot.create({
    data: {
      title: "Appareil photo argentique",
      description: "Boîtier télémétrique des années 1960 avec son objectif 50 mm.",
      startPrice: 150,
      currentPrice: 150,
      durationSeconds: 300,
      status: "SCHEDULED",
      startsAt: minutes(60),
    },
  });

  const vase = await prisma.lot.create({
    data: {
      title: "Vase en céramique",
      description: "Vase émaillé bleu signé, hauteur 30 cm.",
      startPrice: 50,
      currentPrice: 90,
      durationSeconds: 300,
      status: "CLOSED",
      startsAt: minutes(-30),
      endsAt: minutes(-25),
      winnerId: alice.id,
    },
  });

  await prisma.bid.createMany({
    data: [
      { lotId: montre.id, userId: alice.id, amount: 110 },
      { lotId: montre.id, userId: bob.id, amount: 130 },
      { lotId: vase.id, userId: bob.id, amount: 70 },
      { lotId: vase.id, userId: alice.id, amount: 90 },
    ],
  });

  await prisma.message.createMany({
    data: [
      { lotId: montre.id, userId: alice.id, text: "Bonjour, la montre fonctionne toujours ?" },
      { lotId: montre.id, userId: bob.id, text: "Oui, c'est indiqué dans la description." },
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
      { userId: alice.id, text: "Vous avez remporté le lot « Vase en céramique »." },
      { userId: alice.id, text: "Vous avez été surenchéri sur « Montre de gousset en argent »." },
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
