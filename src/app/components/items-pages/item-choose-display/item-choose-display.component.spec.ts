import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ItemTypeEnum } from '../../../models/enum/itemTypeEnum';

import { ItemChooseDisplayComponent } from './item-choose-display.component';

describe('ItemChooseDisplayComponent', () => {
  let component: ItemChooseDisplayComponent;
  let fixture: ComponentFixture<ItemChooseDisplayComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ItemChooseDisplayComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(ItemChooseDisplayComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('backgroundItemType', 'test.png');
    fixture.componentRef.setInput('itemType', ItemTypeEnum.CASQUE);
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
