import { NextRequest, NextResponse } from 'next/server';
import client from '@/lib/mongodb';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { roomName, password, displayName } = body;

    if (!roomName || !password || !displayName) {
      return NextResponse.json(
        { error: 'Room name, password, and display name are required' },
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

    const roomsCollection = db.collection('rooms');

    // Find room and validate password
    const room = await roomsCollection.findOne({ room_name: roomName });

    if (!room) {
      return NextResponse.json({ error: 'Room not found' }, { status: 404 });
    }

    if (room.password !== password) {
      return NextResponse.json({ error: 'Invalid password' }, { status: 401 });
    }

    // Add participant if not already in list
    if (!room.participants || !room.participants.includes(displayName)) {
      await roomsCollection.updateOne(
        { room_name: roomName },
        { $addToSet: { participants: displayName } }
      );
    }

    // Save user info
    await saveUser(db, displayName);

    return NextResponse.json({
      success: true,
      room_name: roomName,
    });
  } catch (error) {
    console.error('Error joining room:', error);
    return NextResponse.json({ error: 'Failed to join room' }, { status: 500 });
  }
}

async function saveUser(db: any, displayName: string) {
  const usersCollection = db.collection('users');

  const existingUser = await usersCollection.findOne({ name: displayName });

  if (!existingUser) {
    await usersCollection.insertOne({
      name: displayName,
      last_active: new Date().toISOString(),
      created_at: new Date().toISOString(),
    });
  } else {
    await usersCollection.updateOne(
      { name: displayName },
      { $set: { last_active: new Date().toISOString() } }
    );
  }
}
