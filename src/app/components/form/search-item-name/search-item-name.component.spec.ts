import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { form } from '@angular/forms/signals';
import { MatAutocompleteHarness } from '@angular/material/autocomplete/testing';
import { MatOptionHarness } from '@angular/material/core/testing';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { of } from 'rxjs';
import { Item } from '../../../models/data/item';
import { ItemTypeDefinitionEnum } from '../../../models/enum/itemTypeDefinitionEnum';
import { RarityItemEnum } from '../../../models/enum/rarityItemEnum';
import { ItemsService } from '../../../services/data/itemsService';
import { SearchItemNameSignalFormService } from '../../../services/form-signal/searchItemNameSignalFormService';
import { SearchItemNameComponent } from './search-item-name.component';

class StyledOptionHarness extends MatOptionHarness {
    getLabelColor(): Promise<string> {
        return this.locatorFor('div > span')().then(label => label.getCssValue('color'));
    }
}

describe('SearchItemNameComponent', () => {
    it('uses dark text only for rarity-colored results in dark mode', async () => {
        const item: Item = {
            id: 1, level: 230, rarity: RarityItemEnum.LEGENDAIRE,
            itemTypeId: ItemTypeDefinitionEnum.PORTE_BONHEUR, equipEffects: [],
            enchantement: { slotColorPattern: [], isEpic: false, isRelic: false },
            description: { fr: '', en: '', es: '', pt: '' },
            title: { fr: 'Porte-bonheur', en: '', es: '', pt: '' },
            idImage: 1, weightForSort: 0, weight: 0, maitrise: 0, resistance: 0,
            isCraftable: false, isElevage: false, isCroupier: false, isPvP: false,
            mobDropable: [], bossDropable: [], archiDropable: []
        };

        await TestBed.configureTestingModule({
            imports: [SearchItemNameComponent, TranslateModule.forRoot()],
            providers: [
                { provide: ItemsService, useValue: { itemsFilterByItemName$: of([item, { ...item, id: 2, rarity: RarityItemEnum.NORMAL }]) } },
                {
                    provide: SearchItemNameSignalFormService,
                    useFactory: () => ({
                        form: form(signal({ search: 'porte' })),
                        searchValue: signal('porte'),
                        setFilter: vi.fn().mockName('setFilter'),
                        setDefaultValue: vi.fn().mockName('setDefaultValue')
                    })
                }
            ]
        }).compileComponents();
        TestBed.inject(TranslateService).use('fr');

        const previousTheme = document.documentElement.getAttribute('data-theme');
        document.documentElement.setAttribute('data-theme', 'dark');
        try {
            const fixture = TestBed.createComponent(SearchItemNameComponent);
            fixture.detectChanges();
            await fixture.whenStable();
            const loader = TestbedHarnessEnvironment.loader(fixture);
            const autocomplete = await loader.getHarness(MatAutocompleteHarness);
            await autocomplete.enterText('porte');
            await fixture.whenStable();

            expect(await autocomplete.isOpen()).toBe(true);
            const options = await TestbedHarnessEnvironment.documentRootLoader(fixture)
                .getAllHarnesses(StyledOptionHarness);
            expect(options.length).toBe(2);
            await expect(options[0].getLabelColor()).resolves.toEqual('rgb(0, 0, 0)');
            await expect(options[1].getLabelColor()).resolves.toEqual('rgb(255, 255, 255)');
        }
        finally {
            if (previousTheme === null) {
                document.documentElement.removeAttribute('data-theme');
            }
            else {
                document.documentElement.setAttribute('data-theme', previousTheme);
            }
        }
    });
});
