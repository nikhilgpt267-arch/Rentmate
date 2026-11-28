import {
  collection,
  getDocs,
  addDoc,
  serverTimestamp,
} from "firebase/firestore";
import { db } from "../services/firebase";

export const SAMPLE_LOCATIONS = [
  {
    city: "Pune",
    area: "Kothrud",
    state: "Maharashtra",
    description: "Popular student hub near MIT-WPU and Cummins College.",
    isActive: true,
  },
  {
    city: "Pune",
    area: "Viman Nagar",
    state: "Maharashtra",
    description: "Close to Symbiosis campus, cafes, and metro connectivity.",
    isActive: true,
  },
  {
    city: "Bengaluru",
    area: "Koramangala",
    state: "Karnataka",
    description: "Central locality with PGs, hostels, and tech parks nearby.",
    isActive: true,
  },
  {
    city: "Delhi",
    area: "Mukherjee Nagar",
    state: "Delhi",
    description: "Major coaching and university student accommodation area.",
    isActive: true,
  },
  {
    city: "Mumbai",
    area: "Andheri West",
    state: "Maharashtra",
    description: "Well-connected residential area near colleges and metro.",
    isActive: true,
  },
  {
    city: "Kota",
    area: "Talwandi",
    state: "Rajasthan",
    description: "Quiet hostel and PG zone close to coaching institutes.",
    isActive: true,
  },
];

export const SAMPLE_PROPERTIES = [
  {
    title: "Sunrise Boys PG - Kothrud",
    type: "PG",
    city: "Pune",
    address: "Lane 4, Paud Road, Kothrud, Pune",
    rent: 7500,
    rooms: 6,
    gender: "Boys",
    furnishing: "Furnished",
    description:
      "Clean twin-sharing rooms with Wi-Fi, 24/7 water, study table, and home-style tiffin service.",
    imageURLs: [
      "https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=800&q=80",
    ],
    status: "Active",
  },
  {
    title: "Scholar Nest Girls Hostel",
    type: "Hostel",
    city: "Pune",
    address: "Near Symbiosis Road, Viman Nagar, Pune",
    rent: 9500,
    rooms: 4,
    gender: "Girls",
    furnishing: "Furnished",
    description:
      "Safe gated girls hostel with biometric entry, laundry, high-speed Wi-Fi, and mess facility.",
    imageURLs: [
      "https://images.unsplash.com/photo-1595526114035-0d45ed16cfbf?auto=format&fit=crop&w=800&q=80",
    ],
    status: "Active",
  },
  {
    title: "GreenView 1BHK Student Flat",
    type: "Flat",
    city: "Bengaluru",
    address: "6th Block, Koramangala, Bengaluru",
    rent: 14500,
    rooms: 2,
    gender: "Any",
    furnishing: "Semi-Furnished",
    description:
      "Bright 1BHK flat ideal for 2 students, includes modular kitchen, balcony, and bike parking.",
    imageURLs: [
      "https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?auto=format&fit=crop&w=800&q=80",
    ],
    status: "Active",
  },
  {
    title: "StudyPoint Private Room",
    type: "Room",
    city: "Delhi",
    address: "Block B, Mukherjee Nagar, New Delhi",
    rent: 6000,
    rooms: 5,
    gender: "Boys",
    furnishing: "Furnished",
    description:
      "Quiet single-occupancy study room with AC, bookshelf, RO drinking water, and power backup.",
    imageURLs: [
      "https://images.unsplash.com/photo-1540518614846-7eded433c457?auto=format&fit=crop&w=800&q=80",
    ],
    status: "Active",
  },
  {
    title: "MetroSide Co-Living PG",
    type: "PG",
    city: "Mumbai",
    address: "JP Road, Andheri West, Mumbai",
    rent: 12000,
    rooms: 3,
    gender: "Any",
    furnishing: "Furnished",
    description:
      "5 minutes from DN Nagar Metro. Fully furnished rooms with housekeeping and Wi-Fi.",
    imageURLs: [
      "https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?auto=format&fit=crop&w=800&q=80",
    ],
    status: "Active",
  },
  {
    title: "Vidya Bhawan Student Hostel",
    type: "Hostel",
    city: "Kota",
    address: "Sector 2, Talwandi, Kota",
    rent: 5500,
    rooms: 10,
    gender: "Boys",
    furnishing: "Furnished",
    description:
      "Budget-friendly hostel with 3 meals a day, study hall, and warden supervision.",
    imageURLs: [
      "https://images.unsplash.com/photo-1555854877-bab0e564b8d5?auto=format&fit=crop&w=800&q=80",
    ],
    status: "Active",
  },
];

export async function seedSampleData(currentUserUid) {
  let locationsAdded = 0;
  let propertiesAdded = 0;

  // 1. Seed Locations (avoid duplicates by city + area)
  const locSnap = await getDocs(collection(db, "locations"));
  const existingLocKeys = new Set(
    locSnap.docs.map((d) => {
      const data = d.data();
      return `${(data.city || "").toLowerCase()}|${(data.area || "").toLowerCase()}`;
    })
  );

  for (const loc of SAMPLE_LOCATIONS) {
    const key = `${loc.city.toLowerCase()}|${loc.area.toLowerCase()}`;
    if (!existingLocKeys.has(key)) {
      await addDoc(collection(db, "locations"), {
        ...loc,
        createdAt: serverTimestamp(),
      });
      locationsAdded++;
    }
  }

  // 2. Seed Properties (avoid duplicates by title)
  const propSnap = await getDocs(collection(db, "properties"));
  const existingTitles = new Set(
    propSnap.docs.map((d) => (d.data().title || "").toLowerCase())
  );

  for (const prop of SAMPLE_PROPERTIES) {
    if (!existingTitles.has(prop.title.toLowerCase())) {
      await addDoc(collection(db, "properties"), {
        ...prop,
        ownerID: currentUserUid || "sample-owner",
        createdAt: serverTimestamp(),
      });
      propertiesAdded++;
    }
  }

  return { locationsAdded, propertiesAdded };
}
