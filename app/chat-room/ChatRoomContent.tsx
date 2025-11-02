'use client';

import { useState, useEffect, useRef, useMemo } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Header from '../components/Header';

interface Message {
  message_id: string;
  sender_name: string;
  content: string;
  timestamp: string;
}

export default function ChatRoomContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const roomName = searchParams.get('room') || 'Unknown Room';
  const displayName = searchParams.get('displayName') || 'Guest';

  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isSending, setIsSending] = useState(false);
  const [showShareToast, setShowShareToast] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // Load messages when component mounts or room changes
  useEffect(() => {
    if (!roomName || roomName === 'Unknown Room') {
      setIsLoading(false);
      return;
    }

    setIsLoading(true);

    // Load initial messages
    const loadMessages = async () => {
      try {
        const response = await fetch(
          `/api/rooms/${encodeURIComponent(roomName)}/messages`
        );
        const data = await response.json();

        if (response.ok && data.messages) {
          setMessages(data.messages);
        } else {
          console.error('Failed to load messages:', data.error);
        }
      } catch (error) {
        console.error('Error loading messages:', error);
      } finally {
        setIsLoading(false);
      }
    };

    loadMessages();

    // Set up real-time updates using Server-Sent Events
    const eventSource = new EventSource(
      `/api/rooms/${encodeURIComponent(roomName)}/messages/stream`
    );

    eventSource.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);

        if (data.type === 'new_messages' && data.messages) {
          setMessages((prevMessages) => {
            // Add new messages to the existing ones
            const prevIds = new Set(prevMessages.map((m) => m.message_id));
            const uniqueNewMessages = data.messages.filter(
              (m: Message) => !prevIds.has(m.message_id)
            );

            if (uniqueNewMessages.length > 0) {
              return [...prevMessages, ...uniqueNewMessages];
            }
            return prevMessages;
          });
        } else if (data.type === 'messages_updated' && data.messages) {
          // Messages were deleted or changed, replace entire list
          setMessages(data.messages);
        }
      } catch (error) {
        console.error('Error parsing SSE message:', error);
      }
    };

    eventSource.onerror = (error) => {
      console.error('SSE connection error:', error);
      // EventSource will automatically try to reconnect
    };

    // Cleanup on unmount or room change
    return () => {
      eventSource.close();
    };
  }, [roomName]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!newMessage.trim() || isSending) return;

    setIsSending(true);
    const messageContent = newMessage.trim();
    setNewMessage(''); // Clear input immediately for better UX

    try {
      const response = await fetch(
        `/api/rooms/${encodeURIComponent(roomName)}/messages`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            sender_name: displayName,
            content: messageContent,
          }),
        }
      );

      const data = await response.json();

      if (response.ok && data.message) {
        // Add the message from the server response (with deduplication)
        setMessages((prev) => {
          // Check if message already exists to avoid duplicates
          const exists = prev.some(
            (m) => m.message_id === data.message.message_id
          );
          if (exists) {
            return prev;
          }
          return [...prev, data.message];
        });
      } else {
        // If save failed, restore the message to input
        setNewMessage(messageContent);
        alert(data.error || 'Failed to send message. Please try again.');
      }
    } catch (error) {
      console.error('Error sending message:', error);
      setNewMessage(messageContent);
      alert('Failed to send message. Please try again.');
    } finally {
      setIsSending(false);
    }
  };

  const handleExitRoom = () => {
    if (confirm('Are you sure you want to exit this room?')) {
      router.push('/join-room');
    }
  };

  const handleVaporizeHistory = async () => {
    if (
      !confirm(
        'Are you sure you want to delete all chat history? This cannot be undone.'
      )
    ) {
      return;
    }

    try {
      const response = await fetch(
        `/api/rooms/${encodeURIComponent(roomName)}/messages`,
        {
          method: 'DELETE',
        }
      );

      const data = await response.json();

      if (response.ok) {
        setMessages([]);
        alert(`Deleted ${data.deleted_count || 0} messages`);
      } else {
        alert(data.error || 'Failed to delete messages');
      }
    } catch (error) {
      console.error('Error deleting messages:', error);
      alert('Failed to delete messages. Please try again.');
    }
  };

  const handleShareLink = async () => {
    try {
      // Generate the share link with the room name as a query parameter
      const shareUrl = `${
        window.location.origin
      }/join-room?room=${encodeURIComponent(roomName)}`;

      // Copy to clipboard
      await navigator.clipboard.writeText(shareUrl);

      // Show toast notification
      setShowShareToast(true);
      setTimeout(() => {
        setShowShareToast(false);
      }, 3000);
    } catch (error) {
      console.error('Error copying link to clipboard:', error);
      // Fallback: show the link in an alert if clipboard API fails
      const shareUrl = `${
        window.location.origin
      }/join-room?room=${encodeURIComponent(roomName)}`;
      alert(`Share this link:\n\n${shareUrl}`);
    }
  };

  const formatTimestamp = (timestamp: string) => {
    const date = new Date(timestamp);
    return date.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  // Deduplicate messages by message_id to prevent rendering duplicates
  const uniqueMessages = useMemo(() => {
    const seen = new Set<string>();
    return messages.filter((message) => {
      if (seen.has(message.message_id)) {
        return false;
      }
      seen.add(message.message_id);
      return true;
    });
  }, [messages]);

  return (
    <div className="min-h-screen flex flex-col bg-[#F8F9FA]">
      <Header />

      {/* Share Link Toast Notification */}
      {showShareToast && (
        <div className="fixed top-20 left-1/2 transform -translate-x-1/2 bg-[#2E2E2E] text-white px-6 py-3 rounded-lg shadow-lg z-50 flex items-center gap-2 animate-fade-in">
          <svg
            className="w-5 h-5"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M5 13l4 4L19 7"
            />
          </svg>
          <span>Link copied to clipboard!</span>
        </div>
      )}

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
            {isLoading ? (
              <div className="flex items-center justify-center h-full">
                <p className="text-[#2E2E2E]/60 text-center">
                  Loading messages...
                </p>
              </div>
            ) : uniqueMessages.length === 0 ? (
              <div className="flex items-center justify-center h-full">
                <p className="text-[#2E2E2E]/60 text-center">
                  No messages yet. Start the conversation!
                </p>
              </div>
            ) : (
              uniqueMessages.map((message, index) => (
                <div key={`${message.message_id}-${index}`}>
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
                  {index < uniqueMessages.length - 1 && (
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
            <div className="flex gap-3 flex-wrap">
              <button
                onClick={handleShareLink}
                className="flex-1 bg-[#4FC3F7] hover:bg-[#4FC3F7]/90 text-white py-3 rounded-lg font-semibold transition-all duration-200 shadow-md hover:shadow-lg"
              >
                Share Link
              </button>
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
                disabled={isSending || !newMessage.trim()}
                className="flex-1 bg-[#2E2E2E] hover:bg-[#2E2E2E]/90 text-white py-3 rounded-lg font-semibold transition-all duration-200 shadow-md hover:shadow-lg disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isSending ? 'Sending...' : 'Send Message'}
              </button>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
