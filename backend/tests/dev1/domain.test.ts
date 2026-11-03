import { describe, it, expect } from 'vitest';
import {
  CategoryEnum,
  ItemCondition,
  AcceptNeedOfferEscrowSchema,
  RequestItemEscrowSchema,
} from '../../src/shared/contracts/exchange-contracts.js';
import { isFreshman } from '../../src/modules/auth/domain/services/FreshmanDetector.js';
import {
  CalculatePriceUseCase,
  priceBand,
} from '../../src/modules/valuation/use-cases/CalculatePriceUseCase.js';
import { ValuationStrategyFactory } from '../../src/modules/valuation/domain/factories/ValuationStrategyFactory.js';
import { CategoryValuationStrategy } from '../../src/modules/valuation/domain/strategies/CategoryStrategies.js';
import { validateSpecs } from '../../src/shared/contracts/marketplace-specifications.js';
import {
  searchSchema,
  createItemSchema,
} from '../../src/shared/contracts/marketplace-contracts.js';
import { Quantity, Trokilines } from '../../src/shared/value-objects.js';
describe('Reglas deterministas de dominio', () => {
  it.each([
    ['20261234@pucp.edu.pe', true],
    ['20251234@pucp.edu.pe', false],
    ['juan.perez@pucp.edu.pe', false],
    ['2026123@pucp.edu.pe', false],
    ['202612345@pucp.edu.pe', false],
    ['20261234@gmail.com', false],
    ['2026abcd@pucp.edu.pe', false],
    ['20261234', false],
    ['@pucp.edu.pe', false],
  ])('Cachimbo %s', (email, expected) => {
    expect(isFreshman(email, new Date('2026-11-02T12:00:00Z'))).toBe(expected);
  });
  it('usa el año de Lima incluso durante el cambio de año UTC', () => {
    expect(isFreshman('20261234@pucp.edu.pe', new Date('2027-01-01T02:00:00Z'))).toBe(true);
    expect(isFreshman('20261234@pucp.edu.pe', new Date('2027-01-01T05:00:00Z'))).toBe(false);
  });
  const engine = new CalculatePriceUseCase();
  it.each(Object.values(CategoryEnum))('tasación de %s por cada estado', (category) => {
    const prices = Object.values(ItemCondition).map(
      (condition) =>
        engine.execute({ category, condition, isSolidarityDonation: false }).suggestedPriceTL,
    );
    expect(prices[0]).toBeGreaterThan(prices[1]!);
    expect(prices[1]).toBeGreaterThan(prices[2]!);
  });
  it('mantiene bases documentadas y banda estricta para 45 TL', () => {
    for (const category of [CategoryEnum.BATAS, CategoryEnum.LIBROS])
      expect(
        engine.execute({
          category,
          condition: ItemCondition.EXCELENTE,
          isSolidarityDonation: false,
        }),
      ).toMatchObject({ suggestedPriceTL: 45, minTL: 39, maxTL: 51 });
    expect(
      engine.execute({
        category: CategoryEnum.CALCULADORAS,
        condition: ItemCondition.BUENO,
        isSolidarityDonation: false,
      }).unitPriceTL,
    ).toBe(100);
    expect(priceBand(40)).toEqual({ minTL: 34, maxTL: 46 });
    expect(priceBand(10).minTL).toBe(10);
    expect(priceBand(150).maxTL).toBe(150);
  });
  it.each([33, 47, 9, 151, 1.5, -1])('rechaza precio %s fuera de banda', (customPriceTL) => {
    expect(() =>
      engine.execute({
        category: CategoryEnum.DIBUJO,
        condition: ItemCondition.EXCELENTE,
        isSolidarityDonation: false,
        customPriceTL,
      }),
    ).toThrow();
  });
  it.each([34, 46])('acepta frontera estricta %s', (customPriceTL) => {
    expect(
      engine.execute({
        category: CategoryEnum.DIBUJO,
        condition: ItemCondition.EXCELENTE,
        isSolidarityDonation: false,
        customPriceTL,
      }).unitPriceTL,
    ).toBe(customPriceTL);
  });
  it('donación solo 0 TL y estrategias extensibles', () => {
    expect(
      engine.execute({
        category: CategoryEnum.BATAS,
        condition: ItemCondition.EXCELENTE,
        isSolidarityDonation: true,
      }).unitPriceTL,
    ).toBe(0);
    expect(() =>
      engine.execute({
        category: CategoryEnum.BATAS,
        condition: ItemCondition.EXCELENTE,
        isSolidarityDonation: true,
        customPriceTL: 1,
      }),
    ).toThrow();
    const factory = new ValuationStrategyFactory();
    factory.register(CategoryEnum.BATAS, new CategoryValuationStrategy(10));
    expect(
      new CalculatePriceUseCase(factory).execute({
        category: CategoryEnum.BATAS,
        condition: ItemCondition.FUNCIONAL,
        isSolidarityDonation: false,
      }).unitPriceTL,
    ).toBe(10);
    expect(() => factory.getStrategy('UNKNOWN' as CategoryEnum, false)).toThrow();
  });
  it('valida especificaciones y objetos de valor', () => {
    expect(validateSpecs(CategoryEnum.BATAS, { size: 'M' })).toEqual({ size: 'M' });
    expect(() => validateSpecs(CategoryEnum.BATAS, { size: 'TALLA_INEXISTENTE' })).toThrow();
    expect(() => validateSpecs(CategoryEnum.LIBROS, { format: 'PDF' })).toThrow();
    expect(Quantity.of(0).value).toBe(0);
    expect(() => Quantity.of(-1)).toThrow();
    expect(Trokilines.of(0).value).toBe(0);
    expect(() => Trokilines.of(1.5)).toThrow();
  });
  it('contratos estrictos rechazan campos, fracciones y filtros ambiguos', () => {
    expect(() => searchSchema.parse({ affordable: 'yes' })).toThrow();
    expect(() => searchSchema.parse({ page: '1.5' })).toThrow();
    expect(() => searchSchema.parse({ minTL: '100', maxTL: '10' })).toThrow();
    expect(() => createItemSchema.parse({ ownerId: 'forged' })).toThrow();
    expect(() => RequestItemEscrowSchema.parse({})).toThrow();
    expect(() => AcceptNeedOfferEscrowSchema.parse({})).toThrow();
  });
});
