import { SpellEffectService } from './spellEffectService';

describe('SpellEffectService', () => {
  it('replaces image tokens inserted from level-specific RLE values', () => {
    const service = new SpellEffectService();
    service.setImageDictionary({ FIRE: '<img alt="Fire" />' });

    const result = service.getFormattedEffect(
      '${0}',
      [[['Damage {FIRE}'], '0', '0']],
      0
    );

    expect(result).toBe('Damage <img alt="Fire" />');
  });

  it('selects inclusive level ranges and replaces all occurrences of values', () => {
    const service = new SpellEffectService();
    const data: [string[], string, string][] = [
      [['10', '2'], '1', '10'],
      [['20', '4'], '11', '20']
    ];

    expect(service.getFormattedEffect('${0}/${1}/${0}', data, 10)).toBe('10/2/10');
    expect(service.getFormattedEffect('${0}/${1}/${0}', data, 11)).toBe('20/4/20');
  });

  it('removes unavailable values and preserves unknown image tokens', () => {
    const service = new SpellEffectService();
    service.setImageDictionary({ FIRE: '<img alt="Fire" />' });
    const data: [string[], string, string][] = [[['{FIRE}'], '1', '5']];

    expect(service.getFormattedEffect('${0} ${1} {UNKNOWN}', data, 3))
      .toBe('<img alt="Fire" />  {UNKNOWN}');
    expect(service.getFormattedEffect('${0}', data, 6)).toBe('');
  });
});
