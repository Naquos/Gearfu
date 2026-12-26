import { TestBed } from '@angular/core/testing';
import { firstValueFrom, of } from 'rxjs';
import { createTestItem } from '../../test-fixtures';
import { Item } from '../models/data/item';
import { ElementSelectorEnum } from '../models/enum/elementSelectorEnum';
import { IdActionsEnum } from '../models/enum/idActionsEnum';
import { ItemTypeDefinitionEnum as Definition } from '../models/enum/itemTypeDefinitionEnum';
import { ItemTypeEnum } from '../models/enum/itemTypeEnum';
import { KeyEnum } from '../models/enum/keyEnum';
import { RarityItemEnum } from '../models/enum/rarityItemEnum';
import { calculWeight } from '../models/utils/utils';
import { ItemTypeServices } from './data/ItemTypesServices';
import { ItemsService } from './data/itemsService';
import { LocalStorageService } from './data/localStorageService';
import { ElementSelectorService } from './elementSelectorService';
import { MaitrisesFormService } from './form-signal/maitrisesFormService';
import { ModifierMecanismFormService } from './form-signal/modifierElemMaitrisesFormService';
import { OnlyNoElemFormService } from './form-signal/onlyNoElemFormService';
import { OnlyNoSecondaryFormService } from './form-signal/onlyNoSecondaryFormService';
import { ResistancesFormService } from './form-signal/resistancesFormService';
import { ItemChooseService } from './itemChooseService';

describe('ItemChooseService', () => {
  const types = new Map<number, ItemTypeEnum>([
    [Definition.CASQUE, ItemTypeEnum.CASQUE],
    [Definition.CAPE, ItemTypeEnum.CAPE],
    [Definition.ANNEAU, ItemTypeEnum.ANNEAU],
    [Definition.EPEE, ItemTypeEnum.UNE_MAIN],
    [Definition.EPEE_DEUX_MAINS, ItemTypeEnum.DEUX_MAINS],
    [Definition.BOUCLIER, ItemTypeEnum.BOUCLIER]
  ]);
  const makeItem = (id: number, definition: Definition, name = `Item ${id}`): Item => ({
    ...createTestItem(), id, itemTypeId: definition, title: { fr: name, en: name, es: name, pt: name }
  });
  let items: Map<number, Item>;
  let storedBuild: string;
  let service: ItemChooseService;
  let selectors: {
    getElementsForItem: ReturnType<typeof vi.fn>;
    setElementsForItem: ReturnType<typeof vi.fn>;
    deleteItem: ReturnType<typeof vi.fn>;
  };

  beforeEach(() => {
    items = new Map();
    storedBuild = '';
    selectors = {
      getElementsForItem: vi.fn(() => []),
      setElementsForItem: vi.fn(),
      deleteItem: vi.fn()
    };
    TestBed.configureTestingModule({
      providers: [
        { provide: LocalStorageService, useValue: {
          getItem: () => storedBuild,
          setItem: (key: KeyEnum, value: string) => { if (key === KeyEnum.KEY_BUILD) storedBuild = value; }
        } },
        { provide: ItemTypeServices, useValue: { getItemType: (id: number) => types.get(id) } },
        { provide: ItemsService, useValue: {
          searchItem: (id: number) => of(items.get(id)),
          getItem: (id: number) => items.get(id),
          calculMaitrisesForAnItem: (item: Item) => item.id * 10,
          calculResistancesForAnItem: (item: Item) => item.id * 2
        } },
        { provide: ElementSelectorService, useValue: selectors },
        { provide: MaitrisesFormService, useValue: {
          nbElements$: of(2), idMaitrises$: of([]),
          orderMaitrises: () => [IdActionsEnum.MAITRISES_FEU, IdActionsEnum.MAITRISES_EAU]
        } },
        { provide: ResistancesFormService, useValue: {
          idResistances$: of([]),
          orderResistances: () => [IdActionsEnum.RESISTANCES_AIR, IdActionsEnum.RESISTANCES_TERRE]
        } },
        { provide: ModifierMecanismFormService, useValue: { multiplicateurElem$: of(1), denouement$: of(false), chaos$: of(false) } },
        { provide: OnlyNoElemFormService, useValue: { onlyNoElem$: of(false) } },
        { provide: OnlyNoSecondaryFormService, useValue: { onlyNoSecondary$: of(false) } }
      ]
    });
  });

  it('equips and toggles items, updates totals and persists the build', async () => {
    service = TestBed.inject(ItemChooseService);
    const helmet = makeItem(1, Definition.CASQUE);
    const cape = makeItem(2, Definition.CAPE);
    service.setItem(ItemTypeEnum.CASQUE, helmet);
    service.setItem(ItemTypeEnum.CAPE, cape);
    expect(await firstValueFrom(service.listItem$)).toHaveLength(2);
    expect(await firstValueFrom(service.totalMaitrises$)).toBe(30);
    expect(await firstValueFrom(service.totalResistances$)).toBe(6);
    expect(await firstValueFrom(service.totalWeight$)).toBe(Math.trunc(calculWeight(2, 10, 100) + calculWeight(4, 20, 100)));
    expect(storedBuild).toBe('2,1');
    service.setItem(ItemTypeEnum.CASQUE, helmet);
    expect(await firstValueFrom(service.getObsItem(ItemTypeEnum.CASQUE))).toEqual([undefined]);
    expect(storedBuild).toBe('2');
  });

  it('allows different rings but prevents equipping two with the same name', async () => {
    service = TestBed.inject(ItemChooseService);
    service.setItem(ItemTypeEnum.ANNEAU, makeItem(1, Definition.ANNEAU, 'First'));
    service.setItem(ItemTypeEnum.ANNEAU, makeItem(2, Definition.ANNEAU, 'Second'));
    service.setItem(ItemTypeEnum.ANNEAU, makeItem(3, Definition.ANNEAU, 'First'));
    expect((await firstValueFrom(service.getObsItem(ItemTypeEnum.ANNEAU))).map(item => item?.id)).toEqual([1, 2]);
    service.deleteItem(ItemTypeEnum.ANNEAU, 0);
    expect((await firstValueFrom(service.getObsItem(ItemTypeEnum.ANNEAU))).map(item => item?.id)).toEqual([undefined, 2]);
  });

  it('replaces an equipped relic and removes both slots of a two-handed weapon', async () => {
    service = TestBed.inject(ItemChooseService);
    const relic = { ...makeItem(1, Definition.CASQUE), rarity: RarityItemEnum.RELIQUE };
    const replacement = { ...makeItem(2, Definition.CAPE), rarity: RarityItemEnum.RELIQUE };
    service.setItem(ItemTypeEnum.CASQUE, relic);
    service.setItem(ItemTypeEnum.CAPE, replacement);
    expect(await firstValueFrom(service.getObsItem(ItemTypeEnum.CASQUE))).toEqual([undefined]);
    service.setItem(ItemTypeEnum.DEUX_MAINS, makeItem(3, Definition.EPEE_DEUX_MAINS));
    expect((await firstValueFrom(service.getObsItem(ItemTypeEnum.UNE_MAIN)))[0]?.id).toBe(3);
    expect((await firstValueFrom(service.getObsItem(ItemTypeEnum.BOUCLIER)))[0]?.id).toBe(3);
    service.deleteItem(ItemTypeEnum.UNE_MAIN, 0);
    expect(await firstValueFrom(service.getObsItem(ItemTypeEnum.UNE_MAIN))).toEqual([undefined]);
    expect(await firstValueFrom(service.getObsItem(ItemTypeEnum.BOUCLIER))).toEqual([undefined]);
  });

  it('expands variable effects using selected elements without mutating the source item', async () => {
    service = TestBed.inject(ItemChooseService);
    const helmet = makeItem(1, Definition.CASQUE);
    helmet.equipEffects = [
      { id: 1, actionId: IdActionsEnum.MAITRISES_ELEMENTAIRES_NOMBRE_VARIABLE, params: [25, 0, 2] },
      { id: 2, actionId: IdActionsEnum.RESISTANCES_NOMBRE_VARIABLE, params: [10, 0, 2] }
    ];
    service.setItem(ItemTypeEnum.CASQUE, helmet);
    const equipped = (await firstValueFrom(service.getObsItem(ItemTypeEnum.CASQUE)))[0];
    expect(equipped?.equipEffects.map(effect => effect.actionId)).toEqual([
      IdActionsEnum.MAITRISES_FEU, IdActionsEnum.MAITRISES_EAU,
      IdActionsEnum.RESISTANCES_AIR, IdActionsEnum.RESISTANCES_TERRE
    ]);
    expect(helmet.equipEffects[0].actionId).toBe(IdActionsEnum.MAITRISES_ELEMENTAIRES_NOMBRE_VARIABLE);
    expect(selectors.setElementsForItem).toHaveBeenCalledWith(1, [IdActionsEnum.MAITRISES_FEU, IdActionsEnum.MAITRISES_EAU], ElementSelectorEnum.Maitrise);
    expect(selectors.setElementsForItem).toHaveBeenCalledWith(1, [IdActionsEnum.RESISTANCES_AIR, IdActionsEnum.RESISTANCES_TERRE], ElementSelectorEnum.Resistance);
  });

  it('restores persisted items and replaces them from a build code', async () => {
    items.set(1, makeItem(1, Definition.CASQUE));
    items.set(2, makeItem(2, Definition.CAPE));
    storedBuild = '1';
    service = TestBed.inject(ItemChooseService);
    expect((await firstValueFrom(service.getObsItem(ItemTypeEnum.CASQUE)))[0]?.id).toBe(1);
    service.setIdItemsFromBuild('2,999');
    expect(await firstValueFrom(service.getObsItem(ItemTypeEnum.CASQUE))).toEqual([undefined]);
    expect((await firstValueFrom(service.getObsItem(ItemTypeEnum.CAPE)))[0]?.id).toBe(2);
    service.cleanItemChoosen();
    expect(await firstValueFrom(service.listItem$)).toEqual([]);
  });
});
