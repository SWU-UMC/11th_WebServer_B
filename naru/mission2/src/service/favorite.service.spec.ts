import { jest } from '@jest/globals';
import { Repository } from 'typeorm';
import { Favorite } from '../entity/favorite.entity';
import { Member } from '../entity/member.entity';
import { FavoriteService } from './favorite.service';

describe('FavoriteService.create', () => {
  const member = Object.assign(new Member(), { memberId: 1 });
  const movieId = 550;
  const createdAt = new Date('2026-11-29T00:00:00Z');
  const favorite = Object.assign(new Favorite(), {
    favoriteId: 7,
    member,
    movieId,
    createdAt,
  });
  const favorites = {
    findOne: jest.fn<Repository<Favorite>['findOne']>(),
    create: jest.fn((data: Pick<Favorite, 'member' | 'movieId'>) =>
      Object.assign(new Favorite(), data),
    ),
    save: jest.fn<(entity: Favorite) => Promise<Favorite>>(),
  };
  const members = { findOneBy: jest.fn<Repository<Member>['findOneBy']>() };
  const service = new FavoriteService(
    favorites as unknown as Repository<Favorite>,
    members as unknown as Repository<Member>,
  );

  beforeEach(() => {
    jest.clearAllMocks();
    members.findOneBy.mockResolvedValue(member);
    favorites.save.mockResolvedValue(favorite);
  });

  it('즐겨찾기를 등록하고 저장된 ID와 영화 ID를 반환한다', async () => {
    favorites.findOne.mockResolvedValue(null);

    await expect(service.create(member.memberId, { movieId })).resolves.toEqual(
      {
        favoriteId: 7,
        movieId,
        createdAt,
      },
    );
    expect(favorites.save).toHaveBeenCalledWith(
      expect.objectContaining({ member, movieId }),
    );
  });

  it('이미 즐겨찾기한 영화는 FAVORITE409_1로 거절하고 저장하지 않는다', async () => {
    favorites.findOne.mockResolvedValue(favorite);

    await expect(
      service.create(member.memberId, { movieId }),
    ).rejects.toMatchObject({
      status: 409,
      code: 'FAVORITE409_1',
    });
    expect(favorites.findOne).toHaveBeenCalledWith({
      where: { member: { memberId: member.memberId }, movieId },
    });
    expect(favorites.save).not.toHaveBeenCalled();
  });
});
