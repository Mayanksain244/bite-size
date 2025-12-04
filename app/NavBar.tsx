"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export default function NavBar() {
  const path = usePathname();

  const linkClass = (href: string) =>
    "px-3 py-2 rounded " +
    (path === href ? "bg-white text-black" : "text-gray-300");

  return (
    <nav className="w-full flex justify-center gap-4 bg-gray-900 py-3 border-b border-gray-800">
      <Link href="/" className={linkClass("/")}>Home</Link>
      <Link href="/creator" className={linkClass("/creator")}>Creator</Link>
      <Link href="/playlist" className={linkClass("/playlist")}>Playlist</Link>
    </nav>
  );
}
