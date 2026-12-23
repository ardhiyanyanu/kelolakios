import { setTimeout } from 'node:timers/promises';
import { Injectable, Logger } from '@nestjs/common';
import { HealthRepository } from './health.repository.js';

const TIME_LIMIT_MS = 3000;

@Injectable()
export class HealthService {
  private readonly logger = new Logger(HealthService.name);

  constructor(private readonly repository: HealthRepository) {}

  async isDatabaseUp(): Promise<boolean> {
    try {
      // A stalled connection never fails by itself, so stop waiting for it.
      await Promise.race([this.repository.ping(), this.timeLimit()]);
      return true;
    } catch (error) {
      this.logger.error('The database does not answer', error);
      return false;
    }
  }

  private async timeLimit(): Promise<never> {
    await setTimeout(TIME_LIMIT_MS, undefined, { ref: false });
    throw new Error(`No answer within ${TIME_LIMIT_MS} ms`);
  }
}
