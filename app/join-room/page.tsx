'use client';

import { useState, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Header from '../components/Header';

function JoinRoomContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const roomParam = searchParams.get('room');

  // Initialize state with room name from URL if available
  // Suspense ensures searchParams is available when this renders
  const [formData, setFormData] = useState({
    roomName: roomParam ? decodeURIComponent(roomParam) : '',
    password: '',
    displayName: '',
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Basic validation
    if (!formData.roomName || !formData.password || !formData.displayName) {
      setError('Please fill in all fields');
      return;
    }

    setError('');
    setIsLoading(true);

    try {
      const response = await fetch('/api/rooms/join', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          roomName: formData.roomName,
          password: formData.password,
          displayName: formData.displayName,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.error || 'Failed to join room');
        setIsLoading(false);
        return;
      }

      // Navigate to chat room on success
      router.push(
        `/chat-room?room=${encodeURIComponent(
          formData.roomName
        )}&displayName=${encodeURIComponent(formData.displayName)}`
      );
    } catch (error) {
      console.error('Error joining room:', error);
      setError('Failed to join room. Please try again.');
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F8F9FA]">
      <Header />

      <main className="flex-1 flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-md">
          {/* Title */}
          <h1 className="text-4xl font-bold text-[#2E2E2E] mb-8 text-center">
            JOIN A ROOM
          </h1>

          {/* Form */}
          <form
            onSubmit={handleSubmit}
            className="space-y-6 bg-white p-8 rounded-2xl shadow-lg"
          >
            {error && (
              <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded">
                {error}
              </div>
            )}
            {/* Room Name */}
            <div>
              <label
                htmlFor="roomName"
                className="block text-sm font-medium text-[#2E2E2E] mb-2"
              >
                Specify a Room Name
              </label>
              <input
                type="text"
                id="roomName"
                name="roomName"
                value={formData.roomName}
                onChange={handleChange}
                className="w-full px-4 py-3 border border-[#E0E0E0] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#4FC3F7] focus:border-transparent transition-all"
                placeholder="Enter room name"
              />
            </div>

            {/* Password */}
            <div>
              <label
                htmlFor="password"
                className="block text-sm font-medium text-[#2E2E2E] mb-2"
              >
                Specify Password
              </label>
              <input
                type="password"
                id="password"
                name="password"
                value={formData.password}
                onChange={handleChange}
                className="w-full px-4 py-3 border border-[#E0E0E0] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#4FC3F7] focus:border-transparent transition-all"
                placeholder="Enter password"
              />
            </div>

            {/* Display Name */}
            <div>
              <label
                htmlFor="displayName"
                className="block text-sm font-medium text-[#2E2E2E] mb-2"
              >
                Specify Your Display Name
              </label>
              <input
                type="text"
                id="displayName"
                name="displayName"
                value={formData.displayName}
                onChange={handleChange}
                className="w-full px-4 py-3 border border-[#E0E0E0] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#4FC3F7] focus:border-transparent transition-all"
                placeholder="Enter your display name"
              />
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={isLoading}
              className="w-full bg-[#4FC3F7] text-white py-3 rounded-lg font-semibold hover:bg-[#4FC3F7]/90 transition-all duration-200 shadow-md hover:shadow-lg disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isLoading ? 'JOINING...' : 'JOIN'}
            </button>
          </form>

          {/* Friendly microcopy */}
          <p className="text-center text-sm text-[#2E2E2E]/60 mt-6">
            Welcome back, ready to chat?
          </p>
        </div>
      </main>
    </div>
  );
}

// Force dynamic rendering to prevent static generation
export const dynamic = 'force-dynamic';

export default function JoinRoomPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex flex-col bg-[#F8F9FA]">
          <Header />
          <main className="flex-1 flex items-center justify-center">
            <p className="text-[#2E2E2E]">Loading join room...</p>
          </main>
        </div>
      }
    >
      <JoinRoomContent />
    </Suspense>
  );
}
