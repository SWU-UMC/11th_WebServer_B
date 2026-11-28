require('reflect-metadata');
const assert = require('node:assert/strict');
const { after, before, beforeEach, test } = require('node:test');
const { JwtModule, JwtService } = require('@nestjs/jwt');
const { Test } = require('@nestjs/testing');
const { getRepositoryToken, TypeOrmModule } = require('@nestjs/typeorm');
const request = require('supertest');
const { setupApp } = require('../dist/app.setup');
const {
  FavoriteController,
} = require('../dist/controller/favorite.controller');
const { Favorite } = require('../dist/entity/favorite.entity');
const { Member } = require('../dist/entity/member.entity');
const { FavoriteService } = require('../dist/service/favorite.service');

const movieId = 550;
let app;
let favorites;
let member;
let authorization;

before(async () => {
  const module = await Test.createTestingModule({
    imports: [
      JwtModule.register({ global: true, secret: 'week9-test-only-secret' }),
      TypeOrmModule.forRoot({
        type: 'sqljs',
        entities: [Member, Favorite],
        synchronize: true,
      }),
      TypeOrmModule.forFeature([Member, Favorite]),
    ],
    controllers: [FavoriteController],
    providers: [FavoriteService],
  }).compile();

  app = module.createNestApplication();
  setupApp(app);
  await app.init();

  favorites = module.get(getRepositoryToken(Favorite));
  const members = module.get(getRepositoryToken(Member));
  member = await members.save({
    email: 'challenger@example.com',
    password: 'unused-test-password',
    nickname: '영화조아',
  });
  const jwt = module.get(JwtService);
  authorization = `Bearer ${jwt.sign({ sub: String(member.memberId) })}`;
});

beforeEach(async () => {
  await favorites.clear();
});

after(async () => {
  await app?.close();
});

test('토큰 없이 즐겨찾기를 등록하면 401 AUTH401_2를 반환하고 저장하지 않는다', async () => {
  const response = await request(app.getHttpServer())
    .post('/favorites')
    .send({ movieId })
    .expect(401);

  assert.equal(response.body.isSuccess, false);
  assert.equal(response.body.code, 'AUTH401_2');
  assert.equal(await favorites.count(), 0);
});

test('토큰으로 즐겨찾기를 등록하면 201과 실제 저장된 영화 ID를 반환한다', async () => {
  const response = await request(app.getHttpServer())
    .post('/favorites')
    .set('Authorization', authorization)
    .send({ movieId })
    .expect(201);

  assert.equal(response.body.code, 'COMMON201');
  assert.equal(response.body.result.movieId, movieId);
  const saved = await favorites.findOneByOrFail({
    member: { memberId: member.memberId },
    movieId,
  });
  assert.equal(response.body.result.favoriteId, saved.favoriteId);
});

test('이미 즐겨찾기한 영화를 등록하면 409 FAVORITE409_1을 반환한다', async () => {
  await favorites.save({ member, movieId });

  const response = await request(app.getHttpServer())
    .post('/favorites')
    .set('Authorization', authorization)
    .send({ movieId })
    .expect(409);

  assert.equal(response.body.code, 'FAVORITE409_1');
  assert.equal(await favorites.count(), 1);
});

test('즐겨찾기하지 않은 영화의 여부를 조회하면 200과 false를 반환한다', async () => {
  const response = await request(app.getHttpServer())
    .get(`/favorites/${movieId}`)
    .set('Authorization', authorization)
    .expect(200);

  assert.equal(response.body.result.isFavorite, false);
});
