import { createServer } from "http";
import mongoose from "mongoose";
import { createApp } from "./app";
import { environment } from "./config/environment";
import { connectDatabase, disconnectDatabase } from "./config/database";
import { createSocketServer } from "./sockets/socket";

const app = createApp();
const httpServer = createServer(app);
createSocketServer(httpServer);

async function start(): Promise<void> {
  try {
    await connectDatabase();
    console.log("MongoDB connected");
  } catch (error) {
    if (environment.NODE_ENV === "production") {
      console.error("Database connection failed", error);
      process.exit(1);
    }
    console.warn("MongoDB unavailable; starting API in degraded development mode");
  }

  httpServer.listen(environment.PORT, () => {
    console.log(`API listening on http://localhost:${environment.PORT}`);
  });
}

async function shutdown(signal: string): Promise<void> {
  console.log(`${signal} received; shutting down`);
  httpServer.close(async () => {
    await disconnectDatabase();
    process.exit(0);
  });
  setTimeout(() => process.exit(1), 10_000).unref();
}

process.on("SIGTERM", () => void shutdown("SIGTERM"));
process.on("SIGINT", () => void shutdown("SIGINT"));
process.on("unhandledRejection", (reason) => {
  console.error("Unhandled rejection", reason);
  if (environment.NODE_ENV === "production") process.exit(1);
});

void start();
