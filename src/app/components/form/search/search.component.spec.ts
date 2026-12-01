import { OverlayContainer } from '@angular/cdk/overlay';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl } from '@angular/forms';
import { TranslateModule } from '@ngx-translate/core';
import { ColorRarityService } from '../../../services/colorRarityService';
import { SearchComponent } from './search.component';

describe('SearchComponent', () => {
  let fixture: ComponentFixture<SearchComponent<string>>;
  let overlay: OverlayContainer;
  let previousTheme: string | null;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SearchComponent, TranslateModule.forRoot()]
    }).compileComponents();

    previousTheme = document.documentElement.getAttribute('data-theme');
    document.documentElement.setAttribute('data-theme', 'dark');
    overlay = TestBed.inject(OverlayContainer);
    fixture = TestBed.createComponent(SearchComponent<string>);
    fixture.componentRef.setInput('control', new FormControl('', { nonNullable: true }));
  });

  afterEach(() => {
    if (previousTheme === null) {
      document.documentElement.removeAttribute('data-theme');
    } else {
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
    await fixture.whenStable();
    fixture.nativeElement.querySelector('input').focus();
    await fixture.whenStable();

    const options = overlay.getContainerElement().querySelectorAll('mat-option');
    expect(options.length).toBe(colors.length + 1);
    colors.forEach((color, index) => {
      const option = options[index] as HTMLElement;
      const label = option.querySelector('div > span') as HTMLElement;
      expect(getComputedStyle(label).color).toBe('rgb(0, 0, 0)');
      const channels = color.match(/\w\w/g)!.map(channel => {
        const value = parseInt(channel, 16) / 255;
        return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
      });
      const luminance = 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
      expect((luminance + 0.05) / 0.05).toBeGreaterThanOrEqual(4.5);
    });
    const uncoloredLabel = options[colors.length].querySelector('div > span') as HTMLElement;
    expect(getComputedStyle(uncoloredLabel).color).toBe('rgb(255, 255, 255)');
  });
});
