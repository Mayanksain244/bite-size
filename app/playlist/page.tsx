"use client";
import NavBar from "../NavBar";


import { useEffect, useState } from "react";

type VideoItem = {
  id: number;
  title: string;
  youtubeId: string;
  tags?: string[];
  courseName?: string;
};

const staticVideos: VideoItem[] = [
  { id: 1, title: "Intro to Python in 60 sec", youtubeId: "kqtD5dpn9C8" },
  { id: 2, title: "What is Machine Learning?", youtubeId: "Gv9_4yMHFhI" },
  { id: 3, title: "Git Basics in 1 minute", youtubeId: "2ReR1YJrNOM" },
];

const SAVED_STATE_KEY = "savedState";
const COMPLETED_STATE_KEY = "completedState";

export default function PlaylistPage() {
  const [savedVideos, setSavedVideos] = useState<VideoItem[]>([]);
  const [completedMap, setCompletedMap] = useState<Record<number, boolean>>({});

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

    // 2) combine uploaded + static
    const allVideos: VideoItem[] = [...uploaded, ...staticVideos];

    // 3) load saved state
    const savedRaw = localStorage.getItem(SAVED_STATE_KEY);
    let savedMap: Record<number, boolean> = {};

    if (savedRaw) {
      try {
        savedMap = JSON.parse(savedRaw);
      } catch (err) {
        console.error("Failed to parse savedState:", err);
      }
    }

    // 4) load completed state
    const completedRaw = localStorage.getItem(COMPLETED_STATE_KEY);
    let completed: Record<number, boolean> = {};

    if (completedRaw) {
      try {
        completed = JSON.parse(completedRaw);
      } catch (err) {
        console.error("Failed to parse completedState:", err);
      }
    }

    // 5) filter videos that are saved
    const onlySaved = allVideos.filter((v) => savedMap[v.id]);

    setSavedVideos(onlySaved);
    setCompletedMap(completed);
  }, []);

  // group saved videos by courseName (or "Uncategorized" if missing)
  const courseGroups: Record<string, VideoItem[]> = {};

  savedVideos.forEach((video) => {
    const key = video.courseName || "Uncategorized";
    if (!courseGroups[key]) {
      courseGroups[key] = [];
    }
    courseGroups[key].push(video);
  });

  const courseEntries = Object.entries(courseGroups);

  return (
    <main className="min-h-screen bg-black text-white flex flex-col items-center">
        <NavBar />

      <h1 className="text-2xl font-semibold py-4">My Learning Playlist</h1>

      <div className="w-full max-w-md px-4 pb-10">
        {savedVideos.length === 0 ? (
          <p className="text-sm text-gray-400">
            You haven&apos;t saved any videos yet. Go to the feed and tap Save.
          </p>
        ) : (
          <div className="space-y-4 text-sm">
            {courseEntries.map(([courseName, videosInCourse]) => {
              const total = videosInCourse.length;
              const completedCount = videosInCourse.filter(
                (v) => completedMap[v.id]
              ).length;

              return (
                <div
                  key={courseName}
                  className="border border-gray-800 rounded-lg p-3"
                >
                  <div className="flex items-center justify-between mb-2">
                    <div>
                      <div className="font-semibold">{courseName}</div>
                      <div className="text-xs text-gray-400">
                        Completed {completedCount} / {total}
                      </div>
                    </div>
                  </div>

                  <ul className="space-y-1 mt-1">
                    {videosInCourse.map((video) => (
                      <li
                        key={video.id}
                        className="flex items-center justify-between text-xs bg-gray-900 rounded px-2 py-1"
                      >
                        <span className="truncate">{video.title}</span>
                        {completedMap[video.id] && (
                          <span className="ml-2 px-2 py-0.5 rounded-full bg-green-600 text-[10px]">
                            Done
                          </span>
                        )}
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </main>
  );
}
