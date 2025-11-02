'use client';

import { useState, useEffect, useRef, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Header from '../components/Header';

interface Message {
  message_id: string;
  sender_name: string;
  content: string;
  timestamp: string;
}

// Hardcoded sample messages based on the sample data
const sampleMessages: Message[] = [
  {
    message_id: 'm001',
    sender_name: 'Sarah Johnson',
    content: 'Hey Alex! Are you still hiring for that PM role at CloudSync?',
    timestamp: '2025-11-02T15:20:00Z',
  },
  {
    message_id: 'm002',
    sender_name: 'Alex Chen',
    content:
      'Hey Sarah! Yes, we actually have a new opening. Would you like to chat more?',
    timestamp: '2025-11-02T15:22:00Z',
  },
  {
    message_id: 'm003',
    sender_name: 'Sarah Johnson',
    content: 'Absolutely! Can we set up a quick call?',
    timestamp: '2025-11-02T15:25:00Z',
  },
  {
    message_id: 'm004',
    sender_name: 'Priya Patel',
    content: "Hey Alex, I've attached the UX mockups for review.",
    timestamp: '2025-10-28T09:40:00Z',
  },
  {
    message_id: 'm005',
    sender_name: 'Alex Chen',
    content: "Looks great, Priya! Sure, let's sync next week!",
    timestamp: '2025-10-28T09:42:00Z',
  },
];

function ChatRoomContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const roomName = searchParams.get('room') || 'Unknown Room';
  const displayName = searchParams.get('displayName') || 'Guest';

  const [messages, setMessages] = useState<Message[]>(sampleMessages);
  const [newMessage, setNewMessage] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();

    if (!newMessage.trim()) return;

    const message: Message = {
      message_id: `m${Date.now()}`,
      sender_name: displayName,
      content: newMessage,
      timestamp: new Date().toISOString(),
    };

    setMessages([...messages, message]);
    setNewMessage('');
  };

  const handleExitRoom = () => {
    if (confirm('Are you sure you want to exit this room?')) {
      router.push('/join-room');
    }
  };

  const handleVaporizeHistory = () => {
    if (
      confirm(
        'Are you sure you want to delete all chat history? This cannot be undone.'
      )
    ) {
      setMessages([]);
    }
  };

  const formatTimestamp = (timestamp: string) => {
    const date = new Date(timestamp);
    return date.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F8F9FA]">
      <Header />

      <main className="flex-1 flex flex-col container mx-auto px-4 py-6 max-w-6xl">
        {/* Room Indicator */}
        <div className="bg-[#E0E0E0] px-4 py-2 rounded-t-lg mb-2">
          <p className="text-sm text-[#2E2E2E]">
            You are Now in Room:{' '}
            <span className="font-semibold font-mono">{roomName}</span>
          </p>
        </div>

        {/* Messages Window */}
        <div className="flex-1 bg-white rounded-b-lg shadow-lg overflow-hidden flex flex-col border border-[#E0E0E0]">
          <div className="flex-1 overflow-y-auto p-6 space-y-4">
            {messages.length === 0 ? (
              <div className="flex items-center justify-center h-full">
                <p className="text-[#2E2E2E]/60 text-center">
                  No messages yet. Start the conversation!
                </p>
              </div>
            ) : (
              messages.map((message, index) => (
                <div key={message.message_id}>
                  <div className="flex items-start gap-3 mb-2">
                    <div className="font-mono font-semibold text-[#4FC3F7] min-w-[120px]">
                      {message.sender_name}:
                    </div>
                    <div className="flex-1">
                      <p className="text-[#2E2E2E]">{message.content}</p>
                      <p className="text-xs text-[#2E2E2E]/50 mt-1">
                        {formatTimestamp(message.timestamp)}
                      </p>
                    </div>
                  </div>
                  {index < messages.length - 1 && (
                    <div className="border-b border-[#4FC3F7] my-4 opacity-30"></div>
                  )}
                </div>
              ))
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Message Input Area */}
          <div className="border-t border-[#E0E0E0] p-4 bg-[#F8F9FA]">
            <form onSubmit={handleSendMessage} className="mb-3">
              <textarea
                value={newMessage}
                onChange={(e) => setNewMessage(e.target.value)}
                placeholder="Type your message here..."
                className="w-full px-4 py-3 border border-[#E0E0E0] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#4FC3F7] focus:border-transparent resize-none"
                rows={3}
              />
            </form>

            {/* Action Buttons */}
            <div className="flex gap-3">
              <button
                onClick={handleExitRoom}
                className="flex-1 bg-red-500 hover:bg-red-600 text-white py-3 rounded-lg font-semibold transition-all duration-200 shadow-md hover:shadow-lg"
              >
                Exit Room
              </button>
              <button
                onClick={handleVaporizeHistory}
                className="flex-1 bg-[#2E2E2E] hover:bg-[#2E2E2E]/90 text-white py-3 rounded-lg font-semibold transition-all duration-200 shadow-md hover:shadow-lg"
              >
                Vaporize History
              </button>
              <button
                onClick={handleSendMessage}
                className="flex-1 bg-[#2E2E2E] hover:bg-[#2E2E2E]/90 text-white py-3 rounded-lg font-semibold transition-all duration-200 shadow-md hover:shadow-lg"
              >
                Send Message
              </button>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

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
