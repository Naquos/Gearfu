import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl } from '@angular/forms';
import { SearchListComponent } from './search-list.component';

describe('SearchListComponent', () => {
  let component: SearchListComponent<string>;
  let fixture: ComponentFixture<SearchListComponent<string>>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SearchListComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(SearchListComponent<string>);
    fixture.componentRef.setInput('control', new FormControl('', { nonNullable: true }));
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
