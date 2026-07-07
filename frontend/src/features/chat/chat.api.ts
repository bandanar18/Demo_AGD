import { api } from '@/lib/api/client';

export interface ChatMessageData {
  id: number;
  uuid: string;
  senderId: number;
  senderName: string;
  senderLogin: string;
  content: string;
  readAt: string | null;
  createdAt: string;
}

export interface ChatRoomData {
  id: number;
  uuid: string;
  quotationId: number;
}

export interface ChatRoomResponse {
  room: ChatRoomData | null;
  messages: ChatMessageData[];
  unread: number;
}

export const chatApi = {
  async getQuotationRoom(quotationId: number): Promise<ChatRoomResponse> {
    const { data } = await api.get<ChatRoomResponse>(`/chat/quotations/${quotationId}/room`);
    return data;
  },
};
