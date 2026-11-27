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
    return <p className="py-10 text-sm text-gray-500">Loading announcements…</p>;
  }

  if (announcements.length === 0) {
    return (
      <p className="border-t border-gray-200 py-10 text-sm text-gray-500">
        No notices have been published yet. Please check back soon.
      </p>
    );
  }

  const displayedAnnouncements = showAll
    ? announcements
    : announcements.slice(0, maxItems);

  return (
    <div>
      <div className="border-t border-gray-200">
        {displayedAnnouncements.map((announcement) => (
          <article
            key={announcement._id}
            className="border-b border-gray-200 py-7"
          >
            {formatDate(announcement.updatedAt) && (
              <p className="text-[0.65rem] font-semibold uppercase tracking-[0.2em] text-gray-500">
                {formatDate(announcement.updatedAt)}
              </p>
            )}

            <h3 className="mt-2 font-display text-xl text-primary">
              {announcement.title}
            </h3>

            {announcement.description && (
              <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-gray-700">
                {announcement.description}
              </p>
            )}

            {announcement.massScheduleAssignments?.length > 0 && (
              <dl className="mt-4 space-y-2 border-l-2 border-secondary/70 pl-4 text-sm">
                {announcement.massScheduleAssignments.map((item, i) => (
                  <div key={i} className="flex flex-wrap items-baseline gap-x-3">
                    <dt className="font-medium text-primary">{item.name}</dt>
                    {item.time && <dd className="text-gray-600">{item.time}</dd>}
                    {item.location && (
                      <dd className="text-gray-500">{item.location}</dd>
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
