import { TestBed } from '@angular/core/testing';
import { ItemTypeEnum } from '../../models/enum/itemTypeEnum';
import { ItemTypeServices } from '../data/ItemTypesServices';
import { LocalStorageService } from '../data/localStorageService';
import { ItemTypeFormServices } from './itemTypeFormServices';

describe('ItemTypeFormServices', () => {
    beforeEach(() => {
        TestBed.configureTestingModule({
            providers: [{ provide: LocalStorageService, useValue: { getItem: () => null, setItem: () => undefined } }]
        });
    });

    it('emits the definition ids for selected types and resets them', () => {
        const service = TestBed.inject(ItemTypeFormServices);
        const types = TestBed.inject(ItemTypeServices).getItemTypes();
        let selected: number[] = [];
        service.selected$.subscribe(value => selected = value);
        service.setItemType(ItemTypeEnum.CASQUE, ItemTypeEnum.ANNEAU);
        TestBed.tick();
        expect(service.form.casque().value()).toBe(true);
        expect(service.form.anneau().value()).toBe(true);
        expect(selected).toEqual([...(types.get(ItemTypeEnum.ANNEAU)?.ids ?? []), ...(types.get(ItemTypeEnum.CASQUE)?.ids ?? [])]);
        service.setDefaultValue();
        TestBed.tick();
        expect(selected).toEqual([]);
    });
});
