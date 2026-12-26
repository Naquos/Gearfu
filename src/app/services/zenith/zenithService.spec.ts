import { TestBed } from '@angular/core/testing';
import { TranslateService } from '@ngx-translate/core';
import { firstValueFrom, of, throwError } from 'rxjs';
import { createTestItem } from '../../../test-fixtures';
import { Item } from '../../models/data/item';
import { IdActionsEnum as Action } from '../../models/enum/idActionsEnum';
import { IdChassesEnum } from '../../models/enum/idChassesEnum';
import { ItemTypeDefinitionEnum as Definition } from '../../models/enum/itemTypeDefinitionEnum';
import { ItemTypeEnum } from '../../models/enum/itemTypeEnum';
import { AddItemRequest } from '../../models/zenith/addItemRequest';
import { IdShardEnum } from '../../models/zenith/enum/idShardEnum';
import { CodeAptitudesService } from '../codeAptitudesService';
import { ActionService } from '../data/actionService';
import { ItemTypeServices } from '../data/ItemTypesServices';
import { ItemsService } from '../data/itemsService';
import { SublimationService } from '../data/sublimationService';
import { ChasseFormService } from '../form-signal/chasseFormService';
import { ClasseFormService } from '../form-signal/classeFormService';
import { ItemChooseService } from '../itemChooseService';
import { ZenithApiService } from './zenithApiService';
import { ZenithService } from './zenithService';

describe('ZenithService', () => {
  let items: Map<number, Item>;
  let service: ZenithService;
  const api = {
    createBuild: vi.fn(() => of({ link: 'abc' })),
    getBuildInfo: vi.fn(() => of({ id_build: 42, link_build: 'abc' })),
    addItemRequest: vi.fn((_request: AddItemRequest) => of(undefined)),
    getBuild: vi.fn(() => of({})),
    updateCustomStatistics: vi.fn(() => of([])),
    getAptitudeTypes: vi.fn(),
    getEnchants: vi.fn()
  };
  const selections = { idItems$: of('1,2') };

  beforeEach(() => {
    vi.clearAllMocks();
    items = new Map([
      [1, { ...createTestItem(), id: 1, level: 90, itemTypeId: Definition.ANNEAU }],
      [2, { ...createTestItem(), id: 2, level: 100, itemTypeId: Definition.ANNEAU }]
    ]);
    selections.idItems$ = of('1,2');
    TestBed.configureTestingModule({
      providers: [
        { provide: ZenithApiService, useValue: api },
        { provide: ItemChooseService, useValue: selections },
        { provide: ItemsService, useValue: { searchItem: (id: number) => of(items.get(id)) } },
        { provide: ItemTypeServices, useValue: { getItemType: (id: number) => id === Definition.ANNEAU ? ItemTypeEnum.ANNEAU : ItemTypeEnum.CASQUE } },
        { provide: TranslateService, useValue: { currentLang: 'fr' } },
        { provide: ActionService, useValue: {
          isAMalus: (id: number) => id === Action.PERTE_TACLE,
          getOpposedEffect: () => Action.TACLE
        } },
        { provide: ClasseFormService, useValue: { getValue: () => 8 } },
        { provide: CodeAptitudesService, useValue: { getMapCodeReverse: () => new Map([[Action.PERCENTAGE_PV, 'pv'], [Action.RESISTANCES_ELEMENTAIRE, 'res']]) } },
        { provide: ChasseFormService, useValue: { generateCodeBuild: ChasseFormService.prototype.generateCodeBuild } },
        { provide: SublimationService, useValue: { getSublimationIdByIdLinkSublimation: () => 77 } }
      ]
    });
    service = TestBed.inject(ZenithService);
  });

  it('creates a build at the matching level bracket and assigns separate ring slots', async () => {
    items.get(1)!.equipEffects = [{ id: 10, actionId: Action.MAITRISES_ELEMENTAIRES_NOMBRE_VARIABLE, params: [25, 0, 2] }];
    await expect(firstValueFrom(service.createBuild())).resolves.toBe('abc');
    expect(api.createBuild).toHaveBeenCalledWith(expect.objectContaining({ id_job: 8, level: 110 }));
    const requests = api.addItemRequest.mock.calls.map(([request]) => request);
    expect(requests.map(request => request.equipment.metadata.side)).toEqual([23, 24]);
    expect(requests[0].equipment.effects[0].values[0]).toMatchObject({
      random_number: 2,
      elements: [{ id_inner_stats: Action.MAITRISES_FEU }, { id_inner_stats: Action.MAITRISES_EAU }]
    });
    expect(api.updateCustomStatistics).not.toHaveBeenCalled();
  });

  it('aggregates effects from unavailable equipment while propagating other API errors', async () => {
    items.get(1)!.equipEffects = [
      { id: 1, actionId: Action.TACLE, params: [30] },
      { id: 2, actionId: Action.PERTE_TACLE, params: [10] },
      { id: 3, actionId: Action.APPLIQUE_ETAT, params: [100] }
    ];
    const log = vi.spyOn(console, 'log').mockImplementation(() => undefined);
    try {
      api.addItemRequest.mockImplementationOnce(() => throwError(() => ({ status: 500 })));
      await expect(firstValueFrom(service.createBuild())).resolves.toBe('abc');
      expect(api.updateCustomStatistics).toHaveBeenCalledOnce();
      expect(api.updateCustomStatistics).toHaveBeenCalledWith(
        { id_build: 42, id_stats: Action.TACLE, value: 20 },
        expect.objectContaining({ actionId: Action.TACLE, params: [20] })
      );
      api.addItemRequest.mockImplementationOnce(() => throwError(() => ({ status: 403 })));
      await expect(firstValueFrom(service.createBuild())).rejects.toMatchObject({ status: 403 });
    } finally {
      log.mockRestore();
    }
  });

  it('converts imported aptitudes and enchantments to application codes', async () => {
    const values = Array.from({ length: 29 }, (_, index) => ({ value: index === 0 ? 5 : index === 1 ? 3 : 0 }));
    api.getAptitudeTypes.mockReturnValue(of([{ aptitudes: values }]));
    await expect(firstValueFrom(service.getAptitudesCodeFromBuild('abc'))).resolves.toBe('pv:5-res:3');
    api.getEnchants.mockReturnValue(of({
      sides: {
        134: {
          shards: [{ id_shard: IdShardEnum.TACLE, id_color: IdChassesEnum.ROUGE, level: 2, is_whited: true }],
          sublimation: { id_shard: 5, level: 2 }
        }
      },
      epic: { id_shard: 12 }, relic: { id_shard: 13 }
    }));
    const code = await firstValueFrom(service.getEnchantCodeFromBuild('abc'));
    expect(code.startsWith(`1.2.${Action.TACLE}.1-0-0-0_77.2`)).toBe(true);
    expect(code.endsWith('|E12|R13')).toBe(true);
  });
});
