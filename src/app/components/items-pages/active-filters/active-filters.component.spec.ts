import { TestBed } from '@angular/core/testing';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import en from '../../../../../public/i18n/en.json';
import es from '../../../../../public/i18n/es.json';
import fr from '../../../../../public/i18n/fr.json';
import pt from '../../../../../public/i18n/pt.json';
import { LocalStorageService } from '../../../services/data/localStorageService';
import { DisplayFavorisFormService } from '../../../services/form-signal/displayFavorisFormService';
import { ItemLevelFormService } from '../../../services/form-signal/itemLevelFormService';
import { ItemTypeFormServices } from '../../../services/form-signal/itemTypeFormServices';
import { MaitrisesFormService } from '../../../services/form-signal/maitrisesFormService';
import { MajorPresentForm, MajorPresentFormService } from '../../../services/form-signal/majorPresentFormService';
import { ModifierMecanismFormService } from '../../../services/form-signal/modifierElemMaitrisesFormService';
import { ObtentionFormService } from '../../../services/form-signal/obtentionFormService';
import { OnlyNoElemFormService } from '../../../services/form-signal/onlyNoElemFormService';
import { OnlyNoSecondaryFormService } from '../../../services/form-signal/onlyNoSecondaryFormService';
import { ResetFormService } from '../../../services/resetFormService';
import { SearchItemNameSignalFormService } from '../../../services/form-signal/searchItemNameSignalFormService';
import { RareteItemFormServices } from '../../../services/form-signal/rareteItemFormService';
import { ResistancesFormService } from '../../../services/form-signal/resistancesFormService';
import { ItemTypeEnum } from '../../../models/enum/itemTypeEnum';
import { ActiveFiltersComponent } from './active-filters.component';

describe('ActiveFiltersComponent', () => {
    const filters: [
        keyof MajorPresentForm,
        keyof typeof fr['major-present']
    ][] = [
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
            expect(majorForm.CRITIQUE().value()).toBe(false);
            expect(majorForm.PERTE_CRITIQUE().value()).toBe(true);
            expect(fixture.nativeElement.querySelectorAll('button.chip').length).toBe(filters.length - 1);
        });
    }

    it('affiche et permet de retirer les autres filtres actifs', async () => {
        const translate = TestBed.inject(TranslateService);
        translate.setTranslation('fr', fr);
        translate.use('fr');
        const searchForm = TestBed.inject(SearchItemNameSignalFormService).form;
        const favoritesForm = TestBed.inject(DisplayFavorisFormService).form;
        const obtentionForm = TestBed.inject(ObtentionFormService).form;
        const onlyNoElemService = TestBed.inject(OnlyNoElemFormService);
        const onlyNoSecondaryService = TestBed.inject(OnlyNoSecondaryFormService);
        const modifierMecanismService = TestBed.inject(ModifierMecanismFormService);

        searchForm.search().value.set('Amulette test');
        favoritesForm.display().value.set(true);
        obtentionForm.CRAFTABLE().value.set(false);
        onlyNoElemService.setValue(true);
        onlyNoSecondaryService.setValue(true);
        modifierMecanismService.setValue(['CHAOS']);

        const fixture = TestBed.createComponent(ActiveFiltersComponent);
        fixture.detectChanges();
        await fixture.whenStable();
        const chips = Array.from(fixture.nativeElement.querySelectorAll('button.chip')) as HTMLButtonElement[];
        const findChip = (text: string) => chips.find(chip => chip.textContent?.includes(text));

        expect(chips.length).toBe(6);
        expect(findChip('Amulette test')).toBeDefined();
        expect(findChip('Afficher uniquement les items favoris')).toBeDefined();
        expect(findChip('Pouvant être crafté')).toBeDefined();
        expect(findChip('Prendre en compte exclusivement les items sans aucune maitrise élémentaire')).toBeDefined();
        expect(findChip('Prendre en compte exclusivement les items sans aucune maitrises secondaires')).toBeDefined();
        expect(findChip('Chaos')).toBeDefined();

        findChip('Amulette test')?.click();
        findChip('Afficher uniquement les items favoris')?.click();
        findChip('Pouvant être crafté')?.click();
        findChip('Prendre en compte exclusivement les items sans aucune maitrise élémentaire')?.click();
        findChip('Prendre en compte exclusivement les items sans aucune maitrises secondaires')?.click();
        findChip('Chaos')?.click();
        fixture.detectChanges();

        expect(searchForm.search().value()).toBe('');
        expect(favoritesForm.display().value()).toBe(false);
        expect(obtentionForm.CRAFTABLE().value()).toBe(true);
        expect(onlyNoElemService.currentValue()).toBe(false);
        expect(onlyNoSecondaryService.currentValue()).toBe(false);
        expect(modifierMecanismService.selectedValues()).toEqual([]);
        expect(fixture.nativeElement.querySelectorAll('button.chip').length).toBe(0);
    });

    it('réinitialise aussi le filtre des favoris avec tous les filtres', () => {
        const favoritesForm = TestBed.inject(DisplayFavorisFormService).form;
        favoritesForm.display().value.set(true);

        TestBed.inject(ResetFormService).resetAllForms();

        expect(favoritesForm.display().value()).toBe(false);
    });

    it('ne récapitule pas les types mais retire les autres familles de filtres indépendamment', async () => {
        const type = TestBed.inject(ItemTypeFormServices);
        const rarity = TestBed.inject(RareteItemFormServices).form;
        const masteries = TestBed.inject(MaitrisesFormService).form;
        const resistances = TestBed.inject(ResistancesFormService).form;
        const level = TestBed.inject(ItemLevelFormService).form;
        type.setItemType(ItemTypeEnum.CASQUE);
        const fixture = TestBed.createComponent(ActiveFiltersComponent);
        fixture.detectChanges();
        expect(fixture.nativeElement.querySelectorAll('button.chip').length).toBe(0);

        rarity.rare().value.set(true);
        masteries.feu().value.set(true);
        resistances.eau().value.set(true);
        level.levelMin().value.set('100');
        level.levelMax().value.set('150');
        fixture.detectChanges();
        await fixture.whenStable();
        const chips: NodeListOf<HTMLButtonElement> = fixture.nativeElement.querySelectorAll('button.chip');
        expect(chips.length).toBe(4);
        chips.forEach(chip => chip.click());
        fixture.detectChanges();
        expect(rarity.rare().value()).toBe(false);
        expect(masteries.feu().value()).toBe(false);
        expect(resistances.eau().value()).toBe(false);
        expect(level.levelMin().value()).toBe('0');
        expect(level.levelMax().value()).toBe('245');
        expect(type.form.casque().value()).toBe(true);
    });
});
