import { TestBed } from '@angular/core/testing';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import en from '../../../../../public/i18n/en.json';
import es from '../../../../../public/i18n/es.json';
import fr from '../../../../../public/i18n/fr.json';
import pt from '../../../../../public/i18n/pt.json';
import { LocalStorageService } from '../../../services/data/localStorageService';
import { MajorPresentForm, MajorPresentFormService } from '../../../services/form-signal/majorPresentFormService';
import { ResetFormService } from '../../../services/resetFormService';
import { ActiveFiltersComponent } from './active-filters.component';

describe('ActiveFiltersComponent', () => {
  const filters: [keyof MajorPresentForm, keyof typeof fr['major-present']][] = [
    ['PA', 'PA'],
    ['ARMURE_DONNEE', 'armure-donnee'],
    ['ARMURE_RECUE', 'armure-recue'],
    ['CRITIQUE', 'critique'],
    ['PARADE', 'parade'],
    ['RESISTANCE_DOS', 'resistance-dos'],
    ['RESISTANCE_CRITIQUE', 'resistance-critique'],
    ['TACLE', 'tacle'],
    ['ESQUIVE', 'esquive'],
    ['PERTE_CRITIQUE', 'PERTE_CRITIQUE'],
  ];

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ActiveFiltersComponent, TranslateModule.forRoot()],
      providers: [
        { provide: LocalStorageService, useValue: { getItem: () => null, setItem: () => undefined } },
        { provide: ResetFormService, useValue: {} },
      ],
    }).compileComponents();
  });

  for (const [language, translations] of Object.entries({ fr, en, es, pt })) {
    it(`affiche les traductions des filtres majeurs en ${language}`, async () => {
      const translate = TestBed.inject(TranslateService);
      translate.setTranslation(language, translations);
      translate.use(language);
      const majorForm = TestBed.inject(MajorPresentFormService).form;
      for (const [field] of filters) {
        majorForm[field]().value.set(true);
      }

      const fixture = TestBed.createComponent(ActiveFiltersComponent);
      fixture.detectChanges();
      await fixture.whenStable();
      const chips = Array.from(fixture.nativeElement.querySelectorAll('button.chip')) as HTMLButtonElement[];

      expect(chips.length).toBe(filters.length);
      filters.forEach(([, label], index) => {
        expect(chips[index].textContent).toContain(translations['major-present'][label]);
        expect(chips[index].textContent).not.toContain(`major-present.${label}`);
      });

      chips[3].click();
      fixture.detectChanges();
      await fixture.whenStable();
      expect(majorForm.CRITIQUE().value()).toBeFalse();
      expect(majorForm.PERTE_CRITIQUE().value()).toBeTrue();
      expect(fixture.nativeElement.querySelectorAll('button.chip').length).toBe(filters.length - 1);
    });
  }
});
