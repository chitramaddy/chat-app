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

    // Check if room already exists
    const existingRoom = await roomsCollection.findOne({ room_name: roomName });
    if (existingRoom) {
      return NextResponse.json(
        { error: 'Room already exists' },
        { status: 409 }
      );
    }

    // Create new room
    const room = {
      room_name: roomName,
      password: password, // In production, hash this password
      created_at: new Date().toISOString(),
      created_by: displayName,
      participants: [displayName],
    };

    const result = await roomsCollection.insertOne(room);

    // Save user info
    await saveUser(db, displayName);

    return NextResponse.json({
      success: true,
      room_id: result.insertedId.toString(),
      room_name: roomName,
    });
  } catch (error) {
    console.error('Error creating room:', error);
    return NextResponse.json(
      { error: 'Failed to create room' },
      { status: 500 }
    );
  }
}

async function saveUser(db: any, displayName: string) {
  const usersCollection = db.collection('users');

  // Check if user exists by display name
  const existingUser = await usersCollection.findOne({ name: displayName });

  if (!existingUser) {
    // Create new user
    await usersCollection.insertOne({
      name: displayName,
      last_active: new Date().toISOString(),
      created_at: new Date().toISOString(),
    });
  } else {
    // Update last active
    await usersCollection.updateOne(
      { name: displayName },
      { $set: { last_active: new Date().toISOString() } }
    );
  }
}
