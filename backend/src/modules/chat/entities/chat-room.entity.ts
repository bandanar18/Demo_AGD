import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, OneToMany } from 'typeorm';
import { ChatMessage } from './chat-message.entity';

@Entity({ schema: 'marketplace', name: 'marketplace_chat_room' })
export class ChatRoom {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'uuid', default: () => 'gen_random_uuid()', unique: true })
  uuid: string;

  @Column({ name: 'quotation_id' })
  quotationId: number;

  @OneToMany(() => ChatMessage, (m) => m.room, { cascade: true })
  messages: ChatMessage[];

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}
