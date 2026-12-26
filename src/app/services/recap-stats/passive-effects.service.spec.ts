import { RecapStats } from '../../models/data/recap-stats';
import { ClassIdEnum } from '../../models/enum/classIdEnum';
import { IdActionsEnum as Action } from '../../models/enum/idActionsEnum';
import { SortIdEnum } from '../../models/enum/sortIdEnum';
import { ParameterMajorActionEnum } from '../../models/enum/parameterMajorActionEnum';
import { PassiveEffectsService } from './passive-effects.service';

describe('PassiveEffectsService', () => {
  const service = new PassiveEffectsService();
  const stat = (id: Action, value: number): RecapStats => ({ id, value, params: [] });

  it('combines generic passives with the selected class passive', () => {
    const applied: RecapStats[] = [];
    service.applyEffectPassif(
      ClassIdEnum.Iop, [SortIdEnum.CARNAGE, SortIdEnum.EVASION, SortIdEnum.VIRILITE],
      200, [], effect => applied.push(effect)
    );
    expect(applied).toEqual([
      stat(Action.DI, 15), stat(Action.SOINS_REALISE, -30),
      stat(Action.ESQUIVE, 200), stat(Action.POINT_DE_VIE, 600)
    ]);
  });

  it('caps Zobal conversion of dodge and ignores negative dodge', () => {
    const calculate = (dodge: number) => {
      const applied: RecapStats[] = [];
      service.applyEffectPassif(ClassIdEnum.Zobal, [SortIdEnum.LE_IOP_DE_WAZEMMES], 100,
        [stat(Action.ESQUIVE, dodge)], effect => applied.push(effect));
      return applied;
    };
    expect(calculate(150)).toEqual([stat(Action.MAITRISES_DISTANCES, 75)]);
    expect(calculate(1000)).toEqual([stat(Action.MAITRISES_DISTANCES, 200)]);
    expect(calculate(-1)).toEqual([]);
  });

  it('does not apply a class-specific passive to another class', () => {
    const applied: RecapStats[] = [];
    service.applyEffectPassif(ClassIdEnum.Xelor, [SortIdEnum.VIRILITE], 100, [], effect => applied.push(effect));
    expect(applied).toEqual([]);
  });

  it('applies generic healing and initiative passives with their trade-offs', () => {
    const applied: RecapStats[] = [];
    service.applyEffectPassif(ClassIdEnum.Sram, [SortIdEnum.MEDECINE, SortIdEnum.INSPIRATION], 101, [], effect => applied.push(effect));
    expect(applied).toEqual([
      stat(Action.INITIATIVE, 50),
      stat(Action.SOINS_REALISE, 30),
      { ...stat(Action.ARMURE_DONNEE_RECUE, 25), parameterMajorAction: ParameterMajorActionEnum.ARMURE_DONNEE },
      stat(Action.DI, -15)
    ]);
  });

  it('converts Feca block to armor only up to the allowed block limit', () => {
    const calculate = (block: number) => {
      const applied: RecapStats[] = [];
      service.applyEffectPassif(ClassIdEnum.Feca, [SortIdEnum.MARCHE_PACIFISTE], 100,
        [stat(Action.PARADE, block)], effect => applied.push(effect));
      return applied;
    };
    expect(calculate(100)).toEqual([
      { ...stat(Action.ARMURE_DONNEE_RECUE, 100), parameterMajorAction: ParameterMajorActionEnum.ARMURE_DONNEE },
      stat(Action.PARADE, -100)
    ]);
    expect(calculate(101)).toEqual([]);
  });

  it('applies each selected class passive only for its class', () => {
    const cases: { classId: ClassIdEnum; spell: SortIdEnum; expected: RecapStats[] }[] = [
      { classId: ClassIdEnum.Osamodas, spell: SortIdEnum.VISION_DU_CORBAC, expected: [stat(Action.PORTEE, 2)] },
      { classId: ClassIdEnum.Xelor, spell: SortIdEnum.MEMOIRE, expected: [stat(Action.BOOST_PW, 6), stat(Action.PM, -2)] },
      { classId: ClassIdEnum.Eniripsa, spell: SortIdEnum.TOUS_POUR_MOI, expected: [stat(Action.POINT_DE_VIE, 800)] },
      { classId: ClassIdEnum.Cra, spell: SortIdEnum.ECLAIREUR_INTOUCHABLE, expected: [stat(Action.ESQUIVE, -40), stat(Action.VOLONTE, 20)] },
      { classId: ClassIdEnum.Sadida, spell: SortIdEnum.CHAINE_DE_LA_NATURE, expected: [stat(Action.VOLONTE, 20)] },
      { classId: ClassIdEnum.Sacrieur, spell: SortIdEnum.MOBILITE, expected: [stat(Action.TACLE, -30)] },
      { classId: ClassIdEnum.Pandawa, spell: SortIdEnum.CYANOSE, expected: [stat(Action.DI, 15), stat(Action.RESISTANCES_ELEMENTAIRE, -50)] },
      { classId: ClassIdEnum.Ouginak, spell: SortIdEnum.CANIN_OS, expected: [stat(Action.TACLE, 300)] },
      { classId: ClassIdEnum.Steamer, spell: SortIdEnum.ALLIAGE_LEGER, expected: [stat(Action.PM, -1)] },
      { classId: ClassIdEnum.Eliotrope, spell: SortIdEnum.EPEE_DU_DEBUT, expected: [stat(Action.PORTEE, -1)] },
      { classId: ClassIdEnum.Huppermage, spell: SortIdEnum.CHAINE_DE_LA_NATURE, expected: [stat(Action.VOLONTE, 20)] }
    ];
    for (const { classId, spell, expected } of cases) {
      const applied: RecapStats[] = [];
      service.applyEffectPassif(classId, [spell], 100, [stat(Action.ESQUIVE, 40), stat(Action.TACLE, 30)], effect => applied.push(effect));
      expect(applied, ClassIdEnum[classId]).toEqual(expected);
    }
  });

  it('combines generic defensive passives and their penalties', () => {
    const applied: RecapStats[] = [];
    service.applyEffectPassif(ClassIdEnum.Sram, [SortIdEnum.INTERCEPTION, SortIdEnum.MOTIVATION, SortIdEnum.ROCK],
      120, [], effect => applied.push(effect));
    expect(applied).toEqual([
      stat(Action.TACLE, 120), stat(Action.PA, 1), stat(Action.DI, -20), stat(Action.VOLONTE, 10),
      stat(Action.PERCENTAGE_PV, 60), stat(Action.SOINS_RECUE, 25), stat(Action.DI, -25), stat(Action.SOINS_REALISE, -50)
    ]);
  });

  it('applies Feca armor modifiers to the correct armor direction', () => {
    const applied: RecapStats[] = [];
    service.applyEffectPassif(ClassIdEnum.Feca, [
      SortIdEnum.PEAU_ROCHEUSE, SortIdEnum.COMPREHENSION_DU_WAKFU, SortIdEnum.ARMURE_DE_COMBAT,
      SortIdEnum.LA_MEILLEURE_DEFENSE_EST_L_ATTAQUE, SortIdEnum.PROTECTEUR_DU_TROUPEAU, SortIdEnum.LIGNE
    ], 100, [], effect => applied.push(effect));
    expect(applied).toEqual([
      stat(Action.PARADE, 30),
      { ...stat(Action.ARMURE_DONNEE_RECUE, 100), parameterMajorAction: ParameterMajorActionEnum.ARMURE_DONNEE },
      { ...stat(Action.ARMURE_DONNEE_RECUE, -100), parameterMajorAction: ParameterMajorActionEnum.ARMURE_RECUE },
      stat(Action.DI, 10), stat(Action.PORTEE, 1), stat(Action.POINT_DE_VIE, 300), stat(Action.DI, -20)
    ]);
  });

  it('applies the distinct Ouginak damage, mobility and armor trade-offs', () => {
    const applied: RecapStats[] = [];
    service.applyEffectPassif(ClassIdEnum.Ouginak, [
      SortIdEnum.EPUISEMENT, SortIdEnum.CROCS_FUTES, SortIdEnum.PISTAGE, SortIdEnum.ART_CANIN,
      SortIdEnum.ENERGIE_CANINE, SortIdEnum.FUREUR, SortIdEnum.PILLAGE, SortIdEnum.ARDEUR, SortIdEnum.DIGESTION
    ], 100, [], effect => applied.push(effect));
    expect(applied).toEqual([
      stat(Action.DI_INDIRECT, 50), stat(Action.PORTEE, -2), stat(Action.PARADE, 20), stat(Action.PM, 1),
      stat(Action.DI_INDIRECT, -15), stat(Action.BOOST_PW, 3), stat(Action.BOOST_PW, -1), stat(Action.DI, -10),
      { ...stat(Action.ARMURE_DONNEE_RECUE, 30), parameterMajorAction: ParameterMajorActionEnum.ARMURE_RECUE },
      stat(Action.POINT_DE_VIE, 400), stat(Action.PM, -1), stat(Action.DI_INDIRECT, -15)
    ]);
  });

  it('converts and caps Zobal tackle while respecting negative values', () => {
    const calculate = (tackle: number) => {
      const applied: RecapStats[] = [];
      service.applyEffectPassif(ClassIdEnum.Zobal, [SortIdEnum.ANCRE, SortIdEnum.ART_DE_LA_VENGEANCE],
        100, [stat(Action.TACLE, tackle)], effect => applied.push(effect));
      return applied;
    };
    expect(calculate(500)).toEqual([stat(Action.TACLE, 500), stat(Action.PM, -1), stat(Action.MAITRISES_MELEE, 200)]);
    expect(calculate(-5)).toEqual([stat(Action.PM, -1)]);
  });

  it('applies Steamer passives without applying similarly named Osamodas effects', () => {
    const applied: RecapStats[] = [];
    service.applyEffectPassif(ClassIdEnum.Steamer, [
      SortIdEnum.MECANIQUE_AVANCEE, SortIdEnum.PARTAGE_ANIMAL, SortIdEnum.ASSISTANCE_TELLURIQUE,
      SortIdEnum.STRATEGIE_ROBOTIQUE, SortIdEnum.LA_MEILLEURE_DEFENSE_EST_L_ATTAQUE
    ], 100, [], effect => applied.push(effect));
    expect(applied).toEqual([
      stat(Action.DI_INDIRECT, -30), stat(Action.POINT_DE_VIE, 600),
      { ...stat(Action.ARMURE_DONNEE_RECUE, -30), parameterMajorAction: ParameterMajorActionEnum.ARMURE_RECUE },
      stat(Action.DI_INDIRECT, -20), stat(Action.PARADE, 50)
    ]);
  });
});
