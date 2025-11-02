'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

export default function Header() {
  const pathname = usePathname();

  return (
    <header className="w-full border-b border-[#E0E0E0] bg-white shadow-sm">
      <div className="container mx-auto px-4 py-4 flex justify-between items-center">
        {/* Logo */}
        <Link href="/" className="font-poppins text-2xl font-bold bg-gradient-to-r from-[#D4A657] to-[#D4A657]/80 bg-clip-text text-transparent">
          Chat APP
        </Link>

        {/* Navigation */}
        <nav className="flex gap-6">
          <Link
            href="/create-room"
            className={`px-4 py-2 rounded-lg transition-all duration-200 ${
              pathname === '/create-room'
                ? 'text-[#4FC3F7] font-semibold border-b-2 border-[#4FC3F7]'
                : 'text-[#2E2E2E] hover:text-[#4FC3F7]'
            }`}
          >
            Create Room
          </Link>
          <Link
            href="/join-room"
            className={`px-4 py-2 rounded-lg transition-all duration-200 ${
              pathname === '/join-room'
                ? 'text-[#4FC3F7] font-semibold border-b-2 border-[#4FC3F7]'
                : 'text-[#2E2E2E] hover:text-[#4FC3F7]'
            }`}
          >
            Join Room
          </Link>
        </nav>
      </div>
    </header>
  );
}

