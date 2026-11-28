require('reflect-metadata');
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { Test } = require('@nestjs/testing');
const { JwtModule } = require('@nestjs/jwt');
const request = require('supertest');
const {
  FavoriteController,
} = require('../dist/controller/favorite.controller');
const {
  MovieRecordController,
} = require('../dist/controller/movie-record.controller');
const { AuthController } = require('../dist/controller/auth.controller');
const { FavoriteService } = require('../dist/service/favorite.service');
const { MovieRecordService } = require('../dist/service/movie-record.service');
const { AuthService } = require('../dist/service/auth.service');
const { MemberController } = require('../dist/controller/member.controller');
const { RatingController } = require('../dist/controller/rating.controller');
const { MemberService } = require('../dist/service/member.service');
const { RatingService } = require('../dist/service/rating.service');
const { setupSwagger } = require('../dist/swagger/swagger.setup');

test('Swagger UI, 요청·응답 스키마 및 공개/보호 API 구분', async () => {
  const module = await Test.createTestingModule({
    imports: [
      JwtModule.register({ global: true, secret: 'swagger-test-only-secret' }),
    ],
    controllers: [
      FavoriteController,
      MovieRecordController,
      AuthController,
      MemberController,
      RatingController,
    ],
    providers: [
      { provide: FavoriteService, useValue: {} },
      { provide: MovieRecordService, useValue: {} },
      { provide: AuthService, useValue: {} },
      { provide: MemberService, useValue: {} },
      { provide: RatingService, useValue: {} },
    ],
  }).compile();
  const app = module.createNestApplication();
  setupSwagger(app);
  await app.init();
  try {
    const ui = await request(app.getHttpServer()).get('/api-docs/').expect(200);
    assert.match(ui.text, /Swagger UI/);
    await request(app.getHttpServer())
      .get('/api-docs/swagger-ui-bundle.js')
      .expect(200);
    const spec = (
      await request(app.getHttpServer()).get('/api-docs-json').expect(200)
    ).body;
    assert.equal(spec.components.securitySchemes.bearer.scheme, 'bearer');
    const operations = [
      spec.paths['/favorites'].post,
      spec.paths['/favorites'].get,
      spec.paths['/favorites/{movieId}'].get,
      spec.paths['/favorites/{movieId}'].delete,
      spec.paths['/movie-records'].post,
    ];
    for (const operation of operations) {
      assert.deepEqual(operation.security, [{ bearer: [] }]);
      assert.ok(operation.responses['401']);
      assert.ok(operation.responses['500']);
      assert.ok(
        !operation.parameters.some(
          (parameter) => parameter.name === 'memberId',
        ),
      );
      const unauthorized =
        operation.responses['401'].content['application/json'].examples;
      assert.deepEqual(Object.keys(unauthorized).sort(), [
        'AUTH401_2',
        'AUTH401_3',
        'AUTH401_4',
      ]);
    }
    assert.equal(spec.paths['/auth/login'].post.security, undefined);
    const signUp = spec.paths['/members'].post;
    const publicRatings = spec.paths['/members/{memberId}/ratings'].get;
    for (const operation of [signUp, publicRatings]) {
      assert.ok(operation.summary);
      assert.equal(operation.security, undefined);
    }
    for (const operation of [
      spec.paths['/members/me'].get,
      spec.paths['/members/me'].patch,
      spec.paths['/ratings'].post,
      spec.paths['/ratings/{ratingId}'].patch,
      spec.paths['/ratings/{ratingId}'].delete,
    ]) {
      assert.ok(operation.summary);
      assert.deepEqual(operation.security, [{ bearer: [] }]);
      assert.ok(
        operation.responses['401'].content['application/json'].examples
          .AUTH401_2,
      );
    }
    assert.ok(signUp.responses['201']);
    assert.equal(
      publicRatings.responses['200'].content['application/json'].schema.type,
      'array',
    );
    assert.ok(
      spec.paths['/ratings'].post.responses['409'].content['application/json']
        .examples.RATING409_1,
    );
    assert.ok(
      spec.paths['/ratings/{ratingId}'].patch.responses['403'].content[
        'application/json'
      ].examples.RATING403_1,
    );
    assert.ok(spec.paths['/ratings/{ratingId}'].delete.responses['200']);
    const schemas = spec.components.schemas;
    assert.equal(schemas.CreateMemberDto.properties.password.writeOnly, true);
    assert.equal(schemas.CreateRatingDto.properties.score.maximum, 5);
    assert.deepEqual(schemas.CreateFavoriteDto.required, ['movieId']);
    assert.deepEqual(schemas.CreateMovieRecordDto.required, [
      'movieId',
      'score',
      'addToFavorites',
    ]);
    assert.equal(schemas.CreateMovieRecordDto.properties.score.maximum, 5);
    assert.equal(
      schemas.MovieRecordResponseDto.properties.favorite.nullable,
      true,
    );
    assert.equal(
      schemas.FavoriteResponseDto.properties.createdAt.format,
      'date-time',
    );
    const favorite = spec.paths['/favorites'].post;
    assert.equal(
      favorite.requestBody.content['application/json'].examples.favorite.value
        .movieId,
      550,
    );
    assert.ok(
      favorite.responses['409'].content['application/json'].examples
        .FAVORITE409_1,
    );
    const records = spec.paths['/movie-records'].post;
    assert.equal(
      records.requestBody.content['application/json'].examples.ratingOnly.value
        .addToFavorites,
      false,
    );
    assert.ok(
      records.responses['409'].content['application/json'].examples.RATING409_1,
    );
    assert.ok(
      records.responses['409'].content['application/json'].examples
        .FAVORITE409_1,
    );
    assert.equal(
      spec.paths['/favorites'].get.responses['200'].content['application/json']
        .schema.properties.result.type,
      'array',
    );
    assert.equal(
      spec.paths['/favorites/{movieId}'].delete.responses['200'].content[
        'application/json'
      ].schema.properties.result.nullable,
      true,
    );
    for (const [name, schema] of Object.entries(schemas)) {
      if (name === 'CreateFavoriteDto' || name === 'CreateMovieRecordDto')
        assert.ok(!schema.properties.memberId);
    }
  } finally {
    await app.close();
  }
});
