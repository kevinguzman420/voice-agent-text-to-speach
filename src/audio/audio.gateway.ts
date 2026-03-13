import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  MessageBody,
} from '@nestjs/websockets';
import { Server } from 'socket.io';
import { GroqService } from '../groq/groq.service';
import { SpeechService } from '../speech/speech.service';
import { ContextService } from '../context/context.service';

@WebSocketGateway({
  cors: {
    origin: '*',
  },
})
export class AudioGateway {
  @WebSocketServer()
  server: Server;

  constructor(
    private groqService: GroqService,
    private speechService: SpeechService,
    private contextService: ContextService,
  ) {}

  @SubscribeMessage('audio-message')
  async handleAudioMessage(@MessageBody() audioData: Buffer) {
    try {
      console.log('Recibiendo audio del usuario...');

      // 1. STT: Audio -> Texto (OpenAI Whisper)
      let transcription = await this.speechService.transcribe(audioData);
      console.log('Transcripción:', transcription);

      // Limpiar alucinaciones comunes de Whisper en silencios
      if (transcription.toLowerCase().includes('amara.org')) {
        transcription = '';
      }

      if (!transcription || transcription.trim().length === 0) {
        console.warn('Transcripción vacía, no se procesará nada.');
        return;
      }

      // 2. LLM: Texto + Contexto -> Respuesta (Groq Llama 3)
      const context = this.contextService.getContext();
      const { text, role } = await this.groqService.generateResponse(
        transcription,
        context,
      );
      console.log(`Rol: [${role}], Respuesta: ${text}`);

      // 3. TTS: Respuesta -> Audio (OpenAI TTS)
      const speechBuffer = await this.speechService.textToSpeech(text);

      // 4. Emitir de vuelta al frontend
      this.server.emit('audio-response', {
        audio: speechBuffer,
        role: role,
        text: text, // Por si quieres mostrarlo
      });
    } catch (error) {
      console.error('Error en el proceso de audio:', error);
      this.server.emit('error', 'Algo salió mal al procesar tu voz.');
    }
  }
}
