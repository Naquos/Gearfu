import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { ClassIdEnum } from '../../models/enum/classIdEnum';
import { LocalStorageService } from '../data/localStorageService';
import { SaveBuildService } from '../saveBuildService';
import { SupabaseService } from '../supabase/supabaseService';
import { ZenithApiService } from '../zenith/zenithApiService';
import { ZenithService } from '../zenith/zenithService';
import { ImportBuildFormService } from './importBuildFormService';

describe('ImportBuildFormService', () => {
  const save = { addBuildToLocalStorage: vi.fn(), createBuild: vi.fn() };
  const supabase = { getBuildById: vi.fn(() => of({ id: 'existing', itemsId: '4,5' })) };
  const zenithApi = { getBuild: vi.fn(() => of({
    id_build: 42, name_build: 'Imported', link_build: 'zen-id', level_build: 125, id_job: ClassIdEnum.Cra,
    equipments: [{ id_equipment: 100 }, { id_equipment: 200 }],
    deck: { actives: [{ gfx_id: '11' }, { gfx_id: '12' }], passives: [{ gfx_id: '21' }] }
  })) };
  const zenith = {
    getAptitudesCodeFromBuild: vi.fn(() => of('aptitudes')),
    getEnchantCodeFromBuild: vi.fn(() => of('enchantments'))
  };
  let service: ImportBuildFormService;

  beforeEach(() => {
    vi.clearAllMocks();
    TestBed.configureTestingModule({
      providers: [
        { provide: LocalStorageService, useValue: { getItem: () => 'owner', setItem: vi.fn() } },
        { provide: SaveBuildService, useValue: save },
        { provide: SupabaseService, useValue: supabase },
        { provide: ZenithApiService, useValue: zenithApi },
        { provide: ZenithService, useValue: zenith }
      ]
    });
    service = TestBed.inject(ImportBuildFormService);
  });

  it('imports an existing Gearfu build from its URL', () => {
    service.setValue('https://example.test/Gearfu/existing/recapitulatif');
    service.importBuild();
    expect(supabase.getBuildById).toHaveBeenCalledWith('existing');
    expect(save.addBuildToLocalStorage).toHaveBeenCalledWith({ id: 'existing', itemsId: '4,5' });
    expect(save.createBuild).not.toHaveBeenCalled();
  });

  it('imports Zenith equipment, abilities and a padded deck', () => {
    service.setValue('https://www.zenithwakfu.com/builder/zen-id');
    service.importBuild();
    expect(zenithApi.getBuild).toHaveBeenCalledWith('zen-id');
    expect(zenith.getAptitudesCodeFromBuild).toHaveBeenCalledWith('zen-id');
    expect(zenith.getEnchantCodeFromBuild).toHaveBeenCalledWith('42');
    expect(save.createBuild).toHaveBeenCalledWith({
      itemsId: '100,200', nameBuild: 'Imported', codeZenith: 'zen-id', level: 125, classe: ClassIdEnum.Cra,
      sorts: '11-12-0-0-0-0-0-0-0-0-0-0-21-0-0-0-0-0',
      aptitudes: 'aptitudes', enchantement: 'enchantments', token: 'owner'
    });
  });

  it('does not import unsupported or incomplete URLs and restores the default', () => {
    service.setValue('https://example.test/other');
    service.importBuild();
    service.setValue('https://zenithwakfu.com/builder/');
    service.importBuild();
    expect(zenithApi.getBuild).not.toHaveBeenCalled();
    expect(supabase.getBuildById).not.toHaveBeenCalled();
    service.setDefaultValue();
    expect(service.currentUrl()).toBe('');
  });
});
