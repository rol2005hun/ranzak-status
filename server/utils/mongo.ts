import { MongoClient } from 'mongodb';

import type { Db } from 'mongodb';

const globalForMongo = globalThis as typeof globalThis & {
  __statusMongoPromise?: Promise<MongoClient>;
};

export async function getMongoDb(): Promise<Db | null> {
  const config = useRuntimeConfig();
  const uri = config.mongodbUri || process.env.MONGODB_URI || '';
  if (!uri) return null;

  if (!globalForMongo.__statusMongoPromise) {
    const client = new MongoClient(uri, {
      maxPoolSize: 5,
      serverSelectionTimeoutMS: 5_000
    });
    globalForMongo.__statusMongoPromise = client.connect().catch((error: unknown) => {
      globalForMongo.__statusMongoPromise = undefined;
      throw error;
    });
  }

  const client = await globalForMongo.__statusMongoPromise;
  return client.db();
}
