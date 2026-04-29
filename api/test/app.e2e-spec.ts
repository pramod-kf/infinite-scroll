import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from './../src/app.module';

describe('AppController (e2e)', () => {
  let app: INestApplication<App>;

  beforeEach(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();
  });

  it('/items (GET)', () => {
    return request(app.getHttpServer())
      .get('/items?limit=5')
      .expect(200)
      .expect((res) => {
        expect(res.body).toMatchObject({
          hasMore: true,
          nextCursor: '6',
        });
        expect(Array.isArray(res.body.data)).toBe(true);
        expect(res.body.data).toHaveLength(5);
      });
  });

  afterEach(async () => {
    await app.close();
  });
});
