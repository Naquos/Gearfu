import { TestBed } from '@angular/core/testing';
import { NavigationEnd, Router } from '@angular/router';
import { Subject, of } from 'rxjs';
import { getBuildIdFromUrl } from '../../models/utils/utils';
import { SaveBuildService } from '../../services/saveBuildService';
import { ZenithService } from '../../services/zenith/zenithService';
import { MainNavComponent } from './main-nav.component';

describe('MainNavComponent', () => {
  const events = new Subject<NavigationEnd>();
  const navigate = vi.fn();
  const createAndNavigate = vi.fn();
  const createBuild = vi.fn(() => of('export-code'));

  beforeEach(() => {
    vi.clearAllMocks();
    TestBed.configureTestingModule({
      imports: [MainNavComponent],
      providers: [
        { provide: Router, useValue: { events, url: '/sorts', navigate } },
        { provide: SaveBuildService, useValue: { createAndNavigate } },
        { provide: ZenithService, useValue: { createBuild } }
      ]
    });
  });

  it('tracks navigation and preserves the current build and fragment when changing pages', async () => {
    const fixture = TestBed.createComponent(MainNavComponent);
    fixture.autoDetectChanges();
    await fixture.whenStable();
    let active = fixture.nativeElement.querySelector('[aria-current=page]') as HTMLButtonElement;
    expect(active.textContent).toContain('app.sorts');
    events.next(new NavigationEnd(1, '/search', '/search'));
    await fixture.whenStable();
    active = fixture.nativeElement.querySelector('[aria-current=page]') as HTMLButtonElement;
    expect(active.textContent).toContain('app.search-builds');
    const buttons: HTMLButtonElement[] = Array.from(fixture.nativeElement.querySelectorAll('button'));
    buttons.find(button => button.textContent?.includes('app.aptitudes'))?.click();
    expect(navigate).toHaveBeenCalledWith(
      ['/', getBuildIdFromUrl(window.location.href), 'aptitudes'],
      { fragment: window.location.hash.substring(1) || undefined }
    );
    buttons.find(button => button.textContent?.includes('item-choose.nouveau-build'))?.click();
    expect(createAndNavigate).toHaveBeenCalledOnce();
  });

  it('exports a build from rail navigation and omits the export from mobile navigation', async () => {
    const open = vi.spyOn(window, 'open').mockImplementation(() => null);
    try {
      const fixture = TestBed.createComponent(MainNavComponent);
      fixture.autoDetectChanges();
      await fixture.whenStable();
      expect(fixture.nativeElement.textContent).not.toContain('item-choose.zenith-export');
      fixture.componentRef.setInput('variant', 'rail');
      await fixture.whenStable();
      const buttons: HTMLButtonElement[] = Array.from(fixture.nativeElement.querySelectorAll('button'));
      buttons.find(button => button.textContent?.includes('item-choose.zenith-export'))?.click();
      expect(createBuild).toHaveBeenCalledOnce();
      expect(open).toHaveBeenCalledWith('https://www.zenithwakfu.com/builder/export-code', '_blank');
    } finally {
      open.mockRestore();
    }
  });
});
