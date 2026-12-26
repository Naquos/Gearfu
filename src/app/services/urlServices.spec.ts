import type { MockedObject } from "vitest";
import { PLATFORM_ID } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router } from '@angular/router';
import { firstValueFrom, of } from 'rxjs';
import { KeyEnum } from '../models/enum/keyEnum';
import { LocalStorageService } from './data/localStorageService';
import { UrlServices } from './urlServices';

describe('UrlServices', () => {
    let originalUrl: string;
    let storage: MockedObject<Pick<LocalStorageService, 'getItem'>>;

    beforeEach(() => {
        originalUrl = window.location.pathname + window.location.search + window.location.hash;
        window.history.replaceState(null, '', window.location.pathname);
        vi.spyOn(window, 'addEventListener').mockReturnValue(undefined);
        storage = {
            getItem: vi.fn().mockName("LocalStorageService.getItem")
        };
        storage.getItem.mockReturnValue(null);
        TestBed.configureTestingModule({
            providers: [
                { provide: LocalStorageService, useValue: storage },
                { provide: ActivatedRoute, useValue: { fragment: of(null) } },
                { provide: Router, useValue: {} }
            ]
        });
    });

    afterEach(() => {
        window.history.replaceState(null, '', originalUrl);
    });

    it('reads build parameters from the hash and prefers item ids to storage', async () => {
        window.history.replaceState(null, '', `${window.location.pathname}#itemsId=1%2C2&level=230&sorts=123`);
        storage.getItem.mockReturnValue('99');
        const service = TestBed.inject(UrlServices);
        expect(await firstValueFrom(service.itemsId$)).toBe('1,2');
        expect(service.getLevelFromUrl()).toBe(230);
        expect(service.getSortsFromUrl()).toBe('123');
    });

    it('falls back to stored item ids when the hash contains none', async () => {
        storage.getItem.mockReturnValue('12,34');
        const service = TestBed.inject(UrlServices);
        expect(await firstValueFrom(service.itemsId$)).toBe('12,34');
        expect(storage.getItem).toHaveBeenCalledWith(KeyEnum.KEY_BUILD);
    });

    it('round-trips long compressed sort data and retains other parameters', () => {
        const service = TestBed.inject(UrlServices);
        const sorts = '10,20,30,40,'.repeat(30);
        service.setLevelInUrl(230);
        service.setItemsIdInUrl('1,2');
        service.setSortsInUrl(sorts);
        const params = new URLSearchParams(window.location.hash.substring(1));
        expect(params.get('level')).toBe('230');
        expect(params.get('itemsId')).toBe('1,2');
        expect(params.get('c')).toBe('1');
        expect(service.getSortsFromUrl()).toBe(sorts);
    });

    it('does not update the browser URL when running on the server', () => {
        TestBed.overrideProvider(PLATFORM_ID, { useValue: 'server' });
        const service = TestBed.inject(UrlServices);
        service.setItemsIdInUrl('1');
        service.setLevelInUrl(200);
        service.setAptitudesInUrl('test');
        expect(window.location.hash).toBe('');
    });
});
