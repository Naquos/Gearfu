import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { FormControl } from '@angular/forms';
import { MatAutocompleteHarness } from '@angular/material/autocomplete/testing';
import { MatOptionHarness } from '@angular/material/core/testing';
import { TranslateModule } from '@ngx-translate/core';
import { ColorRarityService } from '../../../services/colorRarityService';
import { SearchComponent } from './search.component';

class StyledOptionHarness extends MatOptionHarness {
    getLabelColor(): Promise<string> {
        return this.locatorFor('div > span')().then(label => label.getCssValue('color'));
    }
}

describe('SearchComponent', () => {
    let fixture: ComponentFixture<SearchComponent<string>>;
    let previousTheme: string | null;

    beforeEach(async () => {
        await TestBed.configureTestingModule({
            imports: [SearchComponent, TranslateModule.forRoot()]
        }).compileComponents();

        previousTheme = document.documentElement.getAttribute('data-theme');
        document.documentElement.setAttribute('data-theme', 'dark');
        fixture = TestBed.createComponent(SearchComponent<string>);
        fixture.componentRef.setInput('control', new FormControl('', { nonNullable: true }));
        fixture.detectChanges();
    });

    afterEach(() => {
        if (previousTheme === null) {
            document.documentElement.removeAttribute('data-theme');
        }
        else {
            document.documentElement.setAttribute('data-theme', previousTheme);
        }
    });

    it('keeps rarity results readable and uncolored results themed in dark mode', async () => {
        const colors = [...TestBed.inject(ColorRarityService).mapColors.values()];
        fixture.componentRef.setInput('options', [...colors, ''].map((backgroundColor, index) => ({
            id: `${index}`,
            label: `item ${index}`,
            displayLabel: `item ${index}`,
            imgUrl: '',
            backgroundColor,
            value: `${index}`
        })));
        fixture.detectChanges();
        await fixture.whenStable();
        const loader = TestbedHarnessEnvironment.loader(fixture);
        const autocomplete = await loader.getHarness(MatAutocompleteHarness);
        await autocomplete.enterText('item');
        await fixture.whenStable();

        expect(await autocomplete.isOpen()).toBe(true);
        const options = await TestbedHarnessEnvironment.documentRootLoader(fixture)
            .getAllHarnesses(StyledOptionHarness);
        expect(options.length).toBe(colors.length + 1);
        for (const [index, color] of colors.entries()) {
            await expect(options[index].getLabelColor()).resolves.toEqual('rgb(0, 0, 0)');
            const channels = color.match(/\w\w/g)!.map(channel => {
                const value = parseInt(channel, 16) / 255;
                return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
            });
            const luminance = 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
            expect((luminance + 0.05) / 0.05).toBeGreaterThanOrEqual(4.5);
        }
        await expect(options[colors.length].getLabelColor()).resolves.toEqual('rgb(255, 255, 255)');
    });
});
