import { IsNotEmpty, IsString, MaxLength } from 'class-validator';
import { Trim } from '../../common/trim.transform.js';
import { MESSAGE_CONTENT_MAX_LENGTH } from '../messages.constants.js';

// Only the content can be edited. voiceTranscript keeps the original.
export class UpdateMessageDto {
  @Trim()
  @IsString()
  @IsNotEmpty()
  @MaxLength(MESSAGE_CONTENT_MAX_LENGTH)
  content: string;
}
