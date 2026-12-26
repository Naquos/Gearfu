import { TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { TranslateService } from '@ngx-translate/core';
import { IdActionsEnum } from '../../models/enum/idActionsEnum';
import { AnkamaCdnFacade } from '../../services/ankama-cdn/ankamaCdnFacade';
import { ActionService } from '../../services/data/actionService';
import { LevelFormService } from '../../services/form-signal/levelFormService';
import { ActionsPipe } from './actions.pipe';

describe('ActionsPipe', () => {
  const definitions = signal([{
    definition: { id: IdActionsEnum.PA, effect: '' },
    description: { fr: '[#1] PA', en: '[#1] AP', es: '', pt: '' }
  }]);

  beforeEach(() => {
    definitions.set([{
      definition: { id: IdActionsEnum.PA, effect: '' },
      description: { fr: '[#1] PA', en: '[#1] AP', es: '', pt: '' }
    }]);
    TestBed.configureTestingModule({
      providers: [
        { provide: AnkamaCdnFacade, useValue: { actions: definitions } },
        { provide: LevelFormService, useValue: { currentValue: signal('200') } },
        { provide: ActionService, useValue: { isAMalus: (id: number) => id === IdActionsEnum.PERTE_ARMURE_DONNEE_RECUE } }
      ]
    });
    TestBed.inject(TranslateService).use('fr');
  });

  it('renders the localized action with its parameter', () => {
    const pipe = TestBed.runInInjectionContext(() => new ActionsPipe());
    expect(pipe.transform({ id: 1, actionId: IdActionsEnum.PA, params: [3] })).toBe('3 PA');
    TestBed.inject(TranslateService).use('en');
    expect(pipe.transform({ id: 1, actionId: IdActionsEnum.PA, params: [3] })).toBe('3 AP');
  });

  it('renders no description while action data is not loaded', () => {
    definitions.set([]);
    const pipe = TestBed.runInInjectionContext(() => new ActionsPipe());
    expect(pipe.transform({ id: 1, actionId: IdActionsEnum.PA, params: [3] })).toBe('');
  });

  it('renders level-dependent mastery using the current level', () => {
    const pipe = TestBed.runInInjectionContext(() => new ActionsPipe());
    expect(pipe.transform({ id: 1, actionId: IdActionsEnum.MAITRISE_PAR_LEVEL, params: [] }))
      .toContain('(200)');
  });
});
