import { ComponentFixture, TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { form } from '@angular/forms/signals';
import { IdActionsEnum } from '../../../models/enum/idActionsEnum';

import { InputResumeAptitudesComponent } from './input-resume-aptitudes.component';

describe('InputResumeAptitudesComponent', () => {
  let component: InputResumeAptitudesComponent;
  let fixture: ComponentFixture<InputResumeAptitudesComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [InputResumeAptitudesComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(InputResumeAptitudesComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('idActionEnum', IdActionsEnum.PA);
    fixture.componentRef.setInput('label', 'PA');
    fixture.componentRef.setInput('fieldControl', TestBed.runInInjectionContext(() => form(signal(0))));
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
