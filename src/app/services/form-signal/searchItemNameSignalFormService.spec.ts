import { TestBed } from '@angular/core/testing';
import { createTestItem } from '../../../test-fixtures';
import { ItemTypeEnum } from '../../models/enum/itemTypeEnum';
import { LocalStorageService } from '../data/localStorageService';
import { ItemLevelFormService } from './itemLevelFormService';
import { ItemTypeFormServices } from './itemTypeFormServices';
import { MajorPresentFormService } from './majorPresentFormService';
import { RareteItemFormServices } from './rareteItemFormService';
import { SearchItemNameSignalFormService } from './searchItemNameSignalFormService';

describe('SearchItemNameSignalFormService', () => {
    beforeEach(() => {
        TestBed.configureTestingModule({
            providers: [{ provide: LocalStorageService, useValue: { getItem: () => null, setItem: () => undefined } }]
        });
    });

    it('resets conflicting filters and selects the item type and level bracket', () => {
        const service = TestBed.inject(SearchItemNameSignalFormService);
        const types = TestBed.inject(ItemTypeFormServices);
        const levels = TestBed.inject(ItemLevelFormService);
        const rarity = TestBed.inject(RareteItemFormServices);
        const major = TestBed.inject(MajorPresentFormService);
        const resetRarity = vi.spyOn(rarity, 'setDefaultValue');
        const resetMajor = vi.spyOn(major, 'setDefaultValue');
        const setType = vi.spyOn(types, 'setItemType');
        const item = createTestItem();
        item.level = 21;
        service.setFilter(item);
        expect(resetRarity).toHaveBeenCalled();
        expect(resetMajor).toHaveBeenCalled();
        expect(setType).toHaveBeenCalledWith(ItemTypeEnum.CASQUE);
        expect(levels.form.levelMin().value()).toBe('21');
        expect(levels.form.levelMax().value()).toBe('35');
    });

    it('places low-level items in the initial bracket and handles exact boundaries', () => {
        const service = TestBed.inject(SearchItemNameSignalFormService);
        const levels = TestBed.inject(ItemLevelFormService);
        const item = createTestItem();
        for (const [level, min, max] of [
            [20, '0', '20'], [35, '21', '35'], [36, '36', '50']
        ] as const) {
            item.level = level;
            service.setFilter(item);
            expect(levels.form.levelMin().value()).toBe(min);
            expect(levels.form.levelMax().value()).toBe(max);
        }
    });
});
