import { TestBed } from '@angular/core/testing';
import { TranslateService } from '@ngx-translate/core';
import { firstValueFrom } from 'rxjs';
import { ChasseCombinaison } from '../../models/data/chasseCombinaison';
import { Sublimation } from '../../models/data/sublimation';
import { IdActionsEnum } from '../../models/enum/idActionsEnum';
import { IdChassesEnum } from '../../models/enum/idChassesEnum';
import { ItemTypeEnum } from '../../models/enum/itemTypeEnum';
import { coutEclat } from '../../models/utils/utils';
import { LocalStorageService } from '../data/localStorageService';
import { SublimationService } from '../data/sublimationService';
import { ChasseFormService } from './chasseFormService';

describe('ChasseFormService', () => {
  const title = { fr: 'Test', en: 'Test', es: 'Test', pt: 'Test' };
  const description = { id: 12, gfxId: 99, title, slotColorPattern: [IdChassesEnum.ROUGE, IdChassesEnum.BLEU], levelMax: 3 };
  let service: ChasseFormService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        { provide: LocalStorageService, useValue: { getItem: () => null, setItem: vi.fn() } },
        { provide: SublimationService, useValue: { getSublimationById: (id: number) => id === 12 ? description : undefined } },
        { provide: TranslateService, useValue: { currentLang: 'fr' } }
      ]
    });
    service = TestBed.inject(ChasseFormService);
    TestBed.tick();
  });

  it('round-trips chasses, sublimation levels and special sublimations', () => {
    const code = `1.2.${IdActionsEnum.TACLE}.1-3.1.${IdActionsEnum.ESQUIVE}.0-0-0_12.2|E12|R12`;
    service.decodeAndSaveCodeBuild(code);
    TestBed.tick();
    const encoded = service.getCodeBuild();
    expect(encoded.startsWith(code.split('|')[0])).toBe(true);
    expect(encoded.endsWith('|E12|R12')).toBe(true);
    expect(service.getSublimations(encoded)).toBe('Test II');
    expect(service.getSublimationIdsByCode(encoded)).toEqual(['12']);
    expect(service.getSublimationIdEpiqueByCode(encoded)).toBe('12');
    expect(service.getSublimationIdReliqueByCode(encoded)).toBe('12');
    expect(service.getSublimationEpiqueByCode(encoded)?.epique).toBe(true);
    expect(service.getSublimationReliqueByCode(encoded)?.relique).toBe(true);
    service.removeEpic();
    service.removeRelic();
    expect(service.getValue().epique).toBeUndefined();
    expect(service.getValue().relique).toBeUndefined();
  });

  it('checks consecutive color patterns and joker restrictions', () => {
    const combo: ChasseCombinaison = {
      chasses: [
        { color: IdChassesEnum.VERT, lvl: 1 },
        { color: IdChassesEnum.ROUGE, lvl: 1 },
        { color: IdChassesEnum.BLEU, lvl: 1 },
        { color: IdChassesEnum.JAUNE, lvl: 1 }
      ]
    };
    const sub: Sublimation = { id: 12, title, level: 1, isValid: false, slotColorPattern: [IdChassesEnum.ROUGE, IdChassesEnum.BLEU] };
    expect(service.canApplySublimation(combo, sub)).toBe(true);
    sub.slotColorPattern = [IdChassesEnum.BLEU, IdChassesEnum.ROUGE];
    expect(service.canApplySublimation(combo, sub)).toBe(false);
    combo.chasses[0].joker = true;
    expect(service.canApplySublimation(combo, sub)).toBe(true);
    combo.chasses[0].joker = false;
    combo.chasses[1].joker = true;
    sub.slotColorPattern = [IdChassesEnum.JAUNE, IdChassesEnum.BLEU];
    expect(service.canApplySublimation(combo, sub)).toBe(false);
    sub.slotColorPattern = Array(5).fill(IdChassesEnum.ROUGE);
    expect(service.canApplySublimation(combo, sub)).toBe(false);
  });

  it('updates effects, costs and doubled equipment bonuses', async () => {
    const chasse = { color: IdChassesEnum.ROUGE, lvl: 2, idAction: IdActionsEnum.TACLE };
    expect(service.valueChasse(chasse, ItemTypeEnum.ANNEAU)).toBe(12);
    expect(service.valueChasse(chasse, ItemTypeEnum.CASQUE)).toBe(6);
    service.applyEffect(0, 3, chasse);
    TestBed.tick();
    expect(await firstValueFrom(service.recapChassesEffect$)).toEqual([{ id: IdActionsEnum.TACLE, value: 12, params: [] }]);
    expect(await firstValueFrom(service.coutEclatTotal$)).toBe(coutEclat(2));
    service.changeJokerState(0, 3);
    expect(service.getValue().chasseCombinaison[3].chasses[0].joker).toBe(true);
    service.clearChasseCombinaison(3);
    TestBed.tick();
    expect(await firstValueFrom(service.recapChassesEffect$)).toEqual([]);
    expect(await firstValueFrom(service.coutEclatTotal$)).toBe(0);
  });

  it('updates sublimation validity when effects and jokers change', () => {
    const sub: Sublimation = {
      id: 12, title, level: 1, isValid: false,
      slotColorPattern: [IdChassesEnum.ROUGE, IdChassesEnum.BLEU]
    };
    const red = { color: IdChassesEnum.ROUGE, lvl: 1, idAction: IdActionsEnum.TACLE };
    const green = { color: IdChassesEnum.VERT, lvl: 1, idAction: IdActionsEnum.ESQUIVE };
    service.applyEffect(0, 0, red);
    service.applyEffect(1, 0, green);
    service.applyEffect(2, 0, green);
    service.applyEffect(3, 0, green);
    service.applySumblimation(0, sub);
    expect(service.getValue().chasseCombinaison[0].sublimation?.isValid).toBe(false);
    service.changeJokerState(1, 0);
    expect(service.getValue().chasseCombinaison[0].sublimation?.isValid).toBe(true);
    service.applyEffect(0, 0, red);
    expect(service.getValue().chasseCombinaison[0].chasses[0].color).toBe(IdChassesEnum.NON_CHASSE);
    service.removeSublimation(0);
    expect(service.getValue().chasseCombinaison[0].sublimation).toBeUndefined();
  });

  it('accumulates sublimation levels up to their maximum and tracks special sublimations', async () => {
    const sub: Sublimation = {
      id: 12, title, level: 2, isValid: true, slotColorPattern: [IdChassesEnum.ROUGE, IdChassesEnum.BLEU]
    };
    service.applySumblimation(0, { ...sub });
    service.applySumblimation(1, { ...sub });
    service.applySublimationEpicRelic({ id: 13, idImage: 10, title, epique: true, relique: false });
    service.applySublimationEpicRelic({ id: 14, idImage: 11, title, epique: false, relique: true });
    TestBed.tick();
    expect(await firstValueFrom(service.sublimationsIdToLevel$)).toEqual(new Map([[12, 3], [13, 1], [14, 1]]));
    service.removeEpic();
    service.removeRelic();
    TestBed.tick();
    expect(await firstValueFrom(service.sublimationsIdToLevel$)).toEqual(new Map([[12, 3]]));
  });
});
