import type { Mock } from "vitest";
import { TestBed } from '@angular/core/testing';
import { BehaviorSubject, of } from 'rxjs';
import { TranslateService } from '@ngx-translate/core';
import { ImageService } from '../../../services/imageService';
import { ChasseFormService } from '../../../services/form-signal/chasseFormService';
import { LevelFormService } from '../../../services/form-signal/levelFormService';
import { EnchantementStateService } from '../../../services/enchantementStateService';
import { SublimationService } from '../../../services/data/sublimationService';
import { TooltipService } from '../../../services/TooltipService';
import { EnchantementChassesComponent } from './enchantement-chasses.component';

describe('EnchantementChassesComponent', () => {
    let characterLevel: BehaviorSubject<number>;
    let applyEffect: Mock;

    beforeEach(async () => {
        characterLevel = new BehaviorSubject(100);
        applyEffect = vi.fn().mockName('applyEffect');

        await TestBed.configureTestingModule({
            imports: [EnchantementChassesComponent],
            providers: [
                { provide: LevelFormService, useValue: { level$: characterLevel.asObservable() } },
                {
                    provide: ChasseFormService,
                    useValue: {
                        enchantement$: of({ chasseCombinaison: [] }),
                        coutEclatTotal$: of(0),
                        applyEffect
                    }
                },
                { provide: ImageService, useValue: {} },
                { provide: TranslateService, useValue: {} },
                { provide: SublimationService, useValue: {} },
                { provide: TooltipService, useValue: {} }
            ]
        }).overrideComponent(EnchantementChassesComponent, {
            set: {
                template: `
                    <mat-slider min="1" [max]="maxLevel" step="1">
                        <input matSliderThumb [(ngModel)]="level">
                    </mat-slider>
                `
            }
        }).compileComponents();
    });

    it('initializes the slider and applied effect from the character level', async () => {
        const fixture = TestBed.createComponent(EnchantementChassesComponent);
        fixture.autoDetectChanges();
        await fixture.whenStable();

        const slider = fixture.nativeElement.querySelector('input') as HTMLInputElement;
        expect(slider.max).toBe('6');
        expect(slider.value).toBe('6');

        const state = TestBed.inject(EnchantementStateService);
        state.chooseEffet(state.effetsDescription[0]);
        fixture.componentInstance['applyEffet'](0, 0, 230);
        expect(applyEffect).toHaveBeenCalledWith(0, 0, expect.objectContaining({ lvl: 6 }));
    });

    it('updates the selection when a saved or changed character level decreases and increases', async () => {
        characterLevel.next(230);
        const fixture = TestBed.createComponent(EnchantementChassesComponent);
        fixture.autoDetectChanges();
        await fixture.whenStable();

        const slider = fixture.nativeElement.querySelector('input') as HTMLInputElement;
        expect(slider.max).toBe('11');
        expect(slider.value).toBe('11');

        characterLevel.next(35);
        await fixture.whenStable();
        expect(slider.max).toBe('1');
        expect(slider.value).toBe('1');

        characterLevel.next(36);
        await fixture.whenStable();
        expect(slider.max).toBe('2');
        expect(slider.value).toBe('2');
    });
});
