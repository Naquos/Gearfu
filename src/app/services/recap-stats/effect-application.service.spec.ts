import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { RecapStats } from '../../models/data/recap-stats';
import { IdActionsEnum } from '../../models/enum/idActionsEnum';
import { LevelFormService } from '../form-signal/levelFormService';
import { EffectApplicationService } from './effect-application.service';

describe('EffectApplicationService', () => {
  const fireWaterEarthAir = [
    IdActionsEnum.RESISTANCES_FEU, IdActionsEnum.RESISTANCES_EAU,
    IdActionsEnum.RESISTANCES_TERRE, IdActionsEnum.RESISTANCES_AIR
  ];
  const masteryElements = [
    IdActionsEnum.MAITRISES_FEU, IdActionsEnum.MAITRISES_EAU,
    IdActionsEnum.MAITRISES_TERRE, IdActionsEnum.MAITRISES_AIR
  ];
  let service: EffectApplicationService;
  let level: ReturnType<typeof signal<string>>;

  beforeEach(() => {
    level = signal('200');
    TestBed.configureTestingModule({
      providers: [{ provide: LevelFormService, useValue: { currentValue: level } }]
    });
    service = TestBed.inject(EffectApplicationService);
  });

  it('distributes positive and negative elemental resistance to all four elements', () => {
    for (const [id, value] of [
      [IdActionsEnum.RESISTANCES_ELEMENTAIRE, 30],
      [IdActionsEnum.PERTE_RESISTANCES_ELEMENTAIRE, -30],
      [IdActionsEnum.PERTE_RESISTANCES_ELEMENTAIRE_SANS_CAP, -30]
    ]) {
      const applied: RecapStats[] = [];
      service.applyEffectResistance({ id, value: 30, params: [] }, [], effect => applied.push(effect));
      expect(applied).toEqual(fireWaterEarthAir.map(element => ({ id: element, value, params: [] })));
    }
  });

  it('distributes variable-element resistance and mastery only to the requested count', () => {
    for (const count of [0, 1, 2, 3, 4]) {
      const params = [0, 0, count];
      const resistance: RecapStats[] = [];
      const mastery: RecapStats[] = [];
      service.applyEffectResistance(
        { id: IdActionsEnum.RESISTANCES_NOMBRE_VARIABLE, value: 12, params }, [], effect => resistance.push(effect)
      );
      service.applyEffectMaitrisesElementaires(
        { id: IdActionsEnum.MAITRISES_ELEMENTAIRES_NOMBRE_VARIABLE, value: 25, params }, [], effect => mastery.push(effect)
      );
      expect(resistance).toEqual(fireWaterEarthAir.slice(0, count).map(id => ({ id, value: 12, params })));
      expect(mastery).toEqual(masteryElements.slice(0, count).map(id => ({ id, value: 25, params })));
    }
  });

  it('applies mastery gains, losses and the current character level', () => {
    for (const [id, expected] of [
      [IdActionsEnum.MAITRISES_ELEMENTAIRES, 50],
      [IdActionsEnum.PERTE_MAITRISES_ELEMENTAIRES, -50],
      [IdActionsEnum.MAITRISE_PAR_LEVEL, 200]
    ]) {
      const applied: RecapStats[] = [];
      service.applyEffectMaitrisesElementaires({ id, value: 50, params: [] }, [], effect => applied.push(effect));
      expect(applied).toEqual(masteryElements.map(element => ({ id: element, value: expected, params: [] })));
    }
    level.set('invalid');
    const applied: RecapStats[] = [];
    service.applyEffectMaitrisesElementaires(
      { id: IdActionsEnum.MAITRISE_PAR_LEVEL, value: 0, params: [] }, [], effect => applied.push(effect)
    );
    expect(applied.map(effect => effect.value)).toEqual([0, 0, 0, 0]);
  });

  it('converts major resistance to a 50-point elemental resistance effect', () => {
    const applied: RecapStats[] = [];
    service.applyEffectResistance(
      { id: IdActionsEnum.RESISTANCES_ELEMENTAIRES_MAJEURES, value: 1, params: [] },
      [], effect => applied.push(effect)
    );
    expect(applied).toEqual([{ id: IdActionsEnum.RESISTANCES_ELEMENTAIRE, value: 50, params: [] }]);
  });
});
