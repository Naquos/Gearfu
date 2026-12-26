import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { MonsterDropCdn } from '../../models/wakasset/monsterDropCdn';
import { WakassetCdnFacade } from './wakassetCdnFacade';

describe('WakassetCdnFacade', () => {
  it('loads monster drops and emits them only when data is available', () => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    const facade = TestBed.inject(WakassetCdnFacade);
    const http = TestBed.inject(HttpTestingController);
    const results: MonsterDropCdn[][] = [];
    facade.monsterDrops$.subscribe(value => results.push(value));

    expect(results).toEqual([]);
    facade.load();
    const drops = [{ id: 1, drops: [{ itemId: 2, rate: 0.1 }] }];
    http.expectOne('https://vertylo.github.io/wakassets/jsons/monsterDrops.json').flush(drops);
    expect(results).toEqual([drops]);
    http.verify();
  });
});
