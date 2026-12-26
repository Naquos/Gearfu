import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MalusPresentComponent } from './malus-present.component';

describe('MalusPresentComponent', () => {
  let component: MalusPresentComponent;
  let fixture: ComponentFixture<MalusPresentComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MalusPresentComponent]
    })
      .compileComponents();

    fixture = TestBed.createComponent(MalusPresentComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
