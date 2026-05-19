import mongoose from 'mongoose';
import dns from 'dns';
import { MONGO_URI } from './env.js';
import logger from '../utils/logger.js';

// Force Google DNS to fix SRV record resolution on networks with IPv6 DNS issues
// (e.g., Reliance ISP returns ECONNREFUSED for _mongodb._tcp SRV queries)
dns.setServers(['8.8.8.8', '8.8.4.4']);

// Fail queries immediately when DB is not connected (don't buffer/hang)
// This allows routes to fall back to JSON backup instantly
mongoose.set('bufferCommands', false);

const connectDB = async () => {
  try {
    logger.info('Attempting to connect to MongoDB...');
    let uri = MONGO_URI || process.env.MONGODB_ATLAS_URI;
    // Default Atlas connection defaults to 'test' if no name provided.
    // Our data is currently in the 'test' database.
    const sanitizedUri = uri ? uri.replace(/:([^@]+)@/, ':****@') : 'UNDEFINED';
    logger.info(`Using URI: ${sanitizedUri}`);

    if (!uri) {
      throw new Error("MONGODB_ATLAS_URI is not defined in environment variables");
    }

    const conn = await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 10000, // How long to find a server
      socketTimeoutMS: 10000,          // How long to wait for socket response
      connectTimeoutMS: 10000,         // How long for initial TCP connect
      heartbeatFrequencyMS: 5000,      // Ping MongoDB every 5s to detect dead connections early
      minHeartbeatFrequencyMS: 1000,   // Minimum time between heartbeats
      maxIdleTimeMS: 30000,            // Close idle connections after 30s before NAT kills them
      family: 4,                       // Force IPv4 to avoid IPv6 DNS issues
      retryWrites: true,
      w: 'majority',
    });

    logger.info(`✅ MongoDB Connected: ${conn.connection.host}`);

    // Handle connection events
    mongoose.connection.on('error', (err) => {
      logger.error(`MongoDB connection error: ${err}`);
    });

    mongoose.connection.on('disconnected', () => {
      logger.warn('MongoDB disconnected. Attempting to reconnect...');
    });

    mongoose.connection.on('reconnected', () => {
      logger.info('MongoDB reconnected successfully');
    });

  } catch (error) {
    logger.error(`❌ MongoDB Connection Failed: ${error.message}`);
    logger.error('Please check:');
    logger.error('1. Internet connectivity');
    logger.error('2. MongoDB Atlas cluster status');
    logger.error('3. DNS resolution (try using Google DNS: 8.8.8.8)');

    throw error; // Re-throw so startServer knows it failed
  }
};

export default connectDB;
