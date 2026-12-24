import { Injectable } from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import { and, asc, eq, notInArray } from 'drizzle-orm';
import type { Database } from '../../db/database.js';
import type { Transaction } from '../../db/transaction.js';
import {
  goodsPrices,
  servicePriceTiers,
  services,
  serviceVariantMaterials,
  serviceVariants,
} from './price-list.schema.js';

type ServiceRow = Pick<typeof services.$inferSelect, 'id' | 'name' | 'retired'>;
type Variant = Pick<
  typeof serviceVariants.$inferSelect,
  'id' | 'paperSize' | 'colour' | 'sides'
> & {
  materials: Pick<
    typeof serviceVariantMaterials.$inferSelect,
    'materialId' | 'quantity'
  >[];
  tiers: Pick<
    typeof servicePriceTiers.$inferSelect,
    'minQuantity' | 'unitPrice'
  >[];
};

@Injectable()
export class PriceListRepository {
  constructor(@InjectDrizzle() private readonly db: Database) {}

  async goodsPrices(
    tenantId: string,
    tx: Database | Transaction = this.db,
  ): Promise<Map<string, number>> {
    const rows = await tx
      .select({ id: goodsPrices.goodsId, price: goodsPrices.price })
      .from(goodsPrices)
      .where(eq(goodsPrices.tenantId, tenantId));
    return new Map(rows.map((row) => [row.id, row.price]));
  }

  async saveGoodsPrice(
    tx: Transaction,
    tenantId: string,
    goodsId: string,
    price: number,
  ) {
    await tx
      .insert(goodsPrices)
      .values({ goodsId, tenantId, price })
      .onConflictDoUpdate({
        target: goodsPrices.goodsId,
        set: { price },
        setWhere: eq(goodsPrices.tenantId, tenantId),
      });
  }

  async listServices(
    tenantId: string,
    tx: Database | Transaction = this.db,
  ): Promise<(ServiceRow & { variants: Variant[] })[]> {
    const rows = await tx
      .select({
        service: {
          id: services.id,
          name: services.name,
          retired: services.retired,
        },
        variant: {
          id: serviceVariants.id,
          paperSize: serviceVariants.paperSize,
          colour: serviceVariants.colour,
          sides: serviceVariants.sides,
        },
        tier: {
          minQuantity: servicePriceTiers.minQuantity,
          unitPrice: servicePriceTiers.unitPrice,
        },
      })
      .from(services)
      .innerJoin(serviceVariants, eq(serviceVariants.serviceId, services.id))
      .innerJoin(
        servicePriceTiers,
        eq(servicePriceTiers.variantId, serviceVariants.id),
      )
      .where(eq(services.tenantId, tenantId))
      .orderBy(
        asc(services.name),
        asc(services.id),
        asc(serviceVariants.position),
        asc(servicePriceTiers.minQuantity),
      );

    const uses = await tx
      .select({
        variantId: serviceVariantMaterials.variantId,
        materialId: serviceVariantMaterials.materialId,
        quantity: serviceVariantMaterials.quantity,
      })
      .from(serviceVariantMaterials)
      .where(eq(serviceVariantMaterials.tenantId, tenantId))
      .orderBy(asc(serviceVariantMaterials.materialId));
    const usesByVariant = Map.groupBy(uses, (use) => use.variantId);

    const found = new Map<string, ServiceRow & { variants: Variant[] }>();
    for (const { service, variant, tier } of rows) {
      let entry = found.get(service.id);
      if (!entry) {
        entry = { ...service, variants: [] };
        found.set(service.id, entry);
      }
      let last = entry.variants.at(-1);
      if (last?.id !== variant.id) {
        const materials = usesByVariant.get(variant.id) ?? [];
        last = {
          ...variant,
          materials: materials.map(({ materialId, quantity }) => ({
            materialId,
            quantity,
          })),
          tiers: [],
        };
        entry.variants.push(last);
      }
      last.tiers.push(tier);
    }
    return [...found.values()];
  }

  /** `false`: the ID already exists. */
  async insertService(tx: Transaction, tenantId: string, service: ServiceRow) {
    const inserted = await tx
      .insert(services)
      .values({ ...service, tenantId })
      .onConflictDoNothing()
      .returning({ id: services.id });
    return inserted.length > 0;
  }

  /** `false`: this Tenant has no such Service. */
  async updateService(
    tx: Transaction,
    tenantId: string,
    { id, name, retired }: ServiceRow,
  ) {
    const updated = await tx
      .update(services)
      .set({ name, retired })
      .where(and(eq(services.tenantId, tenantId), eq(services.id, id)))
      .returning({ id: services.id });
    return updated.length > 0;
  }

  /**
   * Makes the variants exactly these. A variant that stays keeps its ID.
   * `false`: a variant ID belongs to another Service.
   */
  async replaceVariants(
    tx: Transaction,
    tenantId: string,
    serviceId: string,
    variants: Variant[],
  ) {
    const ids = variants.map((variant) => variant.id);
    await tx
      .delete(serviceVariants)
      .where(
        and(
          eq(serviceVariants.tenantId, tenantId),
          eq(serviceVariants.serviceId, serviceId),
          notInArray(serviceVariants.id, ids),
        ),
      );

    for (const [
      position,
      { id, tiers, materials, ...options },
    ] of variants.entries()) {
      const saved = await tx
        .insert(serviceVariants)
        .values({ id, tenantId, serviceId, position, ...options })
        .onConflictDoUpdate({
          target: serviceVariants.id,
          set: { position, ...options },
          setWhere: and(
            eq(serviceVariants.tenantId, tenantId),
            eq(serviceVariants.serviceId, serviceId),
          ),
        })
        .returning({ id: serviceVariants.id });
      if (saved.length === 0) {
        return false;
      }
      await tx
        .delete(servicePriceTiers)
        .where(
          and(
            eq(servicePriceTiers.tenantId, tenantId),
            eq(servicePriceTiers.variantId, id),
          ),
        );
      await tx
        .insert(servicePriceTiers)
        .values(tiers.map((tier) => ({ ...tier, tenantId, variantId: id })));
      await tx
        .delete(serviceVariantMaterials)
        .where(
          and(
            eq(serviceVariantMaterials.tenantId, tenantId),
            eq(serviceVariantMaterials.variantId, id),
          ),
        );
      if (materials.length > 0) {
        await tx
          .insert(serviceVariantMaterials)
          .values(materials.map((use) => ({ ...use, tenantId, variantId: id })));
      }
    }
    return true;
  }
}
