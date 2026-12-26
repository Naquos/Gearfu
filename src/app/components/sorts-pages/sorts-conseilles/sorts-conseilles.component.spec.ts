import { Component, input } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BehaviorSubject, of } from 'rxjs';
import { ClassIdEnum } from '../../../models/enum/classIdEnum';
import { SortService } from '../../../services/data/sortService';
import { ClasseFormService } from '../../../services/form-signal/classeFormService';
import { SupabaseService } from '../../../services/supabase/supabaseService';
import { SortImageComponent } from '../sort-image/sort-image.component';
import { SortsConseillesComponent } from './sorts-conseilles.component';

@Component({ selector: 'app-sort-image', template: '{{ typeSort() }} {{ sort().gfxId }}' })
class SortImageStub {
  sort = input.required<{ gfxId: number }>();
  typeSort = input.required<'NEUTRE' | 'PASSIF'>();
}

describe('SortsConseillesComponent', () => {
  it('counts unique spells per deck, ignores invalid decks and updates on class changes', async () => {
    const classes = new BehaviorSubject<ClassIdEnum>(ClassIdEnum.Iop);
    const deck1 = [...Array.from({ length: 12 }, (_, i) => String(i + 1)), '21', '22', '0', '0', '0', '0'].join('-');
    const deck2 = ['1', '1', '99', ...Array(9).fill('0'), '21', '21', '0', '0', '0', '0'].join('-');
    TestBed.configureTestingModule({
      imports: [SortsConseillesComponent],
      providers: [
        { provide: ClasseFormService, useValue: { classe$: classes } },
        { provide: SupabaseService, useValue: { getSortsConseillees: (id: ClassIdEnum) => of(id === ClassIdEnum.Iop ? [deck1, deck2, 'invalid'] : []) } },
        { provide: SortService, useValue: {
          getDescriptionSortNeutreByGfxId: (id: number) => id <= 12 ? { gfxId: id } : undefined,
          getDescriptionSortPassifByGfxId: (id: number) => id === 21 || id === 22 ? { gfxId: id } : undefined
        } }
      ]
    }).overrideComponent(SortsConseillesComponent, {
      remove: { imports: [SortImageComponent] },
      add: { imports: [SortImageStub] }
    });
    const fixture = TestBed.createComponent(SortsConseillesComponent);
    fixture.autoDetectChanges();
    await fixture.whenStable();
    const rows = () => Array.from(fixture.nativeElement.querySelectorAll('.sort-conseille')) as HTMLElement[];
    expect(rows()).toHaveLength(14);
    expect(rows()[0].textContent?.trim().replace(/\s+/g, ' ')).toBe('NEUTRE 1 67%');
    expect(rows()[12].textContent?.trim().replace(/\s+/g, ' ')).toBe('PASSIF 21 67%');
    expect(rows()[13].textContent?.trim().replace(/\s+/g, ' ')).toBe('PASSIF 22 33%');
    classes.next(ClassIdEnum.Cra);
    await fixture.whenStable();
    expect(rows()).toHaveLength(0);
  });
});
