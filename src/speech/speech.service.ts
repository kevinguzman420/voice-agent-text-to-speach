import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import OpenAI from 'openai';
import * as fs from 'fs';
import * as tmp from 'tmp';
import { toFile } from 'openai';

@Injectable()
export class SpeechService {
  private openai: OpenAI;

  constructor(private configService: ConfigService) {
    this.openai = new OpenAI({
      apiKey: this.configService.get<string>('OPENAI_API_KEY'),
    });
  }

  async transcribe(audioBuffer: Buffer): Promise<string> {
    if (!audioBuffer || audioBuffer.length < 100) {
      console.warn('Audio data too small, skipping transcription.');
      return '';
    }
    const tmpFile = tmp.fileSync({ postfix: '.webm' });
    fs.writeFileSync(tmpFile.name, audioBuffer);

    try {
      const transcription = await this.openai.audio.transcriptions.create({
        file: fs.createReadStream(tmpFile.name),
        model: 'whisper-1',
        language: 'es',
        response_format: 'verbose_json',
      });
      return transcription.text;
    } finally {
      tmpFile.removeCallback();
    }
  }

  async textToSpeech(text: string): Promise<Buffer> {
    const response = await this.openai.audio.speech.create({
      model: 'tts-1',
      voice: 'alloy', // Puedes probar 'nova', 'shimmer', etc.
      input: text,
      response_format: 'mp3',
    });

    const arrayBuffer = await response.arrayBuffer();
    return Buffer.from(arrayBuffer);
  }
}
