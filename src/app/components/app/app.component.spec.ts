import { TestBed } from '@angular/core/testing';
import { PLATFORM_ID } from '@angular/core';
import { of } from 'rxjs';
import { TranslateModule } from '@ngx-translate/core';
import { Router } from '@angular/router';
import { AppComponent } from './app.component';
import { LocalStorageService } from '../../services/data/localStorageService';
import { ResetFormService } from '../../services/resetFormService';
import { ItemsService } from '../../services/data/itemsService';
import { AnkamaCdnFacade } from '../../services/ankama-cdn/ankamaCdnFacade';
import { MonsterDropService } from '../../services/data/monsterDropService';
import { ItemConditionService } from '../../services/data/itemConditionService';
import { StatesDefinitionService } from '../../services/data/statesDefinitionService';
import { DisplayFilterService } from '../../services/displayFilterService';
import { SortService } from '../../services/data/sortService';
import { SublimationService } from '../../services/data/sublimationService';
import { FamiliersService } from '../../services/data/familiersService';
import { SortLevelService } from '../../services/data/sortLevelService';
import { ElementSelectorService } from '../../services/elementSelectorService';
import { ZenithService } from '../../services/zenith/zenithService';
import { SaveBuildService } from '../../services/saveBuildService';
import { FilterSidebarService } from '../../services/form-signal/filterSidebarService';
import { MinimifyDisplayFormService } from '../../services/form-signal/minimifyDisplayFormService';
import { DarkModeFormService } from '../../services/form-signal/darkModeFormService';

describe('AppComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AppComponent],
      providers: [
        { provide: PLATFORM_ID, useValue: 'server' },
        { provide: Router, useValue: { url: '/', events: of() } },
        { provide: LocalStorageService, useValue: { getItem: () => null, setItem: () => undefined } },
        { provide: ResetFormService, useValue: {} },
        { provide: ItemsService, useValue: {} },
        { provide: AnkamaCdnFacade, useValue: {} },
        { provide: MonsterDropService, useValue: {} },
        { provide: ItemConditionService, useValue: {} },
        { provide: StatesDefinitionService, useValue: {} },
        { provide: DisplayFilterService, useValue: {} },
        { provide: SortService, useValue: {} },
        { provide: SublimationService, useValue: {} },
        { provide: FamiliersService, useValue: {} },
        { provide: SortLevelService, useValue: {} },
        { provide: ElementSelectorService, useValue: {} },
        { provide: ZenithService, useValue: {} },
        { provide: SaveBuildService, useValue: { buildReadonly$: of(false) } },
        { provide: FilterSidebarService, useValue: { open$: of(true) } },
        { provide: MinimifyDisplayFormService, useValue: {} },
        { provide: DarkModeFormService, useValue: {} },
      ],
    }).compileComponents();
  });

  it('should create the app', () => {
    const fixture = TestBed.createComponent(AppComponent);
    const app = fixture.componentInstance;
    expect(app).toBeTruthy();
  });

});
