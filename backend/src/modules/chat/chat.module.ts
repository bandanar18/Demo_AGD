import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { JwtModule } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { ChatRoom }     from './entities/chat-room.entity';
import { ChatMessage }  from './entities/chat-message.entity';
import { ChatService }   from './chat.service';
import { ChatGateway }   from './chat.gateway';
import { ChatController } from './chat.controller';

@Module({
  imports: [
    TypeOrmModule.forFeature([ChatRoom, ChatMessage]),
    JwtModule.registerAsync({
      inject: [ConfigService],
      useFactory: (cfg: ConfigService) => ({
        secret: cfg.get<string>('jwt.accessSecret'),
      }),
    }),
  ],
  providers:   [ChatService, ChatGateway],
  controllers: [ChatController],
})
export class ChatModule {}
