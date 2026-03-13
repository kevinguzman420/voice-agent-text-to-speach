import { Test, TestingModule } from '@nestjs/testing';
import { AudioGateway } from './audio.gateway';
import { GroqService } from '../groq/groq.service';
import { SpeechService } from '../speech/speech.service';
import { ContextService } from '../context/context.service';

describe('AudioGateway', () => {
  let gateway: AudioGateway;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AudioGateway,
        {
          provide: GroqService,
          useValue: {},
        },
        {
          provide: SpeechService,
          useValue: {},
        },
        {
          provide: ContextService,
          useValue: {},
        },
      ],
    }).compile();

    gateway = module.get<AudioGateway>(AudioGateway);
  });

  it('should be defined', () => {
    expect(gateway).toBeDefined();
  });
});
