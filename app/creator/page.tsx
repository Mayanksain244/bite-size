"use client";

import NavBar from "../NavBar";
import { useState } from "react";

export default function CreatorPage() {
  const [title, setTitle] = useState("");
  const [youtubeUrl, setYoutubeUrl] = useState("");
  const [tags, setTags] = useState("");
  const [courseName, setCourseName] = useState("");

  const extractYouTubeId = (input: string): string => {
    try {
      const url = new URL(input);
      const host = url.hostname;

      // youtu.be/<id>
      if (host.includes("youtu.be")) {
        return url.pathname.replace("/", "");
      }

      // youtube.com/*  (watch, embed, shorts, etc.)
      if (host.includes("youtube.com")) {
        const vParam = url.searchParams.get("v");
        if (vParam) return vParam;

        const segments = url.pathname.split("/").filter(Boolean);

        // /embed/<id>
        if (segments[0] === "embed" && segments[1]) {
          return segments[1];
        }

        // /shorts/<id>
        const shortsIndex = segments.indexOf("shorts");
        if (shortsIndex !== -1 && segments[shortsIndex + 1]) {
          return segments[shortsIndex + 1];
        }
      }
    } catch {
      // not a valid URL, ignore
    }

    // fallback: try to find an 11-char ID in the string
    const match = input.match(/([a-zA-Z0-9_-]{11})/);
    return match ? match[1] : input;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const youtubeId = extractYouTubeId(youtubeUrl);

    const newVideo = {
      id: Date.now(),
      title,
      youtubeId,
      tags: tags.split(",").map((t) => t.trim()).filter(Boolean),
      courseName,
    };

    const existing = localStorage.getItem("uploadedVideos");
    const list = existing ? JSON.parse(existing) : [];

    list.push(newVideo);
    localStorage.setItem("uploadedVideos", JSON.stringify(list));

    console.log("Saved video:", newVideo);
    alert("Video saved locally! You can now use it in the feed.");

    setTitle("");
    setYoutubeUrl("");
    setTags("");
    setCourseName("");
  };

  return (
    <main className="min-h-screen bg-black text-white flex flex-col">
      <NavBar />

      <div className="flex-grow flex justify-center items-start pt-10">
        <div className="w-full max-w-md bg-gray-900 p-6 rounded-xl">
          <h1 className="text-2xl font-semibold mb-4">
            Upload a Learning Reel
          </h1>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm mb-1">Title</label>
              <input
                className="w-full px-3 py-2 rounded bg-black text-white text-sm"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Intro to Python in 60 sec"
              />
            </div>

            <div>
              <label className="block text-sm mb-1">YouTube URL</label>
              <input
                className="w-full px-3 py-2 rounded bg-black text-white text-sm"
                value={youtubeUrl}
                onChange={(e) => setYoutubeUrl(e.target.value)}
                placeholder="https://www.youtube.com/watch?v=..."
              />
            </div>

            <div>
              <label className="block text-sm mb-1">
                Tags (comma separated)
              </label>
              <input
                className="w-full px-3 py-2 rounded bg-black text-white text-sm"
                value={tags}
                onChange={(e) => setTags(e.target.value)}
                placeholder="python, basics, beginner"
              />
            </div>

            <div>
              <label className="block text-sm mb-1">Course Name</label>
              <input
                className="w-full px-3 py-2 rounded bg-black text-white text-sm"
                value={courseName}
                onChange={(e) => setCourseName(e.target.value)}
                placeholder="Python Micro-course"
              />
            </div>

            <button
              type="submit"
              className="w-full py-2 rounded bg-green-500 text-black font-semibold mt-2"
            >
              Submit Reel
            </button>
          </form>
        </div>
      </div>
    </main>
  );
}
