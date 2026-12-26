import { TestBed } from '@angular/core/testing';
import { BehaviorSubject } from 'rxjs';
import { LocalStorageService } from '../../services/data/localStorageService';
import { NameBuildFormService } from '../../services/form-signal/nameBuildFormService';
import { VisibilityBuildFormService } from '../../services/form-signal/visibilityBuildFormService';
import { SaveBuildService } from '../../services/saveBuildService';
import { CurrentBuildNameComponent } from './current-build-name.component';

describe('CurrentBuildNameComponent', () => {
  let readonly: BehaviorSubject<boolean>;

  beforeEach(() => {
    readonly = new BehaviorSubject(false);
    TestBed.configureTestingModule({
      imports: [CurrentBuildNameComponent],
      providers: [
        { provide: LocalStorageService, useValue: { getItem: () => null, setItem: vi.fn() } },
        { provide: SaveBuildService, useValue: { buildReadonly$: readonly, currentNameBuild$: new BehaviorSubject('Mon build') } }
      ]
    });
  });

  it('edits the current name and closes the editor on Enter or an outside click', async () => {
    const fixture = TestBed.createComponent(CurrentBuildNameComponent);
    fixture.autoDetectChanges();
    await fixture.whenStable();
    const host: HTMLElement = fixture.nativeElement;
    host.querySelector('h3')!.click();
    await fixture.whenStable();
    const input = host.querySelector('input')!;
    expect(input.value).toBe('Mon build');
    input.value = 'Nouveau nom';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    await fixture.whenStable();
    expect(TestBed.inject(NameBuildFormService).form.name().value()).toBe('Nouveau nom');
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    await fixture.whenStable();
    expect(host.querySelector('input')).toBeNull();
    host.querySelector('h3')!.click();
    await fixture.whenStable();
    document.body.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
    await fixture.whenStable();
    expect(host.querySelector('input')).toBeNull();
  });

  it('toggles visibility and blocks edits for a read-only build', async () => {
    const fixture = TestBed.createComponent(CurrentBuildNameComponent);
    fixture.autoDetectChanges();
    await fixture.whenStable();
    const host: HTMLElement = fixture.nativeElement;
    const visibility = TestBed.inject(VisibilityBuildFormService);
    const initial = visibility.currentValue();
    host.querySelector('mat-icon')!.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    await fixture.whenStable();
    expect(visibility.currentValue()).toBe(!initial);
    readonly.next(true);
    await fixture.whenStable();
    host.querySelector('mat-icon')!.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    host.querySelector('h3')!.click();
    await fixture.whenStable();
    expect(visibility.currentValue()).toBe(!initial);
    expect(host.querySelector('input')).toBeNull();
  });
});
