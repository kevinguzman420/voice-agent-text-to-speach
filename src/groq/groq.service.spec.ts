import { Test, TestingModule } from '@nestjs/testing';
import { GroqService } from './groq.service';
import { ConfigService } from '@nestjs/config';

describe('GroqService', () => {
  let service: GroqService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        GroqService,
        {
          provide: ConfigService,
          useValue: {
            get: jest.fn().mockReturnValue('fake-key'),
          },
        },
      ],
    }).compile();

    service = module.get<GroqService>(GroqService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
