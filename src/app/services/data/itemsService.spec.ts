import { IdActionsEnum } from "../../models/enum/idActionsEnum";
import { Item } from "../../models/data/item";
import { ItemsService } from "./itemsService";
import { createTestItem } from '../../../test-fixtures';

describe("ItemsService", () => {
  const service = Object.create(ItemsService.prototype) as ItemsService;
  const item = {
    equipEffects: [
      { id: 1, actionId: IdActionsEnum.MAITRISES_FEU, params: [370] },
      { id: 2, actionId: IdActionsEnum.MAITRISES_EAU, params: [370] },
    ],
  } as Item;

  const calcul = (ids: IdActionsEnum[]) =>
    service.calculMaitrisesForAnItem(item, ids.length, ids, 1, false, false, false, false);

  it("does not add elemental masteries", () => {
    expect(calcul([IdActionsEnum.MAITRISES_FEU, IdActionsEnum.MAITRISES_EAU])).toBe(370);
    expect(calcul([IdActionsEnum.MAITRISES_FEU])).toBe(370);
  });

  it("ignores elemental masteries if a selected element is missing", () => {
    expect(calcul([IdActionsEnum.MAITRISES_FEU, IdActionsEnum.MAITRISES_TERRE])).toBe(0);
  });

  it('combines elemental, secondary and negative mastery effects with their filters', () => {
    const equipment = createTestItem();
    equipment.equipEffects = [
      { id: 1, actionId: IdActionsEnum.MAITRISES_ELEMENTAIRES, params: [100] },
      { id: 2, actionId: IdActionsEnum.MAITRISES_MELEE, params: [40] },
      { id: 3, actionId: IdActionsEnum.PERTE_MAITRISES_MELEE, params: [10] }
    ];
    const ids = [IdActionsEnum.MAITRISES_FEU, IdActionsEnum.MAITRISES_MELEE];
    expect(service.calculMaitrisesForAnItem(equipment, 1, ids, 1.2, false, false, false, false)).toBe(150);
    expect(service.calculMaitrisesForAnItem(equipment, 1, ids, 1.2, false, true, false, false)).toBe(30);
    expect(service.calculMaitrisesForAnItem(equipment, 1, ids, 1.2, false, false, true, false)).toBe(120);
    expect(service.calculMaitrisesForAnItem(equipment, 1, ids, 1.2, false, false, false, true)).toBe(30);
  });

  it('converts critical mastery to elemental mastery when Dénouement is enabled', () => {
    const equipment = createTestItem();
    equipment.equipEffects = [{ id: 1, actionId: IdActionsEnum.MAITRISES_CRITIQUES, params: [50] }];
    expect(service.calculMaitrisesForAnItem(equipment, 1, [IdActionsEnum.MAITRISES_FEU], 1, true, false, true, false))
      .toBe(50);
    expect(service.calculMaitrisesForAnItem(equipment, 1, [IdActionsEnum.MAITRISES_FEU], 1, false, false, true, false))
      .toBe(0);
  });

  it('sums only selected resistances and subtracts matching losses', () => {
    const equipment = createTestItem();
    equipment.equipEffects = [
      { id: 1, actionId: IdActionsEnum.RESISTANCES_ELEMENTAIRE, params: [20] },
      { id: 2, actionId: IdActionsEnum.RESISTANCES_FEU, params: [10] },
      { id: 3, actionId: IdActionsEnum.PERTE_RESISTANCES_FEU, params: [3] },
      { id: 4, actionId: IdActionsEnum.RESISTANCES_EAU, params: [5] }
    ];
    expect(service.calculResistancesForAnItem(equipment, [])).toBe(92);
    expect(service.calculResistancesForAnItem(equipment, [IdActionsEnum.RESISTANCES_FEU])).toBe(27);
    expect(service.calculResistancesForAnItem(equipment, [IdActionsEnum.RESISTANCES_EAU])).toBe(25);
  });
});
