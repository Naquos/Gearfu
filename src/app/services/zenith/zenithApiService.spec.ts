import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { IdActionsEnum as Action } from '../../models/enum/idActionsEnum';
import { ZenithApiService } from './zenithApiService';

describe('ZenithApiService', () => {
  let service: ZenithApiService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    service = TestBed.inject(ZenithApiService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it.each([
    { action: Action.MAITRISES_ELEMENTAIRES_NOMBRE_VARIABLE, expected: [Action.MAITRISES_FEU, Action.MAITRISES_EAU] },
    { action: Action.RESISTANCES_NOMBRE_VARIABLE, expected: [Action.RESISTANCES_FEU, Action.RESISTANCES_EAU] },
    { action: Action.MAITRISES_ELEMENTAIRES, expected: [Action.MAITRISES_FEU, Action.MAITRISES_EAU, Action.MAITRISES_TERRE, Action.MAITRISES_AIR] },
    { action: Action.RESISTANCES_ELEMENTAIRE, expected: [Action.RESISTANCES_FEU, Action.RESISTANCES_EAU, Action.RESISTANCES_TERRE, Action.RESISTANCES_AIR] },
    { action: Action.TACLE, expected: [Action.TACLE] }
  ])('expands statistic $action into the correct Zenith requests', async ({ action, expected }) => {
    const result = firstValueFrom(service.updateCustomStatistics(
      { id_build: 42, id_stats: action, value: 30 },
      { id: 1, actionId: action, params: [30, 0, 2] }
    ));
    const requests = http.match(request => request.url.endsWith('customstatistics/update'));
    expect(requests.map(request => request.request.body)).toEqual(
      expected.map(id => ({ id_build: 42, id_stats: id, value: 30 }))
    );
    requests.forEach(request => request.flush(null));
    await expect(result).resolves.toHaveLength(expected.length);
  });

  it('sends build and equipment requests and returns API responses', async () => {
    const creation = firstValueFrom(service.createBuild({
      flags: [], id_job: 8, is_visible: true, level: 110, name: 'Test'
    }));
    const request = http.expectOne('https://api.zenithwakfu.com/builder/api/create');
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toMatchObject({ id_job: 8, level: 110 });
    request.flush({ link: 'abc' });
    await expect(creation).resolves.toEqual({ link: 'abc' });
    const info = firstValueFrom(service.getBuildInfo('abc'));
    http.expectOne('https://api.zenithwakfu.com/builder/api/infos/build/abc').flush({ id_build: 42, link_build: 'abc' });
    await expect(info).resolves.toMatchObject({ id_build: 42 });
  });
});
