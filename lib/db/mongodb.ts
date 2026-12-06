import mongoose from "mongoose";
import { debugLog } from "@db/debug/logger";

type MongooseCache = { connection: typeof mongoose | null; promise: Promise<typeof mongoose> | null };
const globalForMongoose = globalThis as typeof globalThis & { mongooseCache?: MongooseCache };
const cache = (globalForMongoose.mongooseCache ??= { connection: null, promise: null });

export async function connectToDatabase(): Promise<typeof mongoose> {
  if (cache.connection) {
    debugLog("mongodb", "connection.reused", { readyState: mongoose.connection.readyState });
    return cache.connection;
  }
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    const error = new Error("MONGODB_URI is required to connect to the database.");
    debugLog("mongodb", "connection.configuration_error", error);
    throw error;
  }
  if (!cache.promise) {
    mongoose.set("debug", (collectionName, methodName, ...methodArgs) => {
      debugLog("mongodb", "query", { collection: collectionName, operation: methodName, args: methodArgs });
    });
    debugLog("mongodb", "connection.start", { database: new URL(uri).pathname.replace(/^\//, "") });
    cache.promise = mongoose.connect(uri, { bufferCommands: false }).then((connection) => {
      debugLog("mongodb", "connection.ready", { host: connection.connection.host, database: connection.connection.name });
      return connection;
    }).catch((error: unknown) => {
      cache.promise = null;
      debugLog("mongodb", "connection.error", error);
      throw error;
    });
  }
  cache.connection = await cache.promise;
  return cache.connection;
}
