"use client";

import Image from "next/image";
import Layout from "@/components/Layout";
import Hero from "@/components/Hero";
import { useEffect, useState } from "react";
import SEO from "@/components/SEO";

const choirs = [
  {
    name: "PMC Choir",
    practiceDays: ["Sunday at 9:00 AM"],
    massSchedule: "10:00 AM Mass (English)",
    // contactTel: "0755428887",
    moderator: "Moderator: Lorna Karumba",
    description:
      "The PMC Choir leads the congregation in worship with their harmonious voices at the 10:00 AM English Mass.",
  },
  {
    name: "St. Romanos Choir",
    practiceDays: [
      "Monday at 7:00 PM",
      "Wednesday at 7:00 PM",
      "Sunday at 10:45 AM",
    ],
    massSchedule: "12:00 PM Mass (English)",
    // contactTel: "0708 576056",
    moderator: "Moderator: Eveline Achieng ",
    description:
      "St. Romanos Choir brings traditional hymns to life with their beautiful renditions at the 12:00 PM English Mass.",
    src: "https://kahawa-sukari.s3.amazonaws.com/stRomanus.jpeg",
  },
  {
    name: "St. Andrew Choir",
    practiceDays: [
      "Sunday after 10:30 AM Mass",
      "Monday at 6:45 PM",
      "Friday at 6:45 PM",
    ],
    massSchedule:
      "10:30 AM Mass at St. John Paul II, Kahawa Wendani (English)",
    // contactTel: "0723435606",
    moderator: "Chairperson: Samuel Lawrence",
    description:
      "St. Andrew Choir is known for their contemporary worship music and vibrant performances at the 10:30 AM English Mass at St. John Paul II, Kahawa Wendani.",
    src: "https://kahawa-sukari.s3.amazonaws.com/stAndrew.jpg",
    },
  {
    name: "Magnificat Choir",
    practiceDays: [
      "Sunday after 8:00 AM Mass",
      "Tuesday at 7:00 PM",
      "Thursday at 7:00 PM",
    ],
    massSchedule: "8:00 AM Mass (Kiswahili)",
    // contactTel: "0728319443",
    moderator: "Chairperson: Tom Siahi ",
    description:
      "Magnificat Choir specializes in classical and traditional church music at the 8:00 AM Kiswahili Mass.",
  },
  {
    name: "St. Gregory Choir",
    practiceDays: [
      "Tuesday at 6:30 PM",
      "Friday at 6:30 PM",
      "Sunday at 2:00 PM",
    ],
    massSchedule:
      "Sunday Masses at St. John Paul II, Kahawa Wendani — 8:30 AM (Kiswahili) and 10:30 AM (English)",
    // contactTel: "0755428887",
    moderator: "Chairperson: David Wilson",
    description:
      "St. Gregory Choir brings a unique blend of traditional and contemporary music to the Sunday Masses at St. John Paul II, Kahawa Wendani.",
  },
];

export default function Choir() {
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const images = [
    "https://kahawa-sukari.s3.amazonaws.com/choir.jpeg",
    // Add more church images here
  ];
  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentImageIndex((prevIndex) => (prevIndex + 1) % images.length);
    }, 5000);

    return () => clearInterval(interval);
  }, [images.length]);

  const title = "Our Choirs";

  const text =
    "Join us in worship through music with our vibrant church choirs";

  return (
    <Layout>
      
      <SEO title="St. Joseph Catholic Church Kahawa Sukari | Choirs"
        description="St. Joseph Catholic Church Kahawa Sukari | Choirs"
        keywords="St. Joseph Catholic Church Kahawa Sukari, Choirs, Church Choirs, Church Events"
        url="https://stjosephchurchkahawasukari.org/liturgy/choir"
      />
      <div className="min-h-screen bg-gray-50">
        <div className="w-full">
          <Hero
            text={text}
            title={title}
            imageUrl={images[currentImageIndex]}
          />
        </div>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {choirs.map((choir) => (
              <div
                key={choir.name}
                className="bg-white rounded-lg shadow-lg overflow-hidden hover:shadow-xl transition-shadow duration-300"
              >
                <div className="relative h-48">
                  <Image
                    src={choir.src}
                    alt={`${choir.name} performing`}
                    fill
                    className="object-cover"
                  />
                </div>
                <div className="p-6">
                  <h2 className="text-2xl font-semibold text-gray-900 mb-2">
                    {choir.name}
                  </h2>
                  <p className="text-gray-600 mb-4">{choir.description}</p>
                  <div className="space-y-4">
                    <div className="bg-gray-50 p-4 rounded-lg">
                      <h3 className="font-medium text-gray-900 mb-2">
                        Mass Schedule
                      </h3>
                      <p className="text-gray-600">{choir.massSchedule}</p>
                    </div>

                    <div className="bg-gray-50 p-4 rounded-lg">
                      <h3 className="font-medium text-gray-900 mb-2">
                        Practice Schedule
                      </h3>
                      <ul className="list-disc list-inside text-gray-600">
                        {choir.practiceDays.map((day, index) => (
                          <li key={index}>{day}</li>
                        ))}
                      </ul>
                    </div>

                    <div className="bg-gray-50 p-4 rounded-lg">
                      <h3 className="font-medium text-gray-900 mb-2">
                        Contact Information
                      </h3>
                      <p className="text-gray-600">
                        {choir.moderator}
                        <br />
                        {/* <Link
                          href={`tel:${choir.contactTel}`}
                          className="font-medium hover:text-blue-600 text-blue-900"
                        >
                          {choir.contactTel}
                        </Link>{" "} */}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </Layout>
  );
}
