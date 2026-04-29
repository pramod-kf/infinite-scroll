import { Test, TestingModule } from '@nestjs/testing';
import { AppController } from './app.controller';
import { AppService } from './app.service';

describe('AppController', () => {
  let appController: AppController;

  beforeEach(async () => {
    const app: TestingModule = await Test.createTestingModule({
      controllers: [AppController],
      providers: [AppService],
    }).compile();

    appController = app.get<AppController>(AppController);
  });

  describe('items', () => {
    it('should return the first page', () => {
      const page = appController.getItems(undefined, '20');

      expect(page.data.length).toBe(20);
      expect(page.hasMore).toBe(true);
      expect(page.nextCursor).toBe('21');
    });
  });
});
