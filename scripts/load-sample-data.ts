import { readFileSync, existsSync } from 'fs';
import { join } from 'path';
import { MongoClient, MongoClientOptions } from 'mongodb';
import { config } from 'dotenv';

// Load environment variables from .env files
// Load .env first, then .env.local (which will override .env values)
config({ path: '.env' });
if (existsSync('.env.local')) {
  config({ path: '.env.local', override: true });
}

interface SampleData {
  users: Array<{
    user_id: string;
    name: string;
    headline: string;
    company: string;
    profile_pic: string;
    location: string;
    last_active: string;
  }>;
  connections: Array<{
    user_id: string;
    connection_id: string;
    status: string;
    connected_since: string | null;
  }>;
  conversations: Array<{
    conversation_id: string;
    participants: string[];
    last_message: string;
    last_updated: string;
  }>;
  messages: Array<{
    message_id: string;
    conversation_id: string;
    sender_id: string;
    content: string;
    timestamp: string;
    type: string;
    read_by: string[];
  }>;
}

async function loadSampleData() {
  let client: MongoClient | null = null;
  try {
    // Read the sample data file
    const filePath = join(process.cwd(), 'public', 'sample-data.json');
    const fileContent = readFileSync(filePath, 'utf-8');
    const data: SampleData = JSON.parse(fileContent);

    // Check for MongoDB URI
    if (!process.env.MONGODB_URI) {
      throw new Error('Please define the MONGODB_URI environment variable');
    }

    // Create MongoDB client
    const options: MongoClientOptions = {
      appName: 'load-sample-data',
      maxIdleTimeMS: 5000,
    };
    client = new MongoClient(process.env.MONGODB_URI, options);

    // Connect to MongoDB
    await client.connect();
    console.log('Connected to MongoDB');

    // Extract database name from URI or use default
    let dbName = process.env.MONGODB_DB_NAME || 'chat-app';
    try {
      const uri = new URL(process.env.MONGODB_URI);
      // Extract database name from pathname if available
      if (uri.pathname && uri.pathname.length > 1) {
        dbName = uri.pathname.slice(1).split('?')[0]; // Remove leading '/' and query params
      }
    } catch (e) {
      // If URL parsing fails, use default or env variable
      console.log(
        'Could not parse database name from URI, using default or MONGODB_DB_NAME'
      );
    }
    const db = client.db(dbName);
    console.log(`Using database: ${dbName}`);

    // Load users
    if (data.users && data.users.length > 0) {
      const usersCollection = db.collection('users');
      // Clear existing users (optional - comment out if you want to keep existing data)
      await usersCollection.deleteMany({});
      // Insert users
      const resultUsers = await usersCollection.insertMany(data.users);
      console.log(`Inserted ${resultUsers.insertedCount} users`);
    }

    // Load connections
    if (data.connections && data.connections.length > 0) {
      const connectionsCollection = db.collection('connections');
      await connectionsCollection.deleteMany({});
      const resultConnections = await connectionsCollection.insertMany(
        data.connections
      );
      console.log(`Inserted ${resultConnections.insertedCount} connections`);
    }

    // Load conversations
    if (data.conversations && data.conversations.length > 0) {
      const conversationsCollection = db.collection('conversations');
      await conversationsCollection.deleteMany({});
      const resultConversations = await conversationsCollection.insertMany(
        data.conversations
      );
      console.log(
        `Inserted ${resultConversations.insertedCount} conversations`
      );
    }

    // Load messages
    if (data.messages && data.messages.length > 0) {
      const messagesCollection = db.collection('messages');
      await messagesCollection.deleteMany({});
      const resultMessages = await messagesCollection.insertMany(data.messages);
      console.log(`Inserted ${resultMessages.insertedCount} messages`);
    }

    console.log('Sample data loaded successfully!');
  } catch (error) {
    console.error('Error loading sample data:', error);
    throw error;
  } finally {
    // Close the connection
    if (client) {
      await client.close();
      console.log('MongoDB connection closed');
    }
  }
}

// Run the script
loadSampleData().catch((error) => {
  console.error('Failed to load sample data:', error);
  process.exit(1);
});
