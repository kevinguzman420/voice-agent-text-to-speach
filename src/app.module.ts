import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ServeStaticModule } from '@nestjs/serve-static';
import { join } from 'path';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { ContextService } from './context/context.service';
import { GroqService } from './groq/groq.service';
import { SpeechService } from './speech/speech.service';
import { AudioGateway } from './audio/audio.gateway';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    ServeStaticModule.forRoot({
      rootPath: join(__dirname, '..', 'public'),
    }),
  ],
  controllers: [AppController],
  providers: [
    AppService,
    ContextService,
    GroqService,
    SpeechService,
    AudioGateway,
  ],
})
export class AppModule {}
