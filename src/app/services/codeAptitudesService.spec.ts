import { TestBed } from '@angular/core/testing';
import { Subject } from 'rxjs';
import { AptitudesForm, AptitudesFormService } from './form-signal/aptitudesFormService';
import { CodeAptitudesService } from './codeAptitudesService';

describe('CodeAptitudesService', () => {
  let changes: Subject<void>;
  let form: { value: Partial<AptitudesForm> | null; setValue: (value: AptitudesForm) => void; recapStat$: Subject<void> };
  let service: CodeAptitudesService;

  beforeEach(() => {
    changes = new Subject<void>();
    form = {
      value: null,
      setValue(value) { this.value = value; changes.next(); },
      recapStat$: changes
    };
    TestBed.configureTestingModule({ providers: [{ provide: AptitudesFormService, useValue: form }] });
    service = TestBed.inject(CodeAptitudesService);
  });

  it('round-trips every supported aptitude and its point count', () => {
    const ids = [1, 16, 17, 27, 36, 23, 26, 30, 31, 18, 19, 20, 21, 37, 9, 10, 11, 12, 13, 14, 15, 34, 2, 3, 4, 5, 8, 35, 6, 38, 39];
    const code = ids.map((id, index) => `${id}:${index + 1}`).join('-');
    service.saveCode(code);
    expect(service.getCode()).toBe(code);
    expect(form.value).toMatchObject({ percentagePV: 1, tacle: 10, pa: 23, diIndirect: 31 });
  });

  it('ignores unknown codes and excludes zero and non-finite values', () => {
    service.saveCode('1:5-999:12-2:0-3:not-a-number');
    expect(service.getCode()).toBe('1:5');
    expect(form.value).toMatchObject({ percentagePV: 5, pa: 0 });
    form.value = null;
    changes.next();
    expect(service.getCode()).toBe('');
  });
});
