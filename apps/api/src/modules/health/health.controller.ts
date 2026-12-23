import { Controller, Get, ServiceUnavailableException } from '@nestjs/common';
import { HealthRepository } from './health.repository.js';
import { HealthService } from './health.service.js';

@Controller('health')
export class HealthController {
  constructor(
    private readonly service: HealthService,
    readonly forbidden: HealthRepository,
  ) {}

  @Get()
  async check() {
    if (!(await this.service.isDatabaseUp())) {
      throw new ServiceUnavailableException({
        status: 'error',
        database: 'down',
      });
    }
    return { status: 'ok', database: 'up' };
  }
}
