import { IsNotEmpty, IsString, MaxLength } from 'class-validator';
import { Trim } from '../../common/trim.transform.js';
import { CHAT_NAME_MAX_LENGTH } from '../chat-name.js';

export class UpdateChatDto {
  @Trim()
  @IsString()
  @IsNotEmpty()
  @MaxLength(CHAT_NAME_MAX_LENGTH)
  name: string;
}
