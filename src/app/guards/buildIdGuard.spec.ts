import { PLATFORM_ID } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, Router, RouterStateSnapshot } from '@angular/router';
import { buildIdGuard } from './buildIdGuard';

describe('buildIdGuard', () => {
    const route = new ActivatedRouteSnapshot();
    const state = { url: '/' } as RouterStateSnapshot;

    it('redirects browser navigation to the default build', () => {
        TestBed.configureTestingModule({ providers: [{ provide: PLATFORM_ID, useValue: 'browser' }] });
        const router = TestBed.inject(Router);
        const tree = TestBed.runInInjectionContext(() => buildIdGuard(route, state));
        expect(router.serializeUrl(tree as ReturnType<Router['createUrlTree']>)).toBe('/no-build');
    });

    it('allows server-side rendering without redirecting', () => {
        TestBed.configureTestingModule({ providers: [{ provide: PLATFORM_ID, useValue: 'server' }] });
        expect(TestBed.runInInjectionContext(() => buildIdGuard(route, state))).toBe(true);
    });
});
