import { RecapStats } from '../../models/data/recap-stats';
import { IdActionsEnum as Action } from '../../models/enum/idActionsEnum';
import { IdSublimationEnum as Sublimation } from '../../models/enum/idSublimationEnum';
import { SublimationEffectsService } from './sublimation-effects.service';

describe('SublimationEffectsService', () => {
  const service = new SublimationEffectsService();
  const calculate = (id: Sublimation, level: number, stats: RecapStats[] = [], secondaryEmpty = false) => {
    const result: RecapStats[] = [];
    service.applyEffectSublimation(new Map([[id, level]]), 200, stats, effect => result.push(effect), () => secondaryEmpty);
    return result;
  };
  const stat = (id: Action, value: number): RecapStats => ({ id, value, params: [] });

  it('scales Ravage mastery and resistance with sublimation level', () => {
    const effects = calculate(Sublimation.RAVAGE, 2);
    expect(effects.length).toBe(10);
    expect(effects).toContainEqual(stat(Action.MAITRISES_ELEMENTAIRES, 20));
    expect(effects).toContainEqual(stat(Action.MAITRISES_CRITIQUES, 20));
    expect(effects).toContainEqual(stat(Action.RESISTANCES_ELEMENTAIRE, 6));
  });

  it('transfers critical mastery to elemental mastery for Dénouement', () => {
    expect(calculate(Sublimation.DENOUEMENT, 1, [stat(Action.MAITRISES_CRITIQUES, 250)]))
      .toEqual([stat(Action.MAITRISES_CRITIQUES, -250), stat(Action.MAITRISES_ELEMENTAIRES, 250)]);
  });

  it('applies conditional bonuses only when their requirements are met', () => {
    expect(calculate(Sublimation.AMBITION, 2)).toEqual([]);
    expect(calculate(Sublimation.AMBITION, 2, [], true)).toEqual([stat(Action.COUP_CRITIQUE, 10)]);
    expect(calculate(Sublimation.SECRET_CRITIQUE, 1, [stat(Action.MAITRISES_CRITIQUES, 1)])).toEqual([]);
    expect(calculate(Sublimation.SECRET_CRITIQUE, 1)).toEqual([stat(Action.COUP_CRITIQUE, 30)]);
    expect(calculate(Sublimation.INFLEXIBILITE, 1, [stat(Action.PA, 11)])).toEqual([]);
    expect(calculate(Sublimation.INFLEXIBILITE, 1, [stat(Action.PA, 10)]))
      .toEqual([stat(Action.DI, 15), stat(Action.VOLONTE, 10)]);
  });

  it('keeps the highest mastery and reduces the other three for elemental concentration', () => {
    const effects = calculate(Sublimation.CONCENTRATION_ELEMENTAIRE, 1, [
      stat(Action.MAITRISES_FEU, 100), stat(Action.MAITRISES_EAU, 200),
      stat(Action.MAITRISES_TERRE, 300), stat(Action.MAITRISES_AIR, 400)
    ]);
    expect(effects).toEqual([
      stat(Action.DI, 20), stat(Action.SOINS_REALISE, 20),
      stat(Action.MAITRISES_FEU, -30), stat(Action.MAITRISES_EAU, -60),
      stat(Action.MAITRISES_TERRE, -90)
    ]);
  });

  it('caps the movement-point bonus of Poids Plume at zero below four points', () => {
    expect(calculate(Sublimation.POIDS_PLUME, 2, [stat(Action.PM, 3)])).toEqual([stat(Action.DI, 0)]);
    expect(calculate(Sublimation.POIDS_PLUME, 2, [stat(Action.PM, 6)])).toEqual([stat(Action.DI, 8)]);
  });

  it.each([
    { id: Sublimation.ARMURE_LOURDE, expected: [stat(Action.DI, 10), stat(Action.PM, -1)] },
    { id: Sublimation.CARAPACE, expected: [stat(Action.RESISTANCES_ELEMENTAIRE, 75), stat(Action.PA, -1)] },
    { id: Sublimation.CARNAGE, expected: [stat(Action.MAITRISES_ELEMENTAIRES, 60)] },
    { id: Sublimation.COMBAT_RAPPROCHE, expected: [stat(Action.PORTEE, -1), stat(Action.TACLE, 200), stat(Action.ESQUIVE, 200)] },
    { id: Sublimation.DEVASTATION, expected: [stat(Action.BOOST_PW, 1), stat(Action.VOLONTE, -20)] },
    { id: Sublimation.EXPERT_DES_ARMES_LEGERES, expected: [stat(Action.MAITRISES_ELEMENTAIRES, 100)] },
    { id: Sublimation.MANIEMENT_DEUX_MAINS, expected: [stat(Action.PM, -2), stat(Action.PA, 2)] },
    { id: Sublimation.SCIENCE_DU_PLACEMENT, expected: [stat(Action.RESISTANCES_ELEMENTAIRE, 50), stat(Action.RESISTANCES_DOS, -200)] },
    { id: Sublimation.VELOCITE, expected: [stat(Action.PM, 1), stat(Action.DI, -10)] },
    { id: Sublimation.VISIBILITE, expected: [stat(Action.PORTEE, 1), stat(Action.ESQUIVE, -150), stat(Action.TACLE, -150)] },
    { id: Sublimation.VIVACITE, expected: [stat(Action.PA, 1), stat(Action.RESISTANCES_ELEMENTAIRE, -75)] }
  ])('applies the bonuses and trade-offs of sublimation $id', ({ id, expected }) => {
    expect(calculate(id, 2)).toEqual(expected);
  });

  it('applies priority effects before conversions regardless of selection order', () => {
    const stats = [stat(Action.MAITRISES_CRITIQUES, 100)];
    const applied: RecapStats[] = [];
    service.applyEffectSublimation(
      new Map([[Sublimation.DENOUEMENT, 1], [Sublimation.RAVAGE, 2]]),
      200,
      stats,
      effect => {
        applied.push(effect);
        const existing = stats.find(value => value.id === effect.id);
        if (existing) existing.value += effect.value;
      },
      () => false
    );
    expect(applied.slice(-2)).toEqual([stat(Action.MAITRISES_CRITIQUES, -120), stat(Action.MAITRISES_ELEMENTAIRES, 120)]);
  });

  it('removes range for shield handling only when it is positive', () => {
    expect(calculate(Sublimation.MANIEMENT_BOUCLIER, 1, [stat(Action.PORTEE, 3)]))
      .toEqual([stat(Action.PORTEE, -3), stat(Action.PM, 1)]);
    expect(calculate(Sublimation.MANIEMENT_BOUCLIER, 1, [stat(Action.PORTEE, -1)]))
      .toEqual([stat(Action.PM, 1)]);
  });

  it.each([
    { id: Sublimation.ACCUMULATION, expected: [stat(Action.SOINS_REALISE, -20)] },
    { id: Sublimation.AGILITE_VITALE, expected: [stat(Action.PM, 1)] },
    { id: Sublimation.ARME_EMPOISONNEE, expected: [stat(Action.DI, -20)] },
    { id: Sublimation.BOUCLIER_CRITIQUE, expected: [stat(Action.RESISTANCES_CRITIQUES, 10)] },
    { id: Sublimation.BOUCLIER_DORSAL, expected: [stat(Action.RESISTANCES_DOS, 10)] },
    { id: Sublimation.CICATRISATION, expected: [stat(Action.PERCENTAGE_PV, 10)] },
    { id: Sublimation.CLAMEUR, expected: [stat(Action.VOLONTE, -20)] },
    { id: Sublimation.CONSERVATION, expected: [stat(Action.PARADE, 20)] },
    { id: Sublimation.CRITIQUE_BERSERK, expected: [stat(Action.COUP_CRITIQUE, 10)] },
    { id: Sublimation.DEROBADE_CONTINUE, expected: [stat(Action.PARADE, 6)] },
    { id: Sublimation.ESQUIVE_BERSERK, expected: [stat(Action.ESQUIVE, 200)] },
    { id: Sublimation.EVASION, expected: [stat(Action.ESQUIVE, 200)] },
    { id: Sublimation.EXPERT_DES_PARADES, expected: [stat(Action.RESISTANCES_ELEMENTAIRE, -50)] },
    { id: Sublimation.FOCALISATION, expected: [stat(Action.DI, -15)] },
    { id: Sublimation.FORCE_LEGERE, expected: [stat(Action.DI, 6)] },
    { id: Sublimation.FORCE_VITALE, expected: [stat(Action.PA, 1)] },
    { id: Sublimation.INFLUENCE_DU_WAKFU, expected: [stat(Action.COUP_CRITIQUE, 20)] },
    { id: Sublimation.INFLUENCE_VITALE, expected: [stat(Action.COUP_CRITIQUE, 8)] },
    { id: Sublimation.INTERCEPTION, expected: [stat(Action.TACLE, 200)] },
    { id: Sublimation.PUISSANCE_BRUTE, expected: [stat(Action.BOOST_PW, -2)] },
    { id: Sublimation.RAVAGE_SECONDAIRE, expected: [stat(Action.COUP_CRITIQUE, 3), stat(Action.PARADE, 3), stat(Action.VOLONTE, 3)] },
    { id: Sublimation.RUINE, expected: [stat(Action.DI_INDIRECT, 10)] },
    { id: Sublimation.ABNEGATION, expected: [stat(Action.DI, -15), stat(Action.SOINS_REALISE, 30)] },
    { id: Sublimation.APLOMB_NATUREL, expected: [stat(Action.RESISTANCES_ELEMENTAIRE, 50)] },
    { id: Sublimation.ARROGANCE, expected: [stat(Action.RESISTANCES_ELEMENTAIRE, -100)] },
    { id: Sublimation.CONSTANCE, expected: [stat(Action.DI, 20), stat(Action.RESISTANCES_CRITIQUES, 50)] },
    { id: Sublimation.FORCE_HERCULEENNE, expected: [stat(Action.ESQUIVE, 500), stat(Action.TACLE, 500)] },
    { id: Sublimation.MESURE_II, expected: [stat(Action.PARADE, 20), stat(Action.VOLONTE, 10)] },
    { id: Sublimation.PACTE_WAKFU, expected: [stat(Action.VOLONTE, 10), stat(Action.PARADE, 15)] }
  ])('applies sublimation $id at level two', ({ id, expected }) => {
    expect(calculate(id, 2)).toEqual(expected);
  });

  it('applies conditional secondary-mastery and dodge bonuses at the required boundaries', () => {
    expect(calculate(Sublimation.NEUTRALITE, 2, [], false)).toEqual([]);
    expect(calculate(Sublimation.NEUTRALITE, 2, [], true)).toEqual([stat(Action.DI, 16)]);
    expect(calculate(Sublimation.FURIE, 1, [stat(Action.ESQUIVE, 200)])).toEqual([]);
    expect(calculate(Sublimation.FURIE, 1, [stat(Action.ESQUIVE, 201)])).toEqual([stat(Action.TACLE, 200)]);
    expect(calculate(Sublimation.ENGAGEMENT, 1, [stat(Action.MAITRISES_SOIN, 40)]))
      .toEqual([stat(Action.MAITRISES_SOIN, -40), stat(Action.SOINS_REALISE, 30)]);
  });
});
