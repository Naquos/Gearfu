import { Component, input } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BehaviorSubject, of } from 'rxjs';
import { createTestSublimation } from '../../../../test-fixtures';
import { SublimationsDescriptions } from '../../../models/data/sublimationsDescriptions';
import { ClassIdEnum } from '../../../models/enum/classIdEnum';
import { SublimationService } from '../../../services/data/sublimationService';
import { ChasseFormService } from '../../../services/form-signal/chasseFormService';
import { ClasseFormService } from '../../../services/form-signal/classeFormService';
import { SublimationFavorisFormService } from '../../../services/form-signal/SublimationFavorisFormService';
import { SupabaseService } from '../../../services/supabase/supabaseService';
import { EnchantementSublimationsClassiquesComponent } from '../enchantement-sublimations-classiques/enchantement-sublimations-classiques.component';
import { EnchantementSublimationsEpiquesReliquesComponent } from '../enchantement-sublimations-epiques-reliques/enchantement-sublimations-epiques-reliques.component';
import { EnchantementSublimationsCommunityComponent } from './enchantement-sublimations-conseillees.component';

@Component({ selector: 'app-enchantement-sublimations-classiques', template: '{{ sublimation().id }}' })
class ClassicStub {
  sublimation = input.required<SublimationsDescriptions>();
}

@Component({ selector: 'app-enchantement-sublimations-epiques-reliques', template: '{{ sublimation().id }}' })
class EpicStub {
  sublimation = input.required<SublimationsDescriptions>();
}

describe('EnchantementSublimationsCommunityComponent', () => {
  it('counts each sublimation once per build, separates categories and resets on class change', async () => {
    const classes = new BehaviorSubject<ClassIdEnum>(ClassIdEnum.Iop);
    const lookup = new Map<number, SublimationsDescriptions>([
      [1, { ...createTestSublimation(), id: 1 }],
      [2, { ...createTestSublimation(), id: 2 }],
      [3, { ...createTestSublimation(), id: 3, isEpic: true }],
      [4, { ...createTestSublimation(), id: 4, isRelic: true }],
      [5, { ...createTestSublimation(), id: 5, isRelic: true }]
    ]);
    TestBed.configureTestingModule({
      imports: [EnchantementSublimationsCommunityComponent],
      providers: [
        { provide: ClasseFormService, useValue: { classe$: classes } },
        { provide: SupabaseService, useValue: { getSublimationsConseillees: (id: ClassIdEnum) => of(
          id === ClassIdEnum.Iop
            ? ['0_1.1|0_1.1|0_2.1|E3|R4', '0_1.1|E3|R5', '']
            : ['0_2.1']
        ) } },
        { provide: ChasseFormService, useValue: {
          getSublimationIdsByCode: ChasseFormService.prototype.getSublimationIdsByCode,
          getSublimationIdEpiqueByCode: ChasseFormService.prototype.getSublimationIdEpiqueByCode,
          getSublimationIdReliqueByCode: ChasseFormService.prototype.getSublimationIdReliqueByCode
        } },
        { provide: SublimationService, useValue: { getSublimationById: (id: number) => lookup.get(id) } },
        { provide: SublimationFavorisFormService, useValue: { ids$: of([]) } }
      ]
    }).overrideComponent(EnchantementSublimationsCommunityComponent, {
      remove: { imports: [EnchantementSublimationsClassiquesComponent, EnchantementSublimationsEpiquesReliquesComponent] },
      add: { imports: [ClassicStub, EpicStub] }
    });
    const fixture = TestBed.createComponent(EnchantementSublimationsCommunityComponent);
    fixture.autoDetectChanges();
    await fixture.whenStable();
    const rows = () => Array.from(fixture.nativeElement.querySelectorAll('.sublimation-conseillee')) as HTMLElement[];
    expect(rows().map(row => row.textContent?.trim().replace(/\s+/g, ' ')))
      .toEqual(['1 100%', '2 50%', '3 100%', '4 50%', '5 50%']);
    classes.next(ClassIdEnum.Cra);
    await fixture.whenStable();
    expect(rows().map(row => row.textContent?.trim().replace(/\s+/g, ' '))).toEqual(['2 100%']);
  });
});
