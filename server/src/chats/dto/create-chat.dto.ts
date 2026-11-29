import { IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';
import { Trim } from '../../common/trim.transform.js';
import { CHAT_NAME_MAX_LENGTH } from '../chat-name.js';

export class CreateChatDto {
  // Optional: without a name the chat is auto-named from its first message.
  @IsOptional()
  @Trim()
  @IsString()
  @IsNotEmpty()
  @MaxLength(CHAT_NAME_MAX_LENGTH)
  name?: string;
}
