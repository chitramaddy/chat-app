'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Header from './components/Header';

export default function Home() {
  const router = useRouter();

  useEffect(() => {
    // Redirect to create room page on mount
    router.push('/create-room');
  }, [router]);

  return (
    <div className="min-h-screen flex flex-col bg-[#F8F9FA]">
      <Header />
      <main className="flex-1 flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-[#2E2E2E] mb-4">
            Redirecting to Create Room...
          </h1>
        </div>
      </main>
    </div>
  );
}
