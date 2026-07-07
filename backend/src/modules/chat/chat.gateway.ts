import {
  WebSocketGateway, WebSocketServer, SubscribeMessage,
  OnGatewayConnection, OnGatewayDisconnect, MessageBody, ConnectedSocket,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { JwtService } from '@nestjs/jwt';
import { ChatService } from './chat.service';
import { Public } from '../../common/auth/public.decorator';

interface AuthSocket extends Socket {
  data: { userId: number; partnerId: number; login: string; roles: string[] };
}

@Public()
@WebSocketGateway({
  namespace: '/chat',
  cors: { origin: '*', credentials: false },
})
export class ChatGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server;

  constructor(
    private readonly chatService: ChatService,
    private readonly jwtService:  JwtService,
  ) {}

  async handleConnection(client: AuthSocket) {
    const token = (client.handshake.auth as any)?.token ?? (client.handshake.query?.token as string);
    if (!token) { client.disconnect(); return; }
    try {
      const payload       = this.jwtService.verify(token) as any;
      client.data.userId  = parseInt(payload.sub, 10);
      client.data.partnerId = parseInt(payload.partner_id, 10);
      client.data.login   = payload.login;
      client.data.roles   = payload.roles ?? [];
    } catch {
      client.disconnect();
    }
  }

  handleDisconnect(_client: AuthSocket) { /* no-op */ }

  @SubscribeMessage('join_room')
  async handleJoinRoom(
    @MessageBody() payload: { quotationId: number },
    @ConnectedSocket() client: AuthSocket,
  ) {
    const room = await this.chatService.getOrCreateRoom(payload.quotationId);
    const ok   = await this.chatService.canAccess(room, client.data.userId, client.data.partnerId, client.data.roles);
    if (!ok) { client.emit('chat_error', { message: 'Acceso denegado a esta conversación.' }); return; }

    await client.join(`room:${room.uuid}`);
    await this.chatService.markRead(room.id, client.data.userId);

    const messages = await this.chatService.getMessages(room.id, 60);
    client.emit('room_history', { roomId: room.uuid, quotationId: payload.quotationId, messages });
  }

  @SubscribeMessage('send_message')
  async handleSendMessage(
    @MessageBody() payload: { quotationId: number; content: string },
    @ConnectedSocket() client: AuthSocket,
  ) {
    const content = (payload.content ?? '').trim();
    if (!content) return;

    const room = await this.chatService.getOrCreateRoom(payload.quotationId);
    const ok   = await this.chatService.canAccess(room, client.data.userId, client.data.partnerId, client.data.roles);
    if (!ok) { client.emit('chat_error', { message: 'Acceso denegado a esta conversación.' }); return; }

    try {
      const message = await this.chatService.createMessage(room.id, client.data.userId, content);
      this.server.to(`room:${room.uuid}`).emit('new_message', {
        roomId: room.uuid,
        quotationId: payload.quotationId,
        message,
      });
      client.emit('message_sent', {
        roomId: room.uuid,
        quotationId: payload.quotationId,
        message,
      });
    } catch (err) {
      client.emit('chat_error', { message: (err as Error).message || 'No se pudo enviar el mensaje.' });
    }
  }

  @SubscribeMessage('mark_read')
  async handleMarkRead(
    @MessageBody() payload: { quotationId: number },
    @ConnectedSocket() client: AuthSocket,
  ) {
    const room     = await this.chatService.getOrCreateRoom(payload.quotationId);
    const affected = await this.chatService.markRead(room.id, client.data.userId);
    if (affected > 0) {
      this.server.to(`room:${room.uuid}`).emit('messages_read', {
        roomId: room.uuid,
        byUserId: client.data.userId,
      });
    }
  }

  @SubscribeMessage('load_more')
  async handleLoadMore(
    @MessageBody() payload: { quotationId: number; beforeId: number },
    @ConnectedSocket() client: AuthSocket,
  ) {
    const room = await this.chatService.getOrCreateRoom(payload.quotationId);
    const ok   = await this.chatService.canAccess(room, client.data.userId, client.data.partnerId, client.data.roles);
    if (!ok) return;
    const messages = await this.chatService.getMessages(room.id, 40, payload.beforeId);
    client.emit('older_messages', { roomId: room.uuid, messages });
  }
}
