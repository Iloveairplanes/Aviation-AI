
export enum AppMode {
  Chat = 'Chat',
  Image = 'Image',
  Video = 'Video',
}

export interface ChatMessage {
  sender: 'user' | 'bot';
  text: string;
}

export type AspectRatio = '16:9' | '9:16';
