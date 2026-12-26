import { TestBed } from '@angular/core/testing';
import { TranslateService } from '@ngx-translate/core';
import { BehaviorSubject, firstValueFrom, of } from 'rxjs';
import { ItemCdn } from '../../models/ankama-cdn/itemCdn';
import { MajorAction } from '../../models/data/majorActions';
import { IdActionsEnum as Action } from '../../models/enum/idActionsEnum';
import { IdPierreDonjonEnum } from '../../models/enum/idPierreDonjonEnum';
import { ItemTypeDefinitionEnum as Type } from '../../models/enum/itemTypeDefinitionEnum';
import { ParameterMajorActionEnum as Parameter } from '../../models/enum/parameterMajorActionEnum';
import { RarityItemEnum as Rarity } from '../../models/enum/rarityItemEnum';
import { SortChoiceEnum as Sort } from '../../models/enum/sortChoiceEnum';
import { AnkamaCdnFacade } from '../ankama-cdn/ankamaCdnFacade';
import { AnimationService } from '../animations/animation.service';
import { ItemLevelFormService } from '../form-signal/itemLevelFormService';
import { ItemTypeFormServices } from '../form-signal/itemTypeFormServices';
import { LevelFormService } from '../form-signal/levelFormService';
import { MaitrisesFormService } from '../form-signal/maitrisesFormService';
import { MajorPresentFormService } from '../form-signal/majorPresentFormService';
import { ModifierMecanismFormService } from '../form-signal/modifierElemMaitrisesFormService';
import { ObtentionFormService } from '../form-signal/obtentionFormService';
import { OnlyNoElemFormService } from '../form-signal/onlyNoElemFormService';
import { OnlyNoSecondaryFormService } from '../form-signal/onlyNoSecondaryFormService';
import { RareteItemFormServices } from '../form-signal/rareteItemFormService';
import { ResistancesFormService } from '../form-signal/resistancesFormService';
import { ReverseFormService } from '../form-signal/reverseFormService';
import { SearchItemNameSignalFormService } from '../form-signal/searchItemNameSignalFormService';
import { SortChoiceFormService } from '../form-signal/sortChoiceFormService';
import { FamiliersService } from './familiersService';
import { ItemsService } from './itemsService';
import { MonsterDropService } from './monsterDropService';

describe('ItemsService filtering and indexing', () => {
  const label = (name: string) => ({ fr: name, en: name, es: name, pt: name });
  const makeItem = (id: number, name: string, level: number, rarity: Rarity, effects: [Action, number[]][], type = Type.CASQUE): ItemCdn => ({
    definition: {
      item: {
        id, level, baseParameters: { rarity, itemTypeId: type }, graphicParameters: { gfxId: id },
        sublimationParameters: { slotColorPattern: [], isEpic: false, isRelic: false }
      },
      equipEffects: effects.map(([actionId, params], index) => ({ effect: { definition: { id: index + 1, actionId, params } } }))
    },
    title: label(name), description: label('')
  });
  let sort: BehaviorSubject<Sort>;
  let search: BehaviorSubject<string>;
  let levelMin: BehaviorSubject<number>;
  let levelMax: BehaviorSubject<number>;
  let rarity: BehaviorSubject<number[]>;
  let selectedTypes: BehaviorSubject<number[]>;
  let major: BehaviorSubject<MajorAction[]>;
  let noElement: BehaviorSubject<boolean>;
  let noSecondary: BehaviorSubject<boolean>;
  let reverse: BehaviorSubject<boolean>;
  let demesure: BehaviorSubject<boolean>;
  let noObtention: BehaviorSubject<boolean>;
  let service: ItemsService;

  beforeEach(() => {
    sort = new BehaviorSubject<Sort>(Sort.POIDS);
    search = new BehaviorSubject('');
    levelMin = new BehaviorSubject(0);
    levelMax = new BehaviorSubject(245);
    rarity = new BehaviorSubject<number[]>([]);
    selectedTypes = new BehaviorSubject<number[]>([]);
    major = new BehaviorSubject<MajorAction[]>([]);
    noElement = new BehaviorSubject(false);
    noSecondary = new BehaviorSubject(false);
    reverse = new BehaviorSubject(false);
    demesure = new BehaviorSubject(false);
    noObtention = new BehaviorSubject(false);

    const items = [
      makeItem(10001, 'Casque Étoilé', 100, Rarity.NORMAL, [
        [Action.MAITRISES_ELEMENTAIRES, [100]], [Action.RESISTANCES_ELEMENTAIRE, [10]],
        [Action.TACLE, [30]], [Action.PERTE_TACLE, [5]], [Action.ESQUIVE, [20]],
        [Action.PARADE, [8]], [Action.COUP_CRITIQUE, [5]], [Action.PA, [1]],
        [Action.ARMURE_DONNEE_RECUE, [12, 0, 0, 0, Parameter.ARMURE_DONNEE]]
      ]),
      makeItem(10002, 'Casque Étoilé', 100, Rarity.RARE, [[Action.MAITRISES_MELEE, [20]]]),
      makeItem(10003, 'Cape de test', 50, Rarity.RARE, [[Action.RESISTANCES_FEU, [12]]], Type.CAPE),
      makeItem(10004, 'Familier', 1, Rarity.NORMAL, [[Action.POINT_DE_VIE, [5]]], Type.FAMILIER),
      makeItem(10005, ' ', 100, Rarity.NORMAL, [])
    ];
    const mob = (idMob: number, idsDrop: number[]) => ({ idMob, idsDrop, gfxId: idMob, name: label('Monster') });
    const false$ = () => of(false);
    TestBed.configureTestingModule({
      providers: [
        { provide: ItemTypeFormServices, useValue: { selected$: selectedTypes } },
        { provide: TranslateService, useValue: { currentLang: 'fr' } },
        { provide: OnlyNoSecondaryFormService, useValue: { onlyNoSecondary$: noSecondary } },
        { provide: SortChoiceFormService, useValue: { sort$: sort } },
        { provide: MajorPresentFormService, useValue: { idMajor$: major } },
        { provide: ModifierMecanismFormService, useValue: { multiplicateurElem$: of(1), denouement$: of(false), chaos$: of(false), demesure$: demesure } },
        { provide: SearchItemNameSignalFormService, useValue: { itemName$: search } },
        { provide: RareteItemFormServices, useValue: { rarity$: rarity } },
        { provide: ItemLevelFormService, useValue: { levelMin$: levelMin, levelMax$: levelMax } },
        { provide: ResistancesFormService, useValue: { idResistances$: of([]) } },
        { provide: MaitrisesFormService, useValue: { nbElements$: of(1), idMaitrises$: of([Action.MAITRISES_MELEE]) } },
        { provide: AnkamaCdnFacade, useValue: {
          item$: of(items), recipes$: of([{ recipeId: 1, productedItemId: 10001, productOrder: 0, productItemQuantity: 1 }]),
          idSiouperes$: of([{ definition: { id: 888 } }]), isItemPvP: (id: number) => id === 10001
        } },
        { provide: OnlyNoElemFormService, useValue: { onlyNoElem$: noElement } },
        { provide: ReverseFormService, useValue: { reverse$: reverse } },
        { provide: ObtentionFormService, useValue: {
          drop$: false$(), craftable$: false$(), boss$: false$(), archi$: false$(),
          pvp$: false$(), elevage$: false$(), noObtention$: noObtention, croupier$: false$()
        } },
        { provide: MonsterDropService, useValue: { monsterDrops$: of([
          mob(1, [10001]), mob(2, [10001, IdPierreDonjonEnum.AVENTURE]), mob(3, [10001, 888])
        ]) } },
        { provide: FamiliersService, useValue: { familiers$: of([{ id: 10004, statsList: [60] }]) } },
        { provide: AnimationService, useValue: { incrementListAnimationVersion: vi.fn() } },
        { provide: LevelFormService, useValue: { level$: of(100), currentValue: () => 100 } }
      ]
    });
    service = TestBed.inject(ItemsService);
    service.init();
  });

  it('indexes recipes, drops and PvP variants and updates familiar statistics', async () => {
    const normal = service.getItem(10001)!;
    const rare = service.getItem(10002)!;
    expect(normal.isCraftable).toBe(true);
    expect(rare.isCraftable).toBe(true);
    expect(rare.isPvP).toBe(true);
    expect(normal.mobDropable).toEqual([]);
    expect(rare.mobDropable.map(mob => mob.idMob)).toEqual([1]);
    expect(normal.bossDropable.map(mob => mob.idMob)).toEqual([2]);
    expect(normal.archiDropable.map(mob => mob.idMob)).toEqual([3]);
    expect(service.getItemsByName('Casque Étoilé')).toHaveLength(2);
    expect((await firstValueFrom(service.searchItem(10004)))?.equipEffects[0].params[0]).toBe(60);
    expect(service.getItem(10005)).toBeUndefined();
  });

  it('reacts to search, levels, rarity, type and acquisition filters', async () => {
    search.next('etoile');
    expect((await firstValueFrom(service.items$)).map(item => item.id)).toEqual(expect.arrayContaining([10001, 10002]));
    levelMax.next(70);
    expect(await firstValueFrom(service.items$)).toEqual([]);
    search.next('');
    levelMin.next(90);
    levelMax.next(100);
    selectedTypes.next([Type.FAMILIER]);
    rarity.next([Rarity.RARE]);
    expect((await firstValueFrom(service.items$)).map(item => item.id)).toEqual([10004]);
    noObtention.next(true);
    expect(await firstValueFrom(service.items$)).toEqual([]);
  });

  it('filters elemental, secondary and major effects independently', async () => {
    noElement.next(true);
    expect((await firstValueFrom(service.items$)).map(item => item.id)).not.toContain(10001);
    noSecondary.next(true);
    expect((await firstValueFrom(service.items$)).map(item => item.id)).not.toContain(10002);
    noElement.next(false);
    noSecondary.next(false);
    major.next([{ id: Action.ARMURE_DONNEE_RECUE, parameter: Parameter.ARMURE_DONNEE }]);
    expect((await firstValueFrom(service.items$)).map(item => item.id)).toEqual([10001]);
    major.next([]);
    demesure.next(true);
    expect((await firstValueFrom(service.items$)).map(item => item.id)).toEqual([10001]);
  });

  it.each([
    [Sort.TACLE, 25], [Sort.ESQUIVE, 20], [Sort.TACLE_ESQUIVE, 45],
    [Sort.CRITIQUE, 5], [Sort.PARADE, 8], [Sort.CRITIQUE_PARADE, 13],
    [Sort.PA, 1], [Sort.PARADE_ARMURE_DONNEE, 20], [Sort.MAITRISES, 100],
    [Sort.RESISTANCES, 40]
  ])('calculates the %s sorting value from item effects', (choice, expected) => {
    sort.next(choice);
    expect(service.getItem(10001)?.weightForSort).toBe(expected);
  });

  it('reverses the sorted results', async () => {
    sort.next(Sort.PARADE);
    const forward = (await firstValueFrom(service.items$)).map(item => item.id);
    reverse.next(true);
    expect((await firstValueFrom(service.items$)).map(item => item.id)).toEqual([...forward].reverse());
  });
});
