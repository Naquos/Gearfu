import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { FilterSidebarService } from '../../../services/form-signal/filterSidebarService';
import { ListItemRouterComponent } from './list-item-router.component';

describe('ListItemRouterComponent', () => {
  let component: ListItemRouterComponent;
  let fixture: ComponentFixture<ListItemRouterComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ListItemRouterComponent],
      providers: [
        { provide: FilterSidebarService, useValue: { open$: of(true), setValue: () => undefined } },
      ],
    })
    .compileComponents();

    fixture = TestBed.createComponent(ListItemRouterComponent);
    component = fixture.componentInstance;
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
