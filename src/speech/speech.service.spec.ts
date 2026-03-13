import { Test, TestingModule } from '@nestjs/testing';
import { SpeechService } from './speech.service';
import { ConfigService } from '@nestjs/config';

describe('SpeechService', () => {
  let service: SpeechService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        SpeechService,
        {
          provide: ConfigService,
          useValue: {
            get: jest.fn().mockReturnValue('fake-key'),
          },
        },
      ],
    }).compile();

    service = module.get<SpeechService>(SpeechService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
