import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BehaviorSubject } from 'rxjs';
import { ClassIdEnum } from '../../models/enum/classIdEnum';
import { LocalStorageService } from '../data/localStorageService';
import { SortService } from '../data/sortService';
import { ClasseFormService } from './classeFormService';
import { LevelFormService } from './levelFormService';
import { SortFormService } from './sortFormService';

describe('SortFormService', () => {
  let service: SortFormService;
  let classes: BehaviorSubject<ClassIdEnum>;
  let level: number;

  beforeEach(() => {
    classes = new BehaviorSubject<ClassIdEnum>(ClassIdEnum.Iop);
    level = 100;
    TestBed.configureTestingModule({
      providers: [
        { provide: LocalStorageService, useValue: { getItem: () => null, setItem: vi.fn() } },
        { provide: ClasseFormService, useValue: { classe$: classes.asObservable(), currentValue: signal(ClassIdEnum.Iop) } },
        { provide: LevelFormService, useValue: { getValue: () => level } },
        { provide: SortService, useValue: {
          getDescriptionSortActifByGfxId: (id: number) => id === 1 || id === 2 ? { levelUnlock: 10 } : undefined,
          getDescriptionSortElementaireByGfxId: () => undefined,
          getDescriptionSortPassifByGfxId: (id: number) => id === 3 ? { levelUnlock: 30 } : undefined
        } }
      ]
    });
    service = TestBed.inject(SortFormService);
    TestBed.tick();
  });

  it('adds, moves and removes spells while preventing duplicates', () => {
    service.addSortNeutre(1);
    TestBed.tick();
    service.addSortNeutre(1);
    TestBed.tick();
    expect(service.form.sortNeutres().value().filter(id => id === 1)).toHaveLength(1);
    service.addSortNeutre(2);
    TestBed.tick();
    service.swapSortNeutre(0, 1);
    TestBed.tick();
    expect(service.form.sortNeutres().value().slice(0, 2)).toEqual([2, 1]);
    service.removeSortNeutreAt(1);
    TestBed.tick();
    expect(service.form.sortNeutres().value().slice(0, 2)).toEqual([2, 0]);
  });

  it('respects spell and slot level requirements for active and passive spells', () => {
    level = 20;
    service.addSortPassif(3);
    service.addSortNeutreAt(11, 1);
    TestBed.tick();
    expect(service.form.sortPassifs().value()).toEqual(SortFormService.DEFAULT_SORT_PASSIF);
    expect(service.form.sortNeutres().value()[11]).toBe(0);
    level = 100;
    service.addSortPassifAt(0, 3);
    TestBed.tick();
    expect(service.form.sortPassifs().value()[0]).toBe(3);
    service.removeSortPassif(3);
    TestBed.tick();
    expect(service.form.sortPassifs().value()[0]).toBe(0);
  });

  it('round-trips deck codes and resets when the class changes', () => {
    const code = [...Array(12).fill(0), 3, 0, 0, 0, 0, 0].join('-');
    service.decodeAndSaveCodeBuild(code);
    TestBed.tick();
    expect(service.getCodeBuild()).toBe(code);
    expect(service.getSortPassifs()[0]).toBe(3);
    classes.next(ClassIdEnum.Feca);
    TestBed.tick();
    expect(service.getSortPassifs()).toEqual(SortFormService.DEFAULT_SORT_PASSIF);
  });
});
