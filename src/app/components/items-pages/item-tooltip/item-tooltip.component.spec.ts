import { ComponentFixture, TestBed } from '@angular/core/testing';
import { createTestItem } from '../../../../test-fixtures';

import { ItemTooltipComponent } from './item-tooltip.component';

describe('ItemTooltipComponent', () => {
  let component: ItemTooltipComponent;
  let fixture: ComponentFixture<ItemTooltipComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ItemTooltipComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(ItemTooltipComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('item', createTestItem());
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
