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
});
