import type { MockedObject } from "vitest";
import { TestBed } from '@angular/core/testing';
import { KeyEnum } from '../../models/enum/keyEnum';
import { LocalStorageService } from '../data/localStorageService';
import { LevelFormService } from './levelFormService';

describe('LevelFormService', () => {
    let storage: MockedObject<Pick<LocalStorageService, 'getItem' | 'setItem'>>;

    beforeEach(() => {
        storage = {
            getItem: vi.fn().mockName("LocalStorageService.getItem"),
            setItem: vi.fn().mockName("LocalStorageService.setItem")
        };
        storage.getItem.mockReturnValue(null);
        TestBed.configureTestingModule({ providers: [{ provide: LocalStorageService, useValue: storage }] });
    });

    it('restores a saved level and persists subsequent changes', () => {
        storage.getItem.mockReturnValue({ level: '175' });
        const service = TestBed.inject(LevelFormService);
        TestBed.tick();
        expect(service.getValue()).toBe(175);
        service.form.level().value.set('210');
        TestBed.tick();
        expect(service.getValue()).toBe(210);
        expect(storage.setItem).toHaveBeenCalledWith(KeyEnum.KEY_LEVEL, { level: '210' });
    });

    it('accepts legacy values and falls back when the level is invalid', () => {
        const service = TestBed.inject(LevelFormService);
        service.setValue(42);
        TestBed.tick();
        expect(service.getValue()).toBe(42);
        service.setValue('not a number');
        TestBed.tick();
        expect(service.getValue()).toBe(LevelFormService.DEFAULT_VALUE);
        service.setValue(null);
        TestBed.tick();
        expect(service.form.level().value()).toBe('200');
    });
});
