import { TestBed } from '@angular/core/testing';
import { TranslateService } from '@ngx-translate/core';
import { of } from 'rxjs';
import { createTestItem } from '../../../../test-fixtures';
import { IdActionsEnum as Action } from '../../../models/enum/idActionsEnum';
import { ItemTypeEnum } from '../../../models/enum/itemTypeEnum';
import { AnkamaCdnFacade } from '../../../services/ankama-cdn/ankamaCdnFacade';
import { ActionService } from '../../../services/data/actionService';
import { ItemTypeServices } from '../../../services/data/ItemTypesServices';
import { ItemsService } from '../../../services/data/itemsService';
import { StatesService } from '../../../services/data/statesService';
import { ImageService } from '../../../services/imageService';
import { ItemChooseService } from '../../../services/itemChooseService';
import { ItemTooltipComponent } from './item-tooltip.component';

describe('ItemTooltipComponent comparison', () => {
  it('compares equipped effects, expands elemental resistance and equips the displayed item', async () => {
    const current = createTestItem();
    current.title.fr = 'Nouveau casque';
    current.maitrise = 100;
    current.resistance = 40;
    current.equipEffects = [
      { id: 1, actionId: Action.TACLE, params: [20] },
      { id: 2, actionId: Action.TACLE, params: [10] },
      { id: 3, actionId: Action.RESISTANCES_ELEMENTAIRE, params: [10] },
      { id: 4, actionId: Action.PERTE_PM, params: [2] }
    ];
    const equipped = createTestItem();
    equipped.id = 2;
    equipped.title.fr = 'Ancien casque';
    equipped.maitrise = 50;
    equipped.resistance = 20;
    equipped.equipEffects = [
      { id: 1, actionId: Action.TACLE, params: [15] },
      { id: 2, actionId: Action.RESISTANCES_FEU, params: [3] },
      { id: 3, actionId: Action.PERTE_PM, params: [1] }
    ];
    const setItem = vi.fn();
    TestBed.configureTestingModule({
      imports: [ItemTooltipComponent],
      providers: [
        { provide: ItemTypeServices, useValue: { getItemType: () => ItemTypeEnum.CASQUE } },
        { provide: ItemChooseService, useValue: { getObsItem: () => of([equipped]), setItem } },
        { provide: ActionService, useValue: {
          isAMalus: (action: Action) => action === Action.PERTE_PM,
          isOpposed: () => false
        } },
        { provide: AnkamaCdnFacade, useValue: { actions: () => [] } },
        { provide: ItemsService, useValue: {} },
        { provide: StatesService, useValue: {} },
        { provide: ImageService, useValue: { getActionIdUrl: () => '', getItemUrl: () => '' } }
      ]
    });
    TestBed.inject(TranslateService).use('fr');
    const fixture = TestBed.createComponent(ItemTooltipComponent);
    fixture.componentRef.setInput('item', current);
    fixture.autoDetectChanges();
    await fixture.whenStable();
    const host: HTMLElement = fixture.nativeElement;
    expect(host.querySelectorAll('.title')).toHaveLength(2);
    expect(host.textContent).toContain('Nouveau casque');
    expect(host.textContent).toContain('Ancien casque');
    expect(host.querySelectorAll('p.green')).toHaveLength(5);
    expect(host.querySelectorAll('p.red')).toHaveLength(1);
    expect(host.querySelector('.header')?.textContent).toContain('50');
    expect(host.querySelector('.header')?.textContent).toContain('20');
    host.querySelector<HTMLElement>('.content')!.click();
    expect(setItem).toHaveBeenCalledWith(ItemTypeEnum.CASQUE, current);
  });
});
