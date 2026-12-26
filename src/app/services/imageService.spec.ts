import { IdChassesEnum } from '../models/enum/idChassesEnum';
import { ImageService } from './imageService';

describe('ImageService', () => {
  const service = new ImageService();

  it('selects empty and filled shard images by colour', () => {
    const colours = [
      [IdChassesEnum.ROUGE, 'Red'],
      [IdChassesEnum.VERT, 'Green'],
      [IdChassesEnum.BLEU, 'Blue']
    ] as const;
    for (const [color, name] of colours) {
      expect(service.getChasseColorUrlById(color)).toBe(`chasses/shard${name}Empty.png`);
      expect(service.getChasseColorUrl({ color, lvl: 0 })).toBe(`chasses/shard${name}Empty.png`);
      expect(service.getChasseColorUrl({ color, lvl: 1 })).toBe(`chasses/shard${name}Full.png`);
    }
    expect(service.getChasseColorUrl({ color: IdChassesEnum.ROUGE, lvl: 0, joker: true }))
      .toBe('chasses/shardWhiteEmpty.png');
    expect(service.getChasseColorUrl({ color: IdChassesEnum.ROUGE, lvl: 1, joker: true }))
      .toBe('chasses/shardWhiteFull.png');
  });

  it('chooses a sublimation image according to its level', () => {
    expect(service.getSublimationImageUrl({ id: 1, level: 1 })).toBe(service.getItemUrl(81228822));
    expect(service.getSublimationImageUrl({ id: 1, level: 2 })).toBe(service.getItemUrl(81228823));
    expect(service.getSublimationImageUrl({ id: 1, level: 3 })).toBe(service.getItemUrl(81227111));
  });

  it('uses local images for common spells and CDN images for regular spells', () => {
    expect(service.getSortUrl(-1)).toBe('sorts/carnage.png');
    expect(service.getSortUrl(-11)).toBe('sorts/rock.png');
    expect(service.getSortUrl(123)).toBe(`${ImageService.BASE_URL_SORTS}123.png`);
  });
});
