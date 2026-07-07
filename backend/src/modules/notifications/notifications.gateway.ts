import {
  WebSocketGateway,
  WebSocketServer,
  OnGatewayConnection,
  OnGatewayDisconnect,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { Injectable, Logger } from '@nestjs/common';

@Injectable()
@WebSocketGateway({
  cors: {
    origin: '*', // For development. In prod, configure specific origins
  },
})
export class NotificationsGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server;

  private readonly logger = new Logger(NotificationsGateway.name);

  // In-memory mapping from userId to their connected socket IDs
  private connectedUsers = new Map<string, string[]>();

  handleConnection(client: Socket) {
    // In a real scenario, you extract the user ID from the JWT via client.handshake.auth.token
    // Here we'll simulate it by checking a 'userId' query param
    const userId = client.handshake.query.userId as string;
    if (userId) {
      const userSockets = this.connectedUsers.get(userId) || [];
      userSockets.push(client.id);
      this.connectedUsers.set(userId, userSockets);
      this.logger.log(`Client connected: ${client.id} for user ${userId}`);
    } else {
      this.logger.log(`Client connected: ${client.id} (anonymous)`);
    }
  }

  handleDisconnect(client: Socket) {
    const userId = client.handshake.query.userId as string;
    if (userId) {
      const userSockets = this.connectedUsers.get(userId) || [];
      const index = userSockets.indexOf(client.id);
      if (index !== -1) {
        userSockets.splice(index, 1);
      }
      if (userSockets.length === 0) {
        this.connectedUsers.delete(userId);
      } else {
        this.connectedUsers.set(userId, userSockets);
      }
    }
    this.logger.log(`Client disconnected: ${client.id}`);
  }

  /**
   * Broadcasts a message to a specific user.
   */
  sendToUser(userId: string, event: string, payload: any) {
    const socketIds = this.connectedUsers.get(userId);
    if (socketIds && socketIds.length > 0) {
      socketIds.forEach(id => {
        this.server.to(id).emit(event, payload);
      });
      this.logger.debug(`Event ${event} sent to user ${userId}`);
    }
  }

  /**
   * Broadcasts a message to all connected clients.
   */
  broadcast(event: string, payload: any) {
    this.server.emit(event, payload);
    this.logger.debug(`Event ${event} broadcasted to all users`);
  }
}
