import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource } from 'typeorm';
import { ChatRoom }    from './entities/chat-room.entity';
import { ChatMessage } from './entities/chat-message.entity';

export interface ChatMessageDto {
  id: number;
  uuid: string;
  senderId: number;
  senderName: string;
  senderLogin: string;
  content: string;
  readAt: Date | null;
  createdAt: Date;
}

@Injectable()
export class ChatService {
  constructor(
    @InjectRepository(ChatRoom)    private readonly roomRepo: Repository<ChatRoom>,
    @InjectRepository(ChatMessage) private readonly msgRepo:  Repository<ChatMessage>,
    private readonly dataSource: DataSource,
  ) {}

  async getOrCreateRoom(quotationId: number): Promise<ChatRoom> {
    let room = await this.roomRepo.findOne({ where: { quotationId } });
    if (!room) {
      room = this.roomRepo.create({ quotationId });
      room = await this.roomRepo.save(room);
    }
    return room;
  }

  async getRoomByUuid(uuid: string): Promise<ChatRoom> {
    const room = await this.roomRepo.findOne({ where: { uuid } });
    if (!room) throw new NotFoundException('Sala de chat no encontrada.');
    return room;
  }

  async getMessages(roomId: number, limit = 60, beforeId?: number): Promise<ChatMessageDto[]> {
    const params: unknown[] = [roomId, limit];
    let beforeClause = '';
    if (beforeId) {
      params.push(beforeId);
      beforeClause = `AND m.id < $${params.length}`;
    }

    const rows = await this.dataSource.query<ChatMessageDto[]>(`
      SELECT
        m.id                      AS id,
        m.uuid                    AS uuid,
        m.sender_id::int          AS "senderId",
        u.login                   AS "senderLogin",
        COALESCE(p.name, u.login) AS "senderName",
        m.content                 AS content,
        m.read_at                 AS "readAt",
        m.created_at              AS "createdAt"
      FROM marketplace.marketplace_chat_message m
      LEFT JOIN odoo_ref.res_users   u ON u.id = m.sender_id
      LEFT JOIN odoo_ref.res_partner p ON p.id = u.partner_id
      WHERE m.room_id = $1
        ${beforeClause}
      ORDER BY m.id DESC
      LIMIT $2
    `, params);

    return rows.reverse();
  }

  async getMessageById(messageId: number): Promise<ChatMessageDto | null> {
    const rows = await this.dataSource.query<ChatMessageDto[]>(`
      SELECT
        m.id                      AS id,
        m.uuid                    AS uuid,
        m.sender_id::int          AS "senderId",
        u.login                   AS "senderLogin",
        COALESCE(p.name, u.login) AS "senderName",
        m.content                 AS content,
        m.read_at                 AS "readAt",
        m.created_at              AS "createdAt"
      FROM marketplace.marketplace_chat_message m
      LEFT JOIN odoo_ref.res_users   u ON u.id = m.sender_id
      LEFT JOIN odoo_ref.res_partner p ON p.id = u.partner_id
      WHERE m.id = $1
      LIMIT 1
    `, [messageId]);
    return rows[0] ?? null;
  }

  async createMessage(roomId: number, senderId: number, content: string): Promise<ChatMessageDto> {
    const saved = await this.msgRepo.save(this.msgRepo.create({ roomId, senderId, content }));
    const msg   = await this.getMessageById(saved.id);
    if (msg) return msg;
    return { id: saved.id, uuid: saved.uuid, senderId, senderName: String(senderId), senderLogin: '', content, readAt: null, createdAt: saved.createdAt };
  }

  async markRead(roomId: number, readerUserId: number): Promise<number> {
    const result = await this.msgRepo
      .createQueryBuilder()
      .update()
      .set({ readAt: () => 'NOW()' })
      .where('room_id = :roomId AND sender_id != :readerUserId AND read_at IS NULL', { roomId, readerUserId })
      .execute();
    return result.affected ?? 0;
  }

  async countUnread(roomId: number, readerUserId: number): Promise<number> {
    const r = await this.dataSource.query<[{ cnt: string }]>(`
      SELECT COUNT(*) AS cnt
      FROM marketplace.marketplace_chat_message
      WHERE room_id = $1 AND sender_id != $2 AND read_at IS NULL
    `, [roomId, readerUserId]);
    return parseInt(r?.[0]?.cnt ?? '0', 10);
  }

  // Access control:
  // admin/superadmin → always
  // client → quotation.client_id === partnerId
  // provider/agent → quotation.provider_id is provider id or maps from partner_id
  async canAccess(room: ChatRoom, userId: number, partnerId: number, roles: string[]): Promise<boolean> {
    if (roles?.some((r) => /admin|superadmin/i.test(r))) return true;
    if (roles?.some((r) => /customs_agent|agente_aduanal|aduana|aduanal/i.test(r))) return true;

    // Is the client who created the quotation?
    const asClient = await this.dataSource.query(`
      SELECT id FROM marketplace.marketplace_quotation
      WHERE id = $1 AND client_id = $2
      LIMIT 1
    `, [room.quotationId, partnerId]);
    if (asClient?.length > 0) return true;

    // Is the provider on this quotation?
    const asProvider = await this.dataSource.query(`
      SELECT q.id
      FROM marketplace.marketplace_quotation q
      LEFT JOIN marketplace.marketplace_provider p ON p.id = q.provider_id
      WHERE q.id = $1
        AND (
          q.provider_id = $2
          OR p.partner_id = $2
          OR EXISTS (
            SELECT 1 FROM odoo_ref.res_users u
            WHERE u.id = $3 AND u.partner_id = p.partner_id
          )
        )
      LIMIT 1
    `, [room.quotationId, partnerId, userId]);
    if (asProvider?.length > 0) return true;

    return false;
  }
}
