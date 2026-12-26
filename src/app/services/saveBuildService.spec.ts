import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { Build } from '../models/data/build';
import { AptitudesManualFormService } from './form-signal/aptitudesManualFormServices';
import { ChasseFormService } from './form-signal/chasseFormService';
import { ClasseFormService } from './form-signal/classeFormService';
import { LevelFormService } from './form-signal/levelFormService';
import { NameBuildFormService } from './form-signal/nameBuildFormService';
import { SortFormService } from './form-signal/sortFormService';
import { VisibilityBuildFormService } from './form-signal/visibilityBuildFormService';
import { ItemHistoricsService } from './form-signal/itemHistoricsService';
import { ItemChooseService } from './itemChooseService';
import { CodeAptitudesService } from './codeAptitudesService';
import { ElementSelectorService } from './elementSelectorService';
import { RecapStatsService } from './recapStatsService';
import { SaveBuildService } from './saveBuildService';
import { SupabaseService } from './supabase/supabaseService';
import { LocalStorageService } from './data/localStorageService';
import { KeyEnum } from '../models/enum/keyEnum';
import { firstValueFrom, of, Subject } from 'rxjs';
import { ClassIdEnum } from '../models/enum/classIdEnum';

describe('SaveBuildService', () => {
    const savedBuilds: Build[] = [
        { itemsId: 'item-1' },
        { itemsId: 'item-2' }
    ];
    const localStorageService = {
        getItem: vi.fn().mockReturnValue(savedBuilds),
        setItem: vi.fn()
    };

    beforeEach(() => {
        TestBed.configureTestingModule({
            providers: [
                SaveBuildService,
                { provide: LocalStorageService, useValue: localStorageService },
                { provide: LevelFormService, useValue: {} },
                { provide: ItemChooseService, useValue: { getIdItems: () => '' } },
                { provide: ClasseFormService, useValue: {} },
                { provide: CodeAptitudesService, useValue: {} },
                { provide: SortFormService, useValue: {} },
                { provide: ChasseFormService, useValue: {} },
                { provide: ElementSelectorService, useValue: {} },
                { provide: SupabaseService, useValue: {} },
                { provide: Router, useValue: { navigate: vi.fn() } },
                { provide: RecapStatsService, useValue: {} },
                { provide: VisibilityBuildFormService, useValue: {} },
                { provide: NameBuildFormService, useValue: {} },
                { provide: ItemHistoricsService, useValue: {} },
                { provide: AptitudesManualFormService, useValue: {} }
            ]
        });
    });

    it('emits a new list reference when removing a build', () => {
        const service = TestBed.inject(SaveBuildService);
        let emittedBuilds: Build[] = [];
        service.buildList$.subscribe(builds => emittedBuilds = builds);

        service.removeBuild({ itemsId: 'item-1' });

        expect(emittedBuilds).toEqual([{ itemsId: 'item-2' }]);
        expect(emittedBuilds).not.toBe(savedBuilds);
        expect(savedBuilds).toEqual([{ itemsId: 'item-1' }, { itemsId: 'item-2' }]);
        expect(localStorageService.setItem).toHaveBeenCalledWith(KeyEnum.KEY_SAVE_BUILD_ALL, [{ itemsId: 'item-2' }]);
    });
});

        describe('SaveBuildService build lifecycle', () => {
            const token = 'owner';
            const storage = {
                getItem: vi.fn((key: KeyEnum) => key === KeyEnum.KEY_TOKEN ? token : []),
                setItem: vi.fn()
            };
            const level = { getValue: () => 200, setValue: vi.fn(), level$: of(200) };
            const items = { getIdItems: () => '1,2', idItems$: of('1,2') };
            const classe = { getValue: () => ClassIdEnum.Iop, setValue: vi.fn(), classe$: of(ClassIdEnum.Iop) };
            const aptitudes = { getCode: () => '1:5', saveCode: vi.fn(), code$: of('1:5') };
            const manual = { getCodeBuild: () => 'manual', decodeAndSaveCodeBuild: vi.fn(), codeBuild$: of('manual') };
            const sorts = { getCodeBuild: () => 'sorts', decodeAndSaveCodeBuild: vi.fn(), codeBuild$: of('sorts') };
            const chasse = { getCodeBuild: () => 'enchant', decodeAndSaveCodeBuild: vi.fn(), enchantement$: of({}) };
            const elements = { encodeForBuild: () => 'elements', decodeAndApplyFromBuild: vi.fn() };
            const visibility = { visibilityBuild: () => true, setValue: vi.fn(), visibilityBuild$: of(true) };
            const name = { getName: () => 'My build', setValue: vi.fn(), name$: of('My build') };
            const historics = { getValue: () => ['1,2'], setValue: vi.fn(), applyHistoric: vi.fn(), historics$: of([]) };
            const stats = { getCurrentStatistics: () => ({ maitrises: 123 }) };
            const remote = {
                getStatisticsByBuildId: vi.fn(() => of({ id: 'stats-id' })),
                getBuildById: vi.fn((_id: string) => of<Build | null>(null)),
                createEmptyBuild: vi.fn(() => of<Build | null>({ id: 'new', token, nameBuild: 'New' })),
                createEmptyStatistics: vi.fn(() => of({ id: 'new-stats' })),
                createBuild: vi.fn((_build: Build) => of<Build | null>({ id: 'copy', token })),
                updateBuild: vi.fn(() => of(undefined)),
                updateOrCreateStatistics: vi.fn(() => of(undefined))
            };
            const navigate = vi.fn();
            let service: SaveBuildService;

            beforeEach(() => {
                vi.clearAllMocks();
                TestBed.configureTestingModule({
                    providers: [
                        { provide: LocalStorageService, useValue: storage },
                        { provide: LevelFormService, useValue: level },
                        { provide: ItemChooseService, useValue: items },
                        { provide: ClasseFormService, useValue: classe },
                        { provide: CodeAptitudesService, useValue: aptitudes },
                        { provide: AptitudesManualFormService, useValue: manual },
                        { provide: SortFormService, useValue: sorts },
                        { provide: ChasseFormService, useValue: chasse },
                        { provide: ElementSelectorService, useValue: elements },
                        { provide: SupabaseService, useValue: remote },
                        { provide: Router, useValue: { navigate } },
                        { provide: RecapStatsService, useValue: stats },
                        { provide: VisibilityBuildFormService, useValue: visibility },
                        { provide: NameBuildFormService, useValue: name },
                        { provide: ItemHistoricsService, useValue: historics }
                    ]
                });
                service = TestBed.inject(SaveBuildService);
            });

            it('loads all build sections, ownership and navigation', async () => {
                const build: Build = {
                    id: 'build-1', token, nameBuild: 'Saved', level: 125, classe: ClassIdEnum.Cra,
                    aptitudes: '1:3', aptitudesManual: 'manual-code', sorts: 'deck', enchantement: 'ench',
                    elementSelector: 'M|1:2', historics: ['old'], itemsId: '4,5', hide: true
                };
                service.loadBuild(build);
                expect(level.setValue).toHaveBeenCalledWith(125);
                expect(elements.decodeAndApplyFromBuild).toHaveBeenCalledWith('M|1:2');
                expect(classe.setValue).toHaveBeenCalledWith(ClassIdEnum.Cra);
                expect(aptitudes.saveCode).toHaveBeenCalledWith('1:3');
                expect(manual.decodeAndSaveCodeBuild).toHaveBeenCalledWith('manual-code');
                expect(sorts.decodeAndSaveCodeBuild).toHaveBeenCalledWith('deck');
                expect(chasse.decodeAndSaveCodeBuild).toHaveBeenCalledWith('ench');
                expect(visibility.setValue).toHaveBeenCalledWith(false);
                expect(historics.setValue).toHaveBeenCalledWith({ historics: ['old'] });
                expect(historics.applyHistoric).toHaveBeenCalledWith('4,5');
                expect(navigate).toHaveBeenCalledWith(['/', 'build-1', 'recapitulatif']);
                expect(await firstValueFrom(service.buildReadonly$)).toBe(false);
                expect(await firstValueFrom(service.buildLoading$)).toBe(false);
                service.loadBuild({ id: 'foreign', token: 'other' });
                expect(await firstValueFrom(service.buildReadonly$)).toBe(true);
            });

            it('preserves Zenith codes, enforces ownership and removes empty builds', async () => {
                service.addBuildToLocalStorage({ id: '1', token, itemsId: '4', codeZenith: 'zen' });
                service.addBuildToLocalStorage({ id: '1', token, itemsId: '5' });
                expect(await firstValueFrom(service.buildList$)).toEqual([{ id: '1', token, itemsId: '5', codeZenith: 'zen' }]);
                service.addBuildToLocalStorage({ id: '2', token: 'other', itemsId: '6' });
                expect(await firstValueFrom(service.buildList$)).toHaveLength(1);
                service.addBuildToLocalStorage({ id: '1', token, itemsId: '' });
                expect(await firstValueFrom(service.buildList$)).toEqual([]);
            });

            it('limits stored builds to the 50 most recent', async () => {
                for (let i = 0; i < 51; i++) {
                    service.addBuildToLocalStorage({ id: String(i), token, itemsId: String(i + 1) });
                }
                const builds = await firstValueFrom(service.buildList$);
                expect(builds).toHaveLength(50);
                expect(builds[0].id).toBe('50');
                expect(builds.some(build => build.id === '0')).toBe(false);
            });

            it('creates a build and initializes its statistics', () => {
                service.createAndNavigate();
                expect(remote.createEmptyBuild).toHaveBeenCalledOnce();
                expect(remote.createEmptyStatistics).toHaveBeenCalledWith('new');
                expect(navigate).toHaveBeenCalledWith(['/', 'new', 'recapitulatif']);
            });

            it('loads an existing build only once while a request is pending', () => {
                const pending = new Subject<Build | null>();
                remote.getBuildById.mockReturnValueOnce(pending);
                service.createBuildIfNotExistsElseLoadIt('first');
                service.createBuildIfNotExistsElseLoadIt('second');
                expect(remote.getBuildById).toHaveBeenCalledOnce();
                pending.next({ id: 'first', token });
                pending.complete();
                expect(remote.getStatisticsByBuildId).toHaveBeenCalledWith('first');
            });

            it('debounces autosave and does not overwrite another owner’s build', async () => {
                vi.useFakeTimers();
                try {
                    service.loadBuild({ id: 'own', token });
                    service.listenBuildChanges();
                    await vi.advanceTimersByTimeAsync(500);
                    expect(remote.updateBuild).toHaveBeenCalledWith(expect.objectContaining({
                        id: 'own', itemsId: '1,2', level: 200, nameBuild: 'My build', elementSelector: 'elements'
                    }));
                    expect(remote.updateOrCreateStatistics).toHaveBeenCalledWith(expect.objectContaining({ buildId: 'own', token }));
                    remote.updateBuild.mockClear();
                    service.loadBuild({ id: 'foreign', token: 'other' });
                    await vi.advanceTimersByTimeAsync(500);
                    expect(remote.updateBuild).not.toHaveBeenCalled();
                } finally {
                    vi.useRealTimers();
                }
            });
        });
