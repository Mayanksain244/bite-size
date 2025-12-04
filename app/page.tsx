"use client";

import NavBar from "./NavBar";
import { useEffect, useState } from "react";

type VideoItem = {
  id: number;
  title: string;
  youtubeId: string;
  tags?: string[];
  courseName?: string;
};

const staticVideos: VideoItem[] = [
  {
    id: 1,
    title: "Python Lists in 60 sec",
    youtubeId: "Qv7J81HyjYo", // https://www.youtube.com/shorts/Qv7J81HyjYo
    tags: ["python", "lists", "basics"],
    courseName: "Python Course",
  },
  {
    id: 2,
    title: "Python Loops in 60 sec",
    youtubeId: "fr856M1Xdh0", // https://www.youtube.com/shorts/fr856M1Xdh0
    tags: ["python", "loops", "beginner"],
    courseName: "Python Course",
  },
  {
    id: 3,
    title: "What is Machine Learning?",
    youtubeId: "BIfhY3U7FMg",
    tags: ["machine learning", "ml", "intro"],
    courseName: "Machine Learning Course",
  },
  {
    id: 4,
    title: "Intro to Python in 60 sec",
    youtubeId: "tQw4GdQanjs",  // https://www.youtube.com/shorts/tQw4GdQanjs
    tags: ["python", "intro"],
    courseName: "Python Course",
  },
];

const SAVED_STATE_KEY = "savedState";
const COMPLETED_STATE_KEY = "completedState";

type Insights = {
  summary: string[];
  questions: string[];
};

export default function Home() {
  const [videos, setVideos] = useState<VideoItem[]>([]);
  const [orderedVideos, setOrderedVideos] = useState<VideoItem[]>([]);
  const [liked, setLiked] = useState<Record<number, boolean>>({});
  const [saved, setSaved] = useState<Record<number, boolean>>({});
  const [completed, setCompleted] = useState<Record<number, boolean>>({});
  const [insightsOpen, setInsightsOpen] = useState<Record<number, boolean>>({});
  const [tagFilter, setTagFilter] = useState("");
  const [insightsById, setInsightsById] = useState<Record<number, Insights>>(
    {}
  );
  const [insightsLoading, setInsightsLoading] = useState<
    Record<number, boolean>
  >({});

  useEffect(() => {
    if (typeof window === "undefined") return;

    // 1) load uploaded videos
    const existing = localStorage.getItem("uploadedVideos");
    let uploaded: VideoItem[] = [];

    if (existing) {
      try {
        const parsed = JSON.parse(existing);
        uploaded = parsed.map((v: any) => ({
          id: v.id,
          title: v.title,
          youtubeId: v.youtubeId,
          tags: v.tags,
          courseName: v.courseName,
        }));
      } catch (err) {
        console.error("Failed to parse uploadedVideos:", err);
      }
    }

    const allVideos: VideoItem[] = [...uploaded, ...staticVideos];

    // 2) load saved + completed state from localStorage (for initial ranking)
    let savedMap: Record<number, boolean> = {};
    let completedMap: Record<number, boolean> = {};

    const savedRaw = localStorage.getItem(SAVED_STATE_KEY);
    if (savedRaw) {
      try {
        savedMap = JSON.parse(savedRaw);
      } catch (err) {
        console.error("Failed to parse savedState:", err);
      }
    }

    const completedRaw = localStorage.getItem(COMPLETED_STATE_KEY);
    if (completedRaw) {
      try {
        completedMap = JSON.parse(completedRaw);
      } catch (err) {
        console.error("Failed to parse completedState:", err);
      }
    }

    // 3) compute initial recommendation order ONCE (based on saved/completed + tags)
    const score = (video: VideoItem): number => {
      let s = 0;

      const isSavedInit = savedMap[video.id];
      const isCompletedInit = completedMap[video.id];

      // Saved but not completed → high priority
      if (isSavedInit && !isCompletedInit) s += 10;

      // Completed → push a bit down
      if (isCompletedInit) s -= 3;

      // tags-based boost using *initial* saved/completed
      if (video.tags && video.tags.length > 0) {
        const preferredTags = new Set<string>();

        allVideos.forEach((v) => {
          if (!v.tags) return;
          if (savedMap[v.id] || completedMap[v.id]) {
            v.tags.forEach((t) => preferredTags.add(t));
          }
        });

        video.tags.forEach((t) => {
          if (preferredTags.has(t)) s += 2;
        });
      }

      return s;
    };

    const ordered = [...allVideos].sort((a, b) => score(b) - score(a));

    // 4) save into state
    setVideos(allVideos);
    setSaved(savedMap);
    setCompleted(completedMap);
    setOrderedVideos(ordered);
  }, []);

  const toggleLike = (id: number) => {
    setLiked((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  };

  const toggleSave = (id: number) => {
    setSaved((prev) => {
      const updated: Record<number, boolean> = {
        ...prev,
        [id]: !prev[id],
      };

      if (typeof window !== "undefined") {
        localStorage.setItem(SAVED_STATE_KEY, JSON.stringify(updated));
      }

      // order stays same until refresh
      return updated;
    });
  };

  const toggleDone = (id: number) => {
    setCompleted((prev) => {
      const updated: Record<number, boolean> = {
        ...prev,
        [id]: !prev[id],
      };

      if (typeof window !== "undefined") {
        localStorage.setItem(COMPLETED_STATE_KEY, JSON.stringify(updated));
      }

      // order stays same until refresh
      return updated;
    });
  };

  // Click handler that opens/closes + fetches AI insights from API (with caching)
  const handleInsightsClick = async (video: VideoItem) => {
    const id = video.id;
    const isCurrentlyOpen = insightsOpen[id] || false;
    const willOpen = !isCurrentlyOpen;

    // Toggle open/close state
    setInsightsOpen((prev) => ({
      ...prev,
      [id]: willOpen,
    }));

    // If we are closing, no need to fetch
    if (!willOpen) return;

    // If already have insights cached, don't fetch again
    if (insightsById[id]) return;

    try {
      setInsightsLoading((prev) => ({ ...prev, [id]: true }));

      const res = await fetch("/api/ai-insights", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: video.title,
          tags: video.tags,
          courseName: video.courseName,
        }),
      });

      if (!res.ok) {
        console.error("Failed to fetch AI insights", await res.text());
        return;
      }

      const data = (await res.json()) as Insights;

      setInsightsById((prev) => ({
        ...prev,
        [id]: data,
      }));
    } catch (err) {
      console.error("Error fetching AI insights:", err);
    } finally {
      setInsightsLoading((prev) => ({ ...prev, [id]: false }));
    }
  };

  // Tag filter is applied on top of the *fixed* orderedVideos
  const normalizedFilter = tagFilter.trim().toLowerCase();

  const filteredVideos = normalizedFilter
    ? orderedVideos.filter((video) => {
        if (!video.tags || video.tags.length === 0) return false;
        return video.tags.some((tag) =>
          tag.toLowerCase().includes(normalizedFilter)
        );
      })
    : orderedVideos;

  return (
    <main className="min-h-screen bg-black text-white flex flex-col items-center">
      <NavBar />

      <h1 className="text-xl font-semibold py-4">
        Bite-Sized Learning Feed
      </h1>

      {/* Tag filter input */}
      <div className="w-full max-w-sm px-4 mb-2">
        <input
          value={tagFilter}
          onChange={(e) => setTagFilter(e.target.value)}
          placeholder="Filter by tag (e.g. python)"
          className="w-full px-3 py-2 rounded bg-gray-900 text-xs text-white border border-gray-700"
        />
      </div>

      <div className="w-full max-w-sm space-y-6 pb-10">
        {filteredVideos.map((video) => {
          const isLiked = liked[video.id];
          const isSaved = saved[video.id];
          const isDone = completed[video.id];

          return (
            <div
              key={video.id}
              className="aspect-[9/16] bg-gray-900 rounded-xl overflow-hidden flex flex-col"
            >
              <div className="flex-1">
                <iframe
                  className="w-full h-full"
                  src={`https://www.youtube.com/embed/${video.youtubeId}?controls=1&modestbranding=1&rel=0&playsinline=1`}
                  title={video.title}
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                ></iframe>
              </div>

              <div className="p-2 border-t border-gray-800 text-sm">
                <div className="font-semibold mb-1 truncate">
                  {video.title}
                </div>

                {video.courseName && (
                  <div className="text-xs text-gray-300 mb-1">
                    Course: {video.courseName}
                  </div>
                )}

                {video.tags && video.tags.length > 0 && (
                  <div className="flex flex-wrap gap-1 mb-1">
                    {video.tags.map((tag) => (
                      <span
                        key={tag}
                        className="px-2 py-0.5 rounded-full bg-gray-800 text-[10px]"
                      >
                        #{tag}
                      </span>
                    ))}
                  </div>
                )}

                <div className="flex gap-2 text-xs">
                  <button
                    onClick={() => toggleLike(video.id)}
                    className={
                      "px-2 py-1 rounded text-xs " +
                      (isLiked ? "bg-pink-500 text-white" : "bg-white text-black")
                    }
                  >
                    {isLiked ? "Liked" : "Like"}
                  </button>

                  <button
                    onClick={() => toggleSave(video.id)}
                    className={
                      "px-2 py-1 rounded text-xs " +
                      (isSaved
                        ? "bg-yellow-400 text-black"
                        : "bg-gray-200 text-black")
                    }
                  >
                    {isSaved ? "Saved" : "Save"}
                  </button>

                  <button
                    onClick={() => toggleDone(video.id)}
                    className={
                      "px-2 py-1 rounded text-xs " +
                      (isDone
                        ? "bg-green-800 text-gray-200"
                        : "bg-green-500 text-white")
                    }
                  >
                    {isDone ? "Completed" : "Done"}
                  </button>
                </div>

                {/* AI Insights toggle + content */}
                <button
                  onClick={() => handleInsightsClick(video)}
                  className="mt-2 text-[11px] underline text-gray-300"
                >
                  {insightsOpen[video.id]
                    ? "Hide AI Insights"
                    : "Show AI Insights"}
                </button>

                {insightsOpen[video.id] && (
                  <div className="mt-2 text-[11px] bg-black/40 rounded p-2 space-y-1">
                    {insightsLoading[video.id] && !insightsById[video.id] ? (
                      <div className="text-gray-300 italic">
                        Generating AI insights...
                      </div>
                    ) : insightsById[video.id] ? (
                      <>
                        <div className="font-semibold text-gray-200 mb-1">
                          AI Summary
                        </div>
                        <ul className="list-disc list-inside space-y-1">
                          {insightsById[video.id].summary.map((line, idx) => (
                            <li key={idx}>{line}</li>
                          ))}
                        </ul>

                        <div className="font-semibold text-gray-200 mt-2 mb-1">
                          Quick Questions
                        </div>
                        <ul className="list-decimal list-inside space-y-1">
                          {insightsById[video.id].questions.map((q, idx) => (
                            <li key={idx}>{q}</li>
                          ))}
                        </ul>
                      </>
                    ) : (
                      <div className="text-gray-300 italic">
                        Couldn&apos;t load insights. Click again to retry.
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          );
        })}

        {filteredVideos.length === 0 && (
          <p className="text-center text-sm text-gray-400">
            No videos match this filter. Try another tag or clear it.
          </p>
        )}
      </div>
    </main>
  );
}
