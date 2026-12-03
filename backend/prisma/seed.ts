import "dotenv/config";
import { PrismaClient } from "@prisma/client";

const db = new PrismaClient();

// Province -> cities that have an office
const cities: Record<string, string[]> = {
  "Eastern Cape": ["Gqeberha", "East London", "Mthatha", "Komani", "Makhanda", "Graaff-Reinet"],
  "Free State": ["Bloemfontein", "Welkom", "Bethlehem", "Kroonstad", "Sasolburg"],
  "Gauteng": ["Johannesburg", "Pretoria", "Soweto", "Sandton", "Germiston", "Benoni", "Vereeniging", "Krugersdorp", "Centurion", "Roodepoort"],
  "KwaZulu-Natal": ["Durban", "Pietermaritzburg", "Richards Bay", "Newcastle", "Ladysmith", "Pinetown"],
  "Limpopo": ["Polokwane", "Thohoyandou", "Tzaneen", "Mokopane", "Musina", "Giyani", "Phalaborwa", "Lephalale"],
  "Mpumalanga": ["Mbombela", "eMalahleni", "Middelburg", "Secunda", "Ermelo", "Barberton"],
  "Northern Cape": ["Kimberley", "Upington", "Springbok", "De Aar", "Kuruman"],
  "North West": ["Mahikeng", "Rustenburg", "Klerksdorp", "Potchefstroom", "Brits", "Vryburg", "Lichtenburg"],
  "Western Cape": ["Cape Town", "Bellville", "Stellenbosch", "Paarl", "George", "Worcester", "Mossel Bay"],
};

// The biggest cities get two offices, so the app can show a choice
const bigCities = ["Johannesburg", "Pretoria", "Durban", "Cape Town"];

// Made-up street names. All addresses in this project are fictional.
const streets = ["Church Street", "Main Road", "Voortrekker Road", "Station Road", "Market Street"];

async function main() {
  // Clear old data first so the script can be run again safely.
  // Accounts are kept. Bookings and services are cleared.
  await db.appointment.deleteMany();
  await db.requiredDocument.deleteMany();
  await db.serviceType.deleteMany();
  await db.branch.deleteMany();

  const branches: { name: string; city: string; province: string; address: string }[] = [];
  let n = 0;

  for (const [province, cityList] of Object.entries(cities)) {
    for (const city of cityList) {
      const names = bigCities.includes(city)
        ? [`${city} Central`, `${city} North`]
        : [`${city} Office`];

      for (const name of names) {
        n++;
        branches.push({
          name,
          city,
          province,
          address: `${((n * 7) % 90) + 1} ${streets[n % streets.length]}, ${city}`,
        });
      }
    }
  }

  await db.branch.createMany({ data: branches });

  await db.serviceType.create({
    data: {
      name: "Smart ID card application",
      description: "Apply for a new or replacement smart ID card",
      durationMin: 20,
      requiredDocuments: {
        create: [
          { name: "Birth certificate", note: "Original or certified copy" },
          { name: "Proof of address", note: "Not older than 3 months" },
          { name: "Passport photo", note: "Only if your branch requires one" },
        ],
      },
    },
  });

  await db.serviceType.create({
    data: {
      name: "Passport application",
      description: "Apply for a new or renewed passport",
      durationMin: 30,
      requiredDocuments: {
        create: [
          { name: "Smart ID card or ID book", note: "Original" },
          { name: "Birth certificate", note: "Unabridged, if first-time applicant" },
          { name: "Passport photos", note: "Two recent photos" },
        ],
      },
    },
  });

  await db.serviceType.create({
    data: {
      name: "Birth certificate request",
      description: "Request a new or replacement birth certificate",
      durationMin: 15,
      requiredDocuments: {
        create: [
          { name: "Parent's ID", note: "Original" },
          { name: "Clinic or hospital birth record", note: "If available" },
        ],
      },
    },
  });

  console.log(`Created ${branches.length} branches in ${Object.keys(cities).length} provinces.`);
}

main()
  .then(() => console.log("Seed complete"))
  .finally(() => db.$disconnect());