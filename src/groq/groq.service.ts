import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Groq from 'groq-sdk';
import * as fs from 'fs';
import * as tmp from 'tmp';

@Injectable()
export class GroqService {
  private groq: Groq;

  constructor(private configService: ConfigService) {
    this.groq = new Groq({
      apiKey: this.configService.get<string>('GROQ_API_KEY'),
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
      const transcription = await this.groq.audio.transcriptions.create({
        file: fs.createReadStream(tmpFile.name),
        model: 'whisper-large-v3',
        language: 'es',
        response_format: 'verbose_json',
      });
      return transcription.text;
    } finally {
      tmpFile.removeCallback();
    }
  }

  async generateResponse(
    userText: string,
    context: string,
  ): Promise<{ text: string; role: string }> {
    const systemPrompt = `
      Eres un asistente inteligente para un negocio. 
      CONTEXTO DEL NEGOCIO:
      ${context}

      INSTRUCCIONES:
      1. Identifica el rol adecuado basado en la pregunta:
         - 'Ventas': si pregunta por precios, productos o quiere comprar.
         - 'Soporte': si tiene un problema o duda técnica.
         - 'Información': si es una duda general.
      2. Responde de forma breve y conversacional (máximo 2 oraciones).
      3. Tu respuesta debe ser natural para ser leída por un sistema de voz.
      
      IMPORTANTE: Devuelve tu respuesta en formato JSON:
      { "role": "Ventas|Soporte|Información", "text": "tu respuesta aquí" }
    `;

    const completion = await this.groq.chat.completions.create({
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userText },
      ],
      model: 'llama-3.3-70b-versatile',
      response_format: { type: 'json_object' },
    });

    const content = completion.choices[0].message.content;
    if (!content) {
      throw new Error('No content in completion');
    }
    return JSON.parse(content) as { text: string; role: string };
  }
}
