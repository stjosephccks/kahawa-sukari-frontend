import axios from "axios";
import { useState, useEffect } from "react";
import AnimatedFadeIn from "./AnimatedFadeIn";
import CacheQueue from "@/utils/cacheQueue";

export default function AnnouncementDoc() {
    const [isLoading, setIsLoading] = useState(true);
    const [docs, setDocs] = useState([]);
    const [selectedDocIndex, setSelectedDocIndex] = useState(0); // 0 = most recent
    const [error, setError] = useState(null);
    const [cache] = useState(() => new CacheQueue('announcement_docs'));

    const processAnnouncements = (announcements) => {
        const sortedDocs = [...announcements].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
        setDocs(sortedDocs);
        return sortedDocs;
    };

    const fetchAnnouncements = async (forceRefresh = false) => {
        try {
            setIsLoading(true);
            let data = null;

            // Always try to get cached data first for immediate response
            const cachedData = cache.getLatest();

            // Only use cached data if not forcing refresh and it exists
            if (!forceRefresh && cachedData) {
                processAnnouncements(cachedData);
                setIsLoading(false);

                // Still fetch fresh data in background to check for updates
                try {
                    const response = await axios.get("/api/announcement-docs");
                    const freshData = response.data || [];

                    // If we got fresh data and it's different from cached data, update UI
                    if (Array.isArray(freshData) && freshData.length > 0 &&
                        JSON.stringify(freshData) !== JSON.stringify(cachedData)) {
                        cache.enqueue(freshData);
                        processAnnouncements(freshData);
                        console.log('Announcement docs updated from background refresh');
                    }
                } catch (backgroundError) {
                    console.log('Background refresh failed, keeping cached data');
                }
                return;
            }

            // If we reach here, either we're forcing refresh or no valid cache exists
            try {
                const response = await axios.get("/api/announcement-docs");
                data = response.data || [];

                // Only update cache if we got valid data
                if (Array.isArray(data) && data.length > 0) {
                    cache.enqueue(data);
                    processAnnouncements(data);
                } else if (cachedData) {
                    // If no data from API but we have cached data, use that
                    processAnnouncements(cachedData);
                } else {
                    // No data from either source
                    setDocs([]);
                }
            } catch (apiError) {
                console.error('API Error:', apiError);
                // If API fails but we have cached data, use that
                if (cachedData) {
                    processAnnouncements(cachedData);
                } else {
                    setError("Failed to load announcements. Please check your connection.");
                    setDocs([]);
                }
            }

            setIsLoading(false);
        } catch (err) {
            console.error('Unexpected error:', err);
            setError("An unexpected error occurred while loading announcements");
            setDocs([]);
            setIsLoading(false);
        }
    };

    useEffect(() => {
        fetchAnnouncements();
    }, []);

    // Matrimony Bann Counter Map: {"groomName|brideName": count}
    const bannCountMap = {};
    docs.forEach(doc => {
        if (doc.matrimonyNotices) {
            doc.matrimonyNotices.forEach(notice => {
                const key = `${notice.groomName}|${notice.brideName}`;
                bannCountMap[key] = (bannCountMap[key] || 0) + 1;
            });
        }
    });

    // For the selected doc, compute bann number for each notice
    function getBannNumber(notice) {
        // Always count from oldest to selected doc (chronological order)
        // docs are currently sorted most recent first, so reverse for counting
        const docsChrono = [...docs].reverse();
        // The index in chronological order for the selected doc
        const chronoIndex = docs.length - 1 - selectedDocIndex;
        let count = 0;
        for (let i = 0; i <= chronoIndex; i++) {
            const d = docsChrono[i];
            if (d.matrimonyNotices) {
                d.matrimonyNotices.forEach(n => {
                    if (n.groomName === notice.groomName && n.brideName === notice.brideName) {
                        count++;
                    }
                });
            }
        }
        return count;
    }

    const doc = docs[selectedDocIndex] || null;

    if (isLoading) {
        return (
            <div className="flex justify-center items-center min-h-[200px]">
                <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary"></div>
            </div>
        );
    }
    if (!doc) {
        return (
            <p className="border-t border-gray-200 py-10 text-sm text-gray-500">
                {error || "This week's mass animation and marriage banns have not been published yet. Please check back soon."}
            </p>
        );
    }

    const formatDate = (dateStr) => {
        if (!dateStr) return '';
        return new Date(dateStr).toLocaleDateString('en-KE', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
    };

    return (
        <section className="space-y-14">
            {/* Announcement Doc Switcher */}
            {docs.length > 1 && (
                <div className="mb-6 flex">
                    <select
                        className="border border-gray-300 px-4 py-2 text-sm text-gray-700 focus:border-primary focus:outline-none"
                        value={selectedDocIndex}
                        onChange={e => setSelectedDocIndex(Number(e.target.value))}
                        aria-label="Select announcement document"
                    >
                        {docs.map((d, idx) => (
                            <option value={idx} key={d._id}>
                                {idx === 0 ? 'Most Recent' : `Past: ${formatDate(d.documentDate)}`}
                            </option>
                        ))}
                    </select>
                </div>
            )}

            {/* SUNDAY/LITURGICAL SEASON ONLY */}
            <header className="mb-10">
                {doc.liturgicalSeason && (
                    <h2 className="font-display text-2xl text-primary md:text-3xl">
                        {doc.liturgicalSeason}
                    </h2>
                )}
                {doc.occasion && (
                    <p className="mt-2 text-sm text-gray-600">{doc.occasion}</p>
                )}
            </header>

            {/* Mass Schedule Section (Dynamic from API) */}
            <section className="mb-8">
                <AnimatedFadeIn delay={0.05}>
                    <div className="border-t border-gray-200 pt-6">
                        
                        
                        {doc.nextWeekMasses && doc.nextWeekMasses.length > 0 && (
                            <div>
                                <h3 className="mb-4 font-display text-xl text-primary">Mass animation — {doc.nextWeekOccasion}</h3>
                                <div className="overflow-x-auto">
                                    <table className="min-w-full text-sm text-left">
                                        <thead>
                                            <tr className="border-b border-gray-200 text-[0.65rem] uppercase tracking-[0.2em] text-gray-500">
                                                <th className="w-1/2 py-2 pr-2 font-semibold">Time</th>
                                                <th className="w-1/2 py-2 pl-2 font-semibold md:text-right">Animated by</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {doc.nextWeekMasses.map(mass => (
                                                <tr key={mass._id} className="border-b border-gray-200 last:border-b-0">
                                                    <td className="w-1/2 py-2.5 pr-2 tabular-nums text-gray-700">{mass.time}</td>
                                                    <td className="w-1/2 py-2.5 pl-2 font-medium text-primary md:text-right">{mass.group}</td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        )}
                    </div>
                </AnimatedFadeIn>
            </section>

            {/* Announcements Section */}
            <section className="mb-8">
                <h3 className="mb-6 font-display text-2xl text-primary">Announcements</h3>
                <div className="flex flex-col gap-6 w-full">
                    {doc.announcements && doc.announcements.length === 0 && (
                        <div className="text-center text-gray-400 italic">No announcements this week.</div>
                    )}
                    {doc.announcements && doc.announcements.map((ann, i) => {
                        let borderColor = "border-gray-300";
                        if (ann.priority === "High") { borderColor = "border-secondary"; }
                        else if (ann.priority === "Medium") { borderColor = "border-primary1"; }
                        return (
                            <AnimatedFadeIn key={ann._id} delay={i * 0.1}>
                                <article
                                    className={`flex flex-col gap-2 border-l-2 ${borderColor} py-5 pl-5 outline-none transition-colors focus:ring-2 focus:ring-primary1/40`}
                                    tabIndex={0}
                                    aria-label={`Announcement: ${ann.title}`}
                                >
                                    <h4 className="font-display text-lg text-primary">{ann.title}</h4>
                                    <div className="whitespace-pre-line text-[0.95rem] leading-relaxed text-gray-700">{ann.content}</div>

                                </article>
                            </AnimatedFadeIn>
                        );
                    })}
                </div>
            </section>

            {/* Marriage Bann - LOVE THEME ONLY */}
            {doc.matrimonyNotices && doc.matrimonyNotices.length > 0 && (
                <section className="mb-8">
                    <h3 className="mb-6 font-display text-2xl text-primary">
                        Marriage Banns
                    </h3>
                    <div className="flex flex-col gap-6 w-full">
                        {doc.matrimonyNotices.map((notice, i) => {
                            const isGroupWedding = notice.couples && notice.couples.length > 0;
                            const weddingDate = new Date(notice.weddingDate).toLocaleDateString('en-US', {
                                weekday: 'long',
                                year: 'numeric',
                                month: 'long',
                                day: 'numeric'
                            });

                            // Get bann text based on bannType
                            const getBannText = (type) => {
                                switch (type) {
                                    case 'I': return '1st Bann';
                                    case 'II': return '2nd Bann';
                                    case 'III': return '3rd Bann';
                                    default: return '';
                                }
                            };

                            return (
                                <AnimatedFadeIn key={notice._id} delay={i * 0.12}>
                                    <article
                                        className="flex flex-col items-center gap-4 border border-gray-200 p-6 text-center transition-colors hover:border-gray-300"
                                        tabIndex={0}
                                        aria-label={isGroupWedding ? 'Group Wedding Bann' : `Marriage Bann: ${notice.groomName} & ${notice.brideName}`}
                                    >

                                        {isGroupWedding ? (
                                            <div className="w-full space-y-4">
                                                {notice.couples.map((couple, idx) => (
                                                    <div key={couple._id} className="w-full">
                                                        <div className="font-display text-xl text-primary">
                                                            {couple.groomName}
                                                        </div>
                                                        <div className="my-2 text-[0.65rem] font-semibold uppercase tracking-[0.22em] text-gray-500">
                                                            Intends to celebrate the sacrament of matrimony with
                                                        </div>
                                                        <div className="mb-4 font-display text-xl text-primary">
                                                            {couple.brideName}
                                                        </div>
                                                        {idx < notice.couples.length - 1 && (
                                                            <div className="my-4 border-t border-gray-200"></div>
                                                        )}
                                                    </div>
                                                ))}
                                            </div>
                                        ) : (
                                            <>
                                                <div className="flex flex-col items-center gap-0 font-display text-xl text-primary md:text-2xl">
                                                    <span>{notice.groomName}</span>
                                                    {notice.groomParents && (
                                                        <span className="mt-1 font-sans text-sm font-normal text-gray-600">
                                                            Son of {notice.groomParents}
                                                        </span>
                                                    )}
                                                </div>
                                                <div className="my-3 text-[0.65rem] font-semibold uppercase tracking-[0.22em] text-gray-500">
                                                    Intends to celebrate the sacrament of matrimony with
                                                </div>
                                                <div className="flex flex-col items-center gap-0 font-display text-xl text-primary md:text-2xl">
                                                    <span>{notice.brideName}</span>
                                                    {notice.brideParents && (
                                                        <span className="mt-1 font-sans text-sm font-normal text-gray-600">
                                                            Daughter of {notice.brideParents}
                                                        </span>
                                                    )}
                                                </div>
                                            </>
                                        )}

                                        <div className="mt-2 w-full text-sm text-gray-600">
                                            <p className="mb-1">{formatDate(notice.weddingDate)}</p>
                                            <p>{notice.venue}</p>
                                        </div>

                                        <div className="mt-2 text-[0.65rem] font-semibold uppercase tracking-[0.22em] text-primary1">
                                            {getBannText(notice.bannType)}
                                        </div>
                                    </article>
                                </AnimatedFadeIn>
                            );
                        })}
                    </div>
                </section>
            )}
        </section>
    );

    ;
}