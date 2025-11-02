import { Suspense } from 'react';
import Header from '../components/Header';
import ChatRoomContent from './ChatRoomContent';

// Force dynamic rendering to prevent static generation
export const dynamic = 'force-dynamic';

export default function ChatRoomPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex flex-col bg-[#F8F9FA]">
          <Header />
          <main className="flex-1 flex items-center justify-center">
            <p className="text-[#2E2E2E]">Loading chat room...</p>
          </main>
        </div>
      }
    >
      <ChatRoomContent />
    </Suspense>
  );
}
