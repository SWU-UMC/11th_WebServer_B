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
const { RatingController } = require('../dist/controller/rating.controller');
const { Rating } = require('../dist/entity/rating.entity');
const { MemberService } = require('../dist/service/member.service');
const { RatingService } = require('../dist/service/rating.service');
const { Favorite } = require('../dist/entity/favorite.entity');
const { Member } = require('../dist/entity/member.entity');
const { FavoriteService } = require('../dist/service/favorite.service');

const movieId = 550;
let app;
let favorites;
let ratings;
let member;
let authorization;

before(async () => {
  const module = await Test.createTestingModule({
    imports: [
      JwtModule.register({ global: true, secret: 'week9-test-only-secret' }),
      TypeOrmModule.forRoot({
        type: 'sqljs',
        entities: [Member, Favorite, Rating],
        synchronize: true,
      }),
      TypeOrmModule.forFeature([Member, Favorite, Rating]),
    ],
    controllers: [FavoriteController, RatingController],
    providers: [FavoriteService, MemberService, RatingService],
  }).compile();

  app = module.createNestApplication();
  setupApp(app);
  await app.init();

  favorites = module.get(getRepositoryToken(Favorite));
  ratings = module.get(getRepositoryToken(Rating));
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
  await ratings.clear();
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

test('토큰 없이 평점을 등록하면 401 AUTH401_2를 반환하고 저장하지 않는다', async () => {
  const response = await request(app.getHttpServer())
    .post('/ratings')
    .send({ movieId, score: 4 })
    .expect(401);

  assert.equal(response.body.isSuccess, false);
  assert.equal(response.body.code, 'AUTH401_2');
  assert.equal(await ratings.count(), 0);
});

test('토큰으로 평점을 등록하면 201과 실제 저장된 평점을 반환한다', async () => {
  const response = await request(app.getHttpServer())
    .post('/ratings')
    .set('Authorization', authorization)
    .send({ movieId, score: 4 })
    .expect(201);

  assert.equal(response.body.isSuccess, true);
  assert.equal(response.body.code, 'COMMON201');
  const saved = await ratings.findOneByOrFail({
    member: { memberId: member.memberId },
    movieId,
  });
  assert.equal(saved.score, 4);
  assert.equal(response.body.result.ratingId, saved.ratingId);
  assert.equal(response.body.result.movieId, movieId);
  assert.equal(response.body.result.score, saved.score);
});
