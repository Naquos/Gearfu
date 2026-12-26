import { TestBed } from '@angular/core/testing';

import { ElementSelectorComponent } from './element-selector.component';
import { createTestItem } from '../../../../test-fixtures';
import { ElementSelectorEnum } from '../../../models/enum/elementSelectorEnum';
import { IdActionsEnum } from '../../../models/enum/idActionsEnum';
import { ItemTypeEnum } from '../../../models/enum/itemTypeEnum';
import { ID_MAITRISES_MODIFIABLES, ID_RESISTANCES_MODIFIABLES } from '../../../models/utils/utils';
import { ItemTypeServices } from '../../../services/data/ItemTypesServices';
import { ElementSelectorService } from '../../../services/elementSelectorService';
import { ImageService } from '../../../services/imageService';
import { ItemChooseService } from '../../../services/itemChooseService';

describe('ElementSelectorComponent interactions', () => {
    const setItem = vi.fn();
    const setElementsForItem = vi.fn();

    beforeEach(() => {
      vi.clearAllMocks();
      TestBed.configureTestingModule({
        imports: [ElementSelectorComponent],
        providers: [
          { provide: ItemTypeServices, useValue: { getItemType: () => ItemTypeEnum.CASQUE } },
          { provide: ItemChooseService, useValue: { setItem } },
          { provide: ElementSelectorService, useValue: { setElementsForItem } },
          { provide: ImageService, useValue: { getActionIdUrl: () => '' } }
        ]
      });
    });
    it.each([
      {
        selector: ElementSelectorEnum.Maitrise,
        reference: ID_MAITRISES_MODIFIABLES,
        fire: IdActionsEnum.MAITRISES_FEU, water: IdActionsEnum.MAITRISES_EAU, earth: IdActionsEnum.MAITRISES_TERRE
      },
      {
        selector: ElementSelectorEnum.Resistance,
        reference: ID_RESISTANCES_MODIFIABLES,
        fire: IdActionsEnum.RESISTANCES_FEU, water: IdActionsEnum.RESISTANCES_EAU, earth: IdActionsEnum.RESISTANCES_TERRE
      }
    ])('edits and persists the selected elements for $selector', async ({ selector, reference, fire, water, earth }) => {
      const item = createTestItem();
      item.equipEffects = [
        { id: reference, actionId: fire, params: [25] },
        { id: reference, actionId: water, params: [25] }
      ];
      const fixture = TestBed.createComponent(ElementSelectorComponent);
      fixture.componentRef.setInput('item', item);
      fixture.componentRef.setInput('selector', selector);
      fixture.autoDetectChanges();
      await fixture.whenStable();
      const controls: NodeListOf<HTMLInputElement> = fixture.nativeElement.querySelectorAll('input[type=checkbox]');
      expect(controls.length).toBe(4);
      expect([controls[0].checked, controls[1].checked, controls[2].checked, controls[3].checked]).toEqual([true, true, false, false]);

      controls[0].click();
      controls[2].click();
      await fixture.whenStable();
      expect(item.equipEffects.map(effect => effect.actionId)).toEqual(expect.arrayContaining([water, earth]));
      expect(item.equipEffects).toHaveLength(2);
      expect(setItem).toHaveBeenLastCalledWith(ItemTypeEnum.CASQUE, item, false);
      expect(setElementsForItem).toHaveBeenLastCalledWith(item.id, [water, earth], selector);
    });

    it('does not show element controls for an item without variable effects', async () => {
      const fixture = TestBed.createComponent(ElementSelectorComponent);
      fixture.componentRef.setInput('item', createTestItem());
      fixture.autoDetectChanges();
      await fixture.whenStable();
      expect(fixture.nativeElement.querySelector('input')).toBeNull();
      expect(setItem).not.toHaveBeenCalled();
    });
  });
