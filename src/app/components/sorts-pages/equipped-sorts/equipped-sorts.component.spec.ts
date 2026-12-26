import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { SortService } from '../../../services/data/sortService';
import { LevelFormService } from '../../../services/form-signal/levelFormService';
import { SortFormService } from '../../../services/form-signal/sortFormService';
import { ImageService } from '../../../services/imageService';
import { SortSelectionService } from '../../../services/sortSelectionService';
import { EquippedSortsComponent } from './equipped-sorts.component';

describe('EquippedSortsComponent', () => {
  const sort = { gfxId: 10 };
  const selection = { sortSelected: signal<typeof sort | undefined>(undefined), currentDragSource: signal<string | null>(null), setDragSource: vi.fn(), selectSort: vi.fn() };
  const form = {
    sortNeutres$: of([10, 0]), sortPassifs$: of([20]),
    unlockedEmplacementSortNeutre: [0, 100], unlockedEmplacementSortPassif: [10],
    swapSortNeutre: vi.fn(), swapSortPassif: vi.fn(), addSortNeutreAt: vi.fn(),
    addSortPassifAt: vi.fn(), removeSortNeutreAt: vi.fn(), removeSortPassifAt: vi.fn()
  };

  beforeEach(() => {
    vi.clearAllMocks();
    selection.sortSelected.set(undefined);
    selection.currentDragSource.set(null);
    TestBed.configureTestingModule({
      imports: [EquippedSortsComponent],
      providers: [
        { provide: SortFormService, useValue: form },
        { provide: LevelFormService, useValue: { level$: of(50) } },
        { provide: SortSelectionService, useValue: selection },
        { provide: SortService, useValue: {
          getDescriptionSortElementaireByGfxId: (id: number) => id === 10 ? sort : undefined,
          getDescriptionSortActifByGfxId: () => undefined,
          getDescriptionSortPassifByGfxId: () => undefined
        } },
        { provide: ImageService, useValue: { getSortUrl: () => '' } }
      ]
    });
  });

  it('selects, moves and removes equipped spells through the UI', async () => {
    const fixture = TestBed.createComponent(EquippedSortsComponent);
    fixture.autoDetectChanges();
    await fixture.whenStable();
    const images: NodeListOf<HTMLImageElement> = fixture.nativeElement.querySelectorAll('.sorts-neutres img');
    expect(images[1].classList.contains('sort-locked')).toBe(true);
    images[0].click();
    expect(selection.selectSort).toHaveBeenCalledWith(sort, 'NEUTRE');
    const transfer = new DataTransfer();
    images[0].dispatchEvent(new DragEvent('dragstart', { bubbles: true, cancelable: true, dataTransfer: transfer }));
    expect(transfer.getData('sortId')).toBe('10');
    images[1].dispatchEvent(new DragEvent('drop', { bubbles: true, cancelable: true, dataTransfer: transfer }));
    expect(form.swapSortNeutre).toHaveBeenCalledWith(0, 1);
    images[0].dispatchEvent(new MouseEvent('dblclick', { bubbles: true }));
    expect(form.removeSortNeutreAt).toHaveBeenCalledWith(0);
  });

  it('adds compatible spells from the list and blocks interaction in read-only mode', async () => {
    const fixture = TestBed.createComponent(EquippedSortsComponent);
    fixture.autoDetectChanges();
    await fixture.whenStable();
    const passive = fixture.nativeElement.querySelector('.sorts-passifs img') as HTMLImageElement;
    const transfer = new DataTransfer();
    transfer.setData('sortId', '33');
    transfer.setData('typeSort', 'PASSIF');
    transfer.setData('source', 'list');
    passive.dispatchEvent(new DragEvent('drop', { bubbles: true, cancelable: true, dataTransfer: transfer }));
    expect(form.addSortPassifAt).toHaveBeenCalledWith(0, 33);
    fixture.componentRef.setInput('readonly', true);
    await fixture.whenStable();
    passive.dispatchEvent(new DragEvent('drop', { bubbles: true, cancelable: true, dataTransfer: transfer }));
    passive.dispatchEvent(new MouseEvent('dblclick', { bubbles: true }));
    expect(form.addSortPassifAt).toHaveBeenCalledOnce();
    expect(form.removeSortPassifAt).not.toHaveBeenCalled();
  });
});
