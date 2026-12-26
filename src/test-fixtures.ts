import { Item } from './app/models/data/item';
import { SublimationsDescriptions } from './app/models/data/sublimationsDescriptions';
import { ItemTypeDefinitionEnum } from './app/models/enum/itemTypeDefinitionEnum';
import { RarityItemEnum } from './app/models/enum/rarityItemEnum';

const text = { fr: 'Test', en: 'Test', es: 'Test', pt: 'Test' };

export function createTestItem(): Item {
  return {
    id: 1, level: 100, rarity: RarityItemEnum.NORMAL,
    itemTypeId: ItemTypeDefinitionEnum.CASQUE, equipEffects: [],
    enchantement: { slotColorPattern: [], isEpic: false, isRelic: false },
    description: { ...text }, title: { ...text },
    idImage: 1, weightForSort: 0, weight: 0, maitrise: 0, resistance: 0,
    isCraftable: false, isElevage: false, isCroupier: false, isPvP: false,
    mobDropable: [], bossDropable: [], archiDropable: []
  };
}

export function createTestSublimation(): SublimationsDescriptions {
  return {
    id: 2, linkSublimation: [], title: { ...text }, description: { ...text },
    levelMax: 1, baseEffect: [], gfxId: 1, isEpic: false, isRelic: false,
    slotColorPattern: [], bossDropable: [], isCraftable: false, impactInvocation: false
  };
}
