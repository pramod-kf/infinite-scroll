import { Controller, DefaultValuePipe, Get, Query } from '@nestjs/common';
import { AppService } from './app.service';
import type { ItemsPage } from './app.service';

@Controller()
export class AppController {
  constructor(private readonly appService: AppService) {}

  @Get('items')
  getItems(
    @Query('cursor') cursor?: string,
    @Query('limit', new DefaultValuePipe(20)) limit?: string,
  ): ItemsPage {
    const parsedLimit = Number.parseInt(limit ?? '20', 10);
    return this.appService.getItems(
      cursor,
      Number.isNaN(parsedLimit) ? 20 : parsedLimit,
    );
  }
}
