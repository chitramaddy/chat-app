import { NextRequest, NextResponse } from 'next/server';
import client from '@/lib/mongodb';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ roomName: string }> }
) {
  try {
    const { roomName: roomNameParam } = await params;
    const roomName = decodeURIComponent(roomNameParam);

    // Connect to MongoDB (safe to call multiple times)
    await client.connect();

    const uri = new URL(process.env.MONGODB_URI!);
    const dbName =
      uri.pathname.slice(1).split('?')[0] ||
      process.env.MONGODB_DB_NAME ||
      'chat-app';
    const db = client.db(dbName);

    const messagesCollection = db.collection('messages');

    // Get all messages for this room, sorted by timestamp
    const messages = await messagesCollection
      .find({ room_name: roomName })
      .sort({ timestamp: 1 })
      .toArray();

    return NextResponse.json({
      success: true,
      messages: messages.map((msg) => ({
        message_id: msg.message_id || msg._id.toString(),
        sender_name: msg.sender_name,
        content: msg.content,
        timestamp: msg.timestamp,
      })),
    });
  } catch (error) {
    console.error('Error fetching messages:', error);
    return NextResponse.json(
      { error: 'Failed to fetch messages' },
      { status: 500 }
    );
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ roomName: string }> }
) {
  try {
    const { roomName: roomNameParam } = await params;
    const roomName = decodeURIComponent(roomNameParam);
    const body = await request.json();
    const { sender_name, content } = body;

    if (!sender_name || !content) {
      return NextResponse.json(
        { error: 'Sender name and content are required' },
        { status: 400 }
      );
    }

    // Connect to MongoDB (safe to call multiple times)
    await client.connect();

    const uri = new URL(process.env.MONGODB_URI!);
    const dbName =
      uri.pathname.slice(1).split('?')[0] ||
      process.env.MONGODB_DB_NAME ||
      'chat-app';
    const db = client.db(dbName);

    const messagesCollection = db.collection('messages');

    // Create message
    const message = {
      message_id: `m${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      room_name: roomName,
      sender_name: sender_name,
      content: content,
      timestamp: new Date().toISOString(),
      type: 'text',
    };

    const result = await messagesCollection.insertOne(message);

    // Update room's last message timestamp
    const roomsCollection = db.collection('rooms');
    await roomsCollection.updateOne(
      { room_name: roomName },
      { $set: { last_updated: new Date().toISOString() } }
    );

    return NextResponse.json({
      success: true,
      message: {
        message_id: message.message_id,
        sender_name: message.sender_name,
        content: message.content,
        timestamp: message.timestamp,
      },
    });
  } catch (error) {
    console.error('Error sending message:', error);
    return NextResponse.json(
      { error: 'Failed to send message' },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ roomName: string }> }
) {
  try {
    const { roomName: roomNameParam } = await params;
    const roomName = decodeURIComponent(roomNameParam);

    // Connect to MongoDB (safe to call multiple times)
    await client.connect();

    const uri = new URL(process.env.MONGODB_URI!);
    const dbName =
      uri.pathname.slice(1).split('?')[0] ||
      process.env.MONGODB_DB_NAME ||
      'chat-app';
    const db = client.db(dbName);

    const messagesCollection = db.collection('messages');

    // Delete all messages for this room
    const result = await messagesCollection.deleteMany({ room_name: roomName });

    return NextResponse.json({
      success: true,
      deleted_count: result.deletedCount,
    });
  } catch (error) {
    console.error('Error deleting messages:', error);
    return NextResponse.json(
      { error: 'Failed to delete messages' },
      { status: 500 }
    );
  }
}
