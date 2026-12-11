import type { Server as HttpServer } from "http";
import { Server } from "socket.io";
import { environment } from "../config/environment";

export function createSocketServer(httpServer: HttpServer): Server {
  const io = new Server(httpServer, {
    cors: { origin: environment.CLIENT_ORIGIN, credentials: true },
  });

  io.on("connection", (socket) => {
    socket.on("join-workspace", (workspaceId: unknown) => {
      if (typeof workspaceId === "string" && /^[a-f\d]{24}$/i.test(workspaceId)) {
        socket.join(`workspace:${workspaceId}`);
      } else {
        socket.emit("socket:error", { code: "INVALID_WORKSPACE" });
      }
    });

    socket.on("leave-workspace", (workspaceId: unknown) => {
      if (typeof workspaceId === "string") socket.leave(`workspace:${workspaceId}`);
    });
  });

  return io;
}
