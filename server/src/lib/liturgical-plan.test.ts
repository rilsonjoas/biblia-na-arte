import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { SLUGS_DO_PLANO_LITURGICO, getLiturgicalPlanSlugs, pascoa } from './liturgical-plan.js';

describe('pascoa', () => {
  it('datas conhecidas', () => {
    expect(pascoa(2026)).toBe('2026-04-05');
    expect(pascoa(2027)).toBe('2027-03-28');
    expect(pascoa(2028)).toBe('2028-04-16');
    expect(pascoa(2038)).toBe('2038-04-25');
  });
});

describe('getLiturgicalPlanSlugs 2027', () => {
  const primeira = (data: string) => getLiturgicalPlanSlugs(data)?.[0];

  it('dias-chave da Semana Santa ao Pentecostes', () => {
    expect(primeira('2027-02-10')).toBe('gustave-dore-jonas-prega-aos-ninivitas');
    expect(primeira('2027-03-21')).toBe('antoon-van-dyck-entrada-de-cristo-em-jerusalem');
    expect(primeira('2027-03-25')).toBe('carl-bloch-a-ultima-ceia');
    expect(primeira('2027-03-26')).toBe('gustave-dore-a-crucificacao');
    expect(primeira('2027-03-27')).toBe('carl-bloch-o-sepultamento-de-jesus');
    expect(primeira('2027-03-28')).toBe('albrecht-durer-a-ressurreicao');
    expect(primeira('2027-05-06')).toBe('rembrandt-van-rijn-ascensao');
    expect(primeira('2027-05-16')).toBe('francisco-de-zurbaran-pentecostes');
  });

  it('domingos da Quaresma seguem o tema da semana', () => {
    expect(primeira('2027-02-14')).toMatch(/deserto|tentacao/);
    expect(primeira('2027-02-21')).toMatch(/transfigura/);
    expect(primeira('2027-02-28')).toMatch(/poco|samaritana/);
    expect(primeira('2027-03-07')).toMatch(/cego/);
    expect(primeira('2027-03-14')).toMatch(/lazaro/);
  });

  it('dias sem plano ficam com o lecionário', () => {
    expect(getLiturgicalPlanSlugs('2027-01-20')).toBeUndefined();
    expect(getLiturgicalPlanSlugs('2027-02-16')).toBeUndefined();
    expect(getLiturgicalPlanSlugs('2027-05-17')).toBeUndefined();
    expect(getLiturgicalPlanSlugs('texto')).toBeUndefined();
  });

  it('no ano seguinte a escolhida muda e a Páscoa acompanha a data do ano', () => {
    expect(primeira('2028-04-14')).toBe('diego-velazquez-cristo-na-cruz');
    expect(primeira('2028-04-16')).toBe('dirck-bouts-a-ressurreicao');
  });
});

describe('SLUGS_DO_PLANO_LITURGICO', () => {
  it('todos existem no catálogo exportado do cofre', () => {
    const exportado = JSON.parse(
      readFileSync(new URL('../../scripts/vault-export.json', import.meta.url), 'utf-8'),
    ) as { artworks: { slug: string }[] };
    const slugs = new Set(exportado.artworks.map((a) => a.slug));
    expect(SLUGS_DO_PLANO_LITURGICO.filter((slug) => !slugs.has(slug))).toEqual([]);
  });

  it('só tem slugs em formato de slug', () => {
    for (const slug of SLUGS_DO_PLANO_LITURGICO) expect(slug).toMatch(/^[a-z0-9-]+$/);
  });
});
