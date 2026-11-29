import {
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  Min,
} from 'class-validator';
import { Trim } from '../../common/trim.transform.js';
import {
  MESSAGE_CONTENT_MAX_LENGTH,
  VOICE_LANGUAGE_MAX_LENGTH,
} from '../messages.constants.js';

export class CreateMessageDto {
  @Trim()
  @IsString()
  @IsNotEmpty()
  @MaxLength(MESSAGE_CONTENT_MAX_LENGTH)
  content: string;

  // Present only for voice messages: the original speech-to-text result.
  @IsOptional()
  @Trim()
  @IsString()
  @IsNotEmpty()
  @MaxLength(MESSAGE_CONTENT_MAX_LENGTH)
  voiceTranscript?: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  voiceDurationMs?: number;

  @IsOptional()
  @Trim()
  @IsString()
  @IsNotEmpty()
  @MaxLength(VOICE_LANGUAGE_MAX_LENGTH)
  voiceLanguage?: string;
}
