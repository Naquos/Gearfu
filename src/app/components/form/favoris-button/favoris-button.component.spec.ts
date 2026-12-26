import { ComponentFixture, TestBed } from '@angular/core/testing';
import { createTestItem, createTestSublimation } from '../../../../test-fixtures';
import { LocalStorageService } from '../../../services/data/localStorageService';
import { ItemFavorisFormService } from '../../../services/form-signal/itemFavorisFormService';
import { SublimationFavorisFormService } from '../../../services/form-signal/SublimationFavorisFormService';

import { FavorisButtonComponent } from './favoris-button.component';

describe('FavorisButtonComponent', () => {
    let component: FavorisButtonComponent;
    let fixture: ComponentFixture<FavorisButtonComponent>;

    beforeEach(async () => {
        await TestBed.configureTestingModule({
            imports: [FavorisButtonComponent],
            providers: [{ provide: LocalStorageService, useValue: { getItem: () => null, setItem: () => undefined } }]
        })
            .compileComponents();

        fixture = TestBed.createComponent(FavorisButtonComponent);
        component = fixture.componentInstance;
        fixture.componentRef.setInput('item', createTestItem());
        fixture.detectChanges();
    });

    it('should create', () => {
        expect(component).toBeTruthy();
    });

    it('toggles item favorites without changing sublimation favorites', () => {
        const items = TestBed.inject(ItemFavorisFormService);
        const sublimations = TestBed.inject(SublimationFavorisFormService);
        const checkbox: HTMLInputElement = fixture.nativeElement.querySelector('input[type=checkbox]');
        checkbox.click();
        fixture.detectChanges();
        expect(items.hasItem(1)).toBe(true);
        expect(sublimations.currentValue()).toEqual([]);
        checkbox.click();
        fixture.detectChanges();
        expect(items.hasItem(1)).toBe(false);
    });

    it('reflects and toggles existing sublimation favorites', () => {
        const items = TestBed.inject(ItemFavorisFormService);
        const sublimations = TestBed.inject(SublimationFavorisFormService);
        sublimations.addItem(2);
        fixture.componentRef.setInput('item', createTestSublimation());
        fixture.detectChanges();
        const checkbox: HTMLInputElement = fixture.nativeElement.querySelector('input[type=checkbox]');
        expect(checkbox.checked).toBe(true);
        checkbox.click();
        fixture.detectChanges();
        expect(sublimations.hasItem(2)).toBe(false);
        expect(items.currentValue()).toEqual([]);
    });
});
