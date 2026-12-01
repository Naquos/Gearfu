import { OverlayContainer } from '@angular/cdk/overlay';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { form } from '@angular/forms/signals';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { of } from 'rxjs';
import { Item } from '../../../models/data/item';
import { ItemTypeDefinitionEnum } from '../../../models/enum/itemTypeDefinitionEnum';
import { RarityItemEnum } from '../../../models/enum/rarityItemEnum';
import { ItemsService } from '../../../services/data/itemsService';
import { SearchItemNameSignalFormService } from '../../../services/form-signal/searchItemNameSignalFormService';
import { SearchItemNameComponent } from './search-item-name.component';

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
            setFilter: jasmine.createSpy('setFilter'),
            setDefaultValue: jasmine.createSpy('setDefaultValue')
          })
        }
      ]
    }).compileComponents();
    TestBed.inject(TranslateService).use('fr');

    const previousTheme = document.documentElement.getAttribute('data-theme');
    document.documentElement.setAttribute('data-theme', 'dark');
    try {
      const fixture = TestBed.createComponent(SearchItemNameComponent);
      await fixture.whenStable();
      fixture.nativeElement.querySelector('input').focus();
      await fixture.whenStable();

      const options = TestBed.inject(OverlayContainer).getContainerElement().querySelectorAll('mat-option');
      expect(options.length).toBe(2);
      const coloredLabel = options[0].querySelector('div > span') as HTMLElement;
      const uncoloredLabel = options[1].querySelector('div > span') as HTMLElement;
      expect(getComputedStyle(coloredLabel).color).toBe('rgb(0, 0, 0)');
      expect(getComputedStyle(uncoloredLabel).color).toBe('rgb(255, 255, 255)');
    } finally {
      if (previousTheme === null) {
        document.documentElement.removeAttribute('data-theme');
      } else {
        document.documentElement.setAttribute('data-theme', previousTheme);
      }
    }
  });
});
