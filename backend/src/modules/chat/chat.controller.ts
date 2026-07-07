import { Controller, Get, Param, ParseIntPipe, UseGuards, Logger } from '@nestjs/common';
import { JwtAuthGuard } from '../../common/auth/jwt-auth.guard';
import { CurrentUser, ICurrentUser } from '../../common/auth/current-user.decorator';
import { ChatService } from './chat.service';

@Controller('chat')
@UseGuards(JwtAuthGuard)
export class ChatController {
  private readonly logger = new Logger(ChatController.name);

  constructor(private readonly chatService: ChatService) {}

  @Get('quotations/:quotationId/room')
  async getRoom(
    @Param('quotationId', ParseIntPipe) quotationId: number,
    @CurrentUser() user: ICurrentUser,
  ) {
    try {
      const room = await this.chatService.getOrCreateRoom(quotationId);
      const userId = parseInt(user.sub, 10);
      const partnerId = parseInt(user.partner_id, 10);
      const ok   = await this.chatService.canAccess(room, userId, partnerId, user.roles ?? []);
      if (!ok) return { room: null, messages: [], unread: 0 };

      const messages = await this.chatService.getMessages(room.id, 60);
      const unread   = await this.chatService.countUnread(room.id, userId);
      return { room: { id: room.id, uuid: room.uuid, quotationId }, messages, unread };
    } catch (e: any) {
      this.logger.error(`getRoom(quotation=${quotationId}) failed: ${e?.message}`, e?.stack);
      // Degradación elegante: el panel de chat sigue usable vía WebSocket.
      return { room: null, messages: [], unread: 0 };
    }
  }
}
