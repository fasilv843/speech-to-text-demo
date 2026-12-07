import {
  ArrayMaxSize,
  ArrayUnique,
  IsArray,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  Min,
} from 'class-validator';
import { Trim } from '../../common/trim.transform.js';
import {
  MESSAGE_CONTENT_MAX_LENGTH,
  VOICE_LANGUAGE_MAX_LENGTH,
  VOICE_RECORDINGS_MAX_PER_MESSAGE,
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

  // Recordings ("done" on /ws/transcribe) the transcript came from, in recording order.
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(VOICE_RECORDINGS_MAX_PER_MESSAGE)
  @ArrayUnique()
  @IsUUID('all', { each: true })
  voiceRecordingIds?: string[];
}
