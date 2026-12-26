import { TestBed } from '@angular/core/testing';
import { IdActionsEnum } from '../models/enum/idActionsEnum';
import { ElementSelectorEnum } from '../models/enum/elementSelectorEnum';
import { KeyEnum } from '../models/enum/keyEnum';
import { LocalStorageService } from './data/localStorageService';
import { ElementSelectorService } from './elementSelectorService';

describe('ElementSelectorService', () => {
  const saved = new Map<KeyEnum, unknown>();
  const storage = {
    getItem: vi.fn((key: KeyEnum) => saved.get(key) ?? null),
    setItem: vi.fn((key: KeyEnum, value: unknown) => saved.set(key, value))
  };
  let service: ElementSelectorService;

  beforeEach(() => {
    saved.clear();
    vi.clearAllMocks();
    TestBed.configureTestingModule({ providers: [{ provide: LocalStorageService, useValue: storage }] });
    service = TestBed.inject(ElementSelectorService);
  });

  it('restores mastery and resistance selections independently', () => {
    saved.set(KeyEnum.KEY_ELEMENT_SELECTOR_MAITRISE, [[5, [IdActionsEnum.MAITRISES_FEU]]]);
    saved.set(KeyEnum.KEY_ELEMENT_SELECTOR_RESISTANCE, [[5, [IdActionsEnum.RESISTANCES_EAU]]]);
    service.init();
    expect(service.getElementsForItem(5, ElementSelectorEnum.Maitrise)).toEqual([IdActionsEnum.MAITRISES_FEU]);
    expect(service.getElementsForItem(5, ElementSelectorEnum.Resistance)).toEqual([IdActionsEnum.RESISTANCES_EAU]);
  });

  it('round-trips both selection types and persists deletion', () => {
    service.setElementsForItem(5, [IdActionsEnum.MAITRISES_FEU, IdActionsEnum.MAITRISES_EAU], ElementSelectorEnum.Maitrise);
    service.setElementsForItem(9, [IdActionsEnum.RESISTANCES_EAU], ElementSelectorEnum.Resistance);
    const code = service.encodeForBuild();
    service.deleteItem(5);
    expect(service.getElementsForItem(5, ElementSelectorEnum.Maitrise)).toEqual([]);
    service.decodeAndApplyFromBuild(code);
    expect(service.getElementsForItem(5, ElementSelectorEnum.Maitrise))
      .toEqual([IdActionsEnum.MAITRISES_FEU, IdActionsEnum.MAITRISES_EAU]);
    expect(service.getElementsForItem(9, ElementSelectorEnum.Resistance)).toEqual([IdActionsEnum.RESISTANCES_EAU]);
    service.deleteElementsForItem(9, ElementSelectorEnum.Resistance);
    expect(saved.get(KeyEnum.KEY_ELEMENT_SELECTOR_RESISTANCE)).toEqual([]);
  });

  it('ignores malformed entries while restoring valid selections', () => {
    service.decodeAndApplyFromBuild(`M|bad:1|3:not-a-number|4:${IdActionsEnum.MAITRISES_FEU};R|5:${IdActionsEnum.RESISTANCES_EAU}`);
    expect(service.getElementsForItem(3, ElementSelectorEnum.Maitrise)).toEqual([]);
    expect(service.getElementsForItem(4, ElementSelectorEnum.Maitrise)).toEqual([IdActionsEnum.MAITRISES_FEU]);
    expect(service.getElementsForItem(5, ElementSelectorEnum.Resistance)).toEqual([IdActionsEnum.RESISTANCES_EAU]);
  });
});
