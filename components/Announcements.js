import axios from "axios";
import { useState, useEffect } from "react";

const formatDate = (value) => {
  if (!value) return null;
  return new Date(value).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
};

// The Sunday the notice is for (e.g. "24 th December 2026" -> "24th December 2026"); falls back to the update date.
const noticeDate = (announcement) => {
  const sunday = announcement?.sunday?.sunday;
  if (sunday) return String(sunday).replace(/(\d)\s+(st|nd|rd|th)\b/i, "$1$2").replace(/\s+/g, " ").trim();
  return formatDate(announcement?.updatedAt);
};

export default function Announcements({ maxItems = 3 }) {
  const [announcements, setAnnouncements] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showAll, setShowAll] = useState(false);

  useEffect(() => {
    const fetchAnnouncements = async () => {
      try {
        const response = await axios.get("/api/announcements");
        const sorted = response.data.sort(
          (a, b) => new Date(b.updatedAt) - new Date(a.updatedAt)
        );
        setAnnouncements(sorted);
      } catch (error) {
        console.error("Error fetching announcements:", error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchAnnouncements();
  }, []);

  if (isLoading) {
    return <p className="py-6 text-sm text-gray-500">Loading notices…</p>;
  }

  if (announcements.length === 0) {
    return (
      <p className="py-6 text-sm text-gray-500">
        No notices have been published yet. Please check back soon.
      </p>
    );
  }

  const displayedAnnouncements = showAll
    ? announcements
    : announcements.slice(0, maxItems);

  return (
    <div className="mt-5">
      <div className="grid gap-5 md:grid-cols-2">
        {displayedAnnouncements.map((announcement) => (
          <article
            key={announcement._id}
            className="border-l-4 border-secondary bg-gray-50 px-6 py-5"
          >
            {noticeDate(announcement) && (
              <p className="mb-1 text-[0.65rem] font-semibold uppercase tracking-[0.2em] text-gray-500">
                {noticeDate(announcement)}
              </p>
            )}

            <h3 className="font-display text-2xl text-primary">
              {announcement.title}
            </h3>

            {announcement.description && (
              <p className="mt-2 whitespace-pre-line text-[0.95rem] leading-relaxed text-gray-700">
                {announcement.description}
              </p>
            )}

            {announcement.massScheduleAssignments?.length > 0 && (
              <dl className="mt-4 divide-y divide-gray-200 border-t border-gray-200 text-sm">
                {announcement.massScheduleAssignments.map((item, i) => (
                  <div key={i} className="flex items-baseline justify-between gap-4 py-2">
                    <dt className="font-medium text-primary">
                      {item.name}
                      {item.location && (
                        <span className="ml-2 font-normal text-gray-500">{item.location}</span>
                      )}
                    </dt>
                    {item.time && (
                      <dd className="whitespace-nowrap font-semibold text-gray-800">{item.time}</dd>
                    )}
                  </div>
                ))}
              </dl>
            )}
          </article>
        ))}
      </div>

      {announcements.length > maxItems && (
        <button
          onClick={() => setShowAll(!showAll)}
          className="mt-6 text-sm font-medium text-primary underline decoration-secondary decoration-2 underline-offset-4 transition-colors hover:text-primary1"
        >
          {showAll ? "Show less" : `View all ${announcements.length} notices`}
        </button>
      )}
    </div>
  );
}
