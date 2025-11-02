import { NextRequest } from 'next/server';
import client from '@/lib/mongodb';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ roomName: string }> }
) {
  try {
    const { roomName: roomNameParam } = await params;
    const roomName = decodeURIComponent(roomNameParam);

    // Connect to MongoDB
    await client.connect();
    const uri = new URL(process.env.MONGODB_URI!);
    const dbName =
      uri.pathname.slice(1).split('?')[0] ||
      process.env.MONGODB_DB_NAME ||
      'chat-app';
    const db = client.db(dbName);
    const messagesCollection = db.collection('messages');

    let lastMessageCount = 0;

    // Create a readable stream for SSE
    const stream = new ReadableStream({
      async start(controller) {
        const encoder = new TextEncoder();

        const sendData = (data: any) => {
          try {
            const message = `data: ${JSON.stringify(data)}\n\n`;
            controller.enqueue(encoder.encode(message));
          } catch (error) {
            console.error('Error sending SSE data:', error);
          }
        };

        // Send initial connection message
        sendData({ type: 'connected', room: roomName });

        // Get initial message count
        try {
          const initialMessages = await messagesCollection
            .find({ room_name: roomName })
            .toArray();
          lastMessageCount = initialMessages.length;
        } catch (error) {
          console.error('Error getting initial message count:', error);
        }

        // Poll MongoDB for changes and send updates via SSE
        const pollInterval = setInterval(async () => {
          try {
            // Check if request was aborted
            if (request.signal.aborted) {
              clearInterval(pollInterval);
              controller.close();
              return;
            }

            const messages = await messagesCollection
              .find({ room_name: roomName })
              .sort({ timestamp: 1 })
              .toArray();

            const currentCount = messages.length;

            // Check if there are new messages
            if (currentCount > lastMessageCount) {
              const newMessages = messages
                .slice(lastMessageCount)
                .map((msg) => ({
                  message_id: msg.message_id || msg._id.toString(),
                  sender_name: msg.sender_name,
                  content: msg.content,
                  timestamp: msg.timestamp,
                }));

              sendData({
                type: 'new_messages',
                messages: newMessages,
              });

              lastMessageCount = currentCount;
            } else if (currentCount < lastMessageCount) {
              // Messages were deleted
              sendData({
                type: 'messages_updated',
                messages: messages.map((msg) => ({
                  message_id: msg.message_id || msg._id.toString(),
                  sender_name: msg.sender_name,
                  content: msg.content,
                  timestamp: msg.timestamp,
                })),
              });

              lastMessageCount = currentCount;
            }
          } catch (error) {
            console.error('Error polling messages in SSE:', error);
            sendData({ type: 'error', message: 'Failed to check for updates' });
          }
        }, 200); // Check every 200ms for near real-time

        // Handle client disconnect
        request.signal.addEventListener('abort', () => {
          clearInterval(pollInterval);
          try {
            controller.close();
          } catch (error) {
            // Ignore errors on close
          }
        });

        // Send heartbeat every 15 seconds to keep connection alive
        const heartbeatInterval = setInterval(() => {
          if (!request.signal.aborted) {
            sendData({ type: 'heartbeat' });
          } else {
            clearInterval(heartbeatInterval);
          }
        }, 15000);
      },
    });

    return new Response(stream, {
      headers: {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache, no-transform',
        Connection: 'keep-alive',
        'X-Accel-Buffering': 'no',
      },
    });
  } catch (error) {
    console.error('Error setting up SSE stream:', error);
    return new Response(JSON.stringify({ error: 'Error setting up stream' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
}
