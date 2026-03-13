import { Injectable, OnModuleInit } from '@nestjs/common';
import * as fs from 'fs';
import * as path from 'path';

@Injectable()
export class ContextService implements OnModuleInit {
  private contextText: string = '';

  onModuleInit() {
    this.loadContext();
  }

  private loadContext() {
    const filePath = path.join(process.cwd(), 'data', 'context.txt');
    if (fs.existsSync(filePath)) {
      this.contextText = fs.readFileSync(filePath, 'utf-8');
    } else {
      this.contextText =
        'Bienvenido a nuestro negocio. No tenemos contexto disponible.';
    }
  }

  getContext(): string {
    return this.contextText;
  }
}
