import { ComponentFixture, TestBed } from '@angular/core/testing';
import { createTestSublimation } from '../../../../test-fixtures';
import { TranslateService } from '@ngx-translate/core';
import { ImageService } from '../../../services/imageService';

import { DescriptionSublimationComponent } from './description-sublimation.component';

describe('DescriptionSubliComponent', () => {
    let component: DescriptionSublimationComponent;
    let fixture: ComponentFixture<DescriptionSublimationComponent>;

    beforeEach(async () => {
        await TestBed.configureTestingModule({
            imports: [DescriptionSublimationComponent]
        })
            .compileComponents();

        fixture = TestBed.createComponent(DescriptionSublimationComponent);
        component = fixture.componentInstance;
        fixture.componentRef.setInput('sublimationsDescriptions', createTestSublimation());
        fixture.detectChanges();
    });

    it('should create', () => {
        expect(component).toBeTruthy();
    });

    it('renders the localized description with level-scaled effect values', () => {
        TestBed.inject(TranslateService).use('fr');
        const sublimation = createTestSublimation();
        sublimation.description.fr = 'Bonus ${0}, puis ${0} et ${1}';
        sublimation.baseEffect = [{ baseValue: 5, pas: 3 }, { baseValue: 10, pas: -1 }];
        fixture.componentRef.setInput('sublimationsDescriptions', sublimation);
        fixture.componentRef.setInput('level', 3);
        fixture.detectChanges();

        expect(fixture.nativeElement.querySelector('.content').textContent)
            .toContain('Bonus 11, puis 11 et 8');
        expect(fixture.nativeElement.querySelector('.header img').getAttribute('src'))
            .toBe(TestBed.inject(ImageService).getItemUrl(81227111));
    });

    it('opens craft and monster links but not breach entries', () => {
        const open = vi.spyOn(window, 'open').mockReturnValue(null);
        const sublimation = createTestSublimation();
        sublimation.isCraftable = true;
        sublimation.bossDropable = [
            { idMob: 42, gfxId: 10, idsDrop: [], name: { fr: 'Boss', en: 'Boss', es: 'Boss', pt: 'Boss' } },
            { idMob: -1, gfxId: 0, idsDrop: [], name: { fr: 'Brèche Tainela', en: '', es: '', pt: '' } }
        ];
        fixture.componentRef.setInput('sublimationsDescriptions', sublimation);
        fixture.detectChanges();
        const craft: HTMLImageElement = fixture.nativeElement.querySelector('.craftable');
        const drops: NodeListOf<HTMLImageElement> = fixture.nativeElement.querySelectorAll('.craftAndDrop img[appFallback]');
        craft.click();
        drops[0].click();
        drops[1].click();
        expect(open).toHaveBeenCalledTimes(2);
        expect(open).toHaveBeenCalledWith('https://craftkfu.waklab.fr/?2', '_blank');
        expect(open).toHaveBeenCalledWith('https://www.wakfu.com/fr/mmorpg/encyclopedie/monstres/42');
        expect(drops[1].getAttribute('src')).toBe('breche/tainela.png');
    });
});
