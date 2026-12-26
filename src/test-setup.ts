import { TestBed } from '@angular/core/testing';
import { provideZoneChangeDetection } from '@angular/core';
import { TranslateModule } from '@ngx-translate/core';

beforeEach(() => {
  TestBed.configureTestingModule({
    imports: [TranslateModule.forRoot()],
    providers: [provideZoneChangeDetection()],
  });
});
