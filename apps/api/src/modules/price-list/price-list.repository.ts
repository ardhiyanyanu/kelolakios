import { Injectable } from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import { and, asc, eq, ne, notInArray } from 'drizzle-orm';
import type { Database } from '../../db/database.js';
import { isUnknownReference } from '../../db/foreign-key.js';
import type { Transaction } from '../../db/transaction.js';
import {
  categories,
  GOODS_CATEGORY_KEY,
  goodsPrices,
  SERVICE_CATEGORY_KEY,
  servicePriceTiers,
  services,
  serviceVariantMaterials,
  serviceVariants,
  VARIANT_MACHINE_KEY,
} from './price-list.schema.js';

type ServiceRow = Pick<
  typeof services.$inferSelect,
  'id' | 'name' | 'retired' | 'categoryId'
>;
type Category = Omit<
  typeof categories.$inferSelect,
  'tenantId' | 'seq' | 'createdAt'
>;
type GoodsPrice = Pick<
  typeof goodsPrices.$inferSelect,
  'price' | 'categoryId'
>;
type Variant = Pick<
  typeof serviceVariants.$inferSelect,
  'id' | 'paperSize' | 'colour' | 'sides'
> & {
  machine: {
    machineId: string;
    counter: NonNullable<typeof serviceVariants.$inferSelect.counter>;
    clicks: number;
  } | null;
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

  /** The oldest first. */
  listCategories(
    tenantId: string,
    tx: Database | Transaction = this.db,
  ): Promise<Category[]> {
    return tx
      .select({
        id: categories.id,
        name: categories.name,
        colour: categories.colour,
        icon: categories.icon,
        retired: categories.retired,
      })
      .from(categories)
      .where(eq(categories.tenantId, tenantId))
      .orderBy(asc(categories.seq));
  }

  /** Leaves out those whose ID or name is taken. */
  async insertCategories(
    tenantId: string,
    added: Category[],
    tx: Database | Transaction = this.db,
  ) {
    await tx
      .insert(categories)
      .values(added.map((category) => ({ ...category, tenantId })))
      .onConflictDoNothing();
  }

  async categoryNameIsTaken(
    tenantId: string,
    name: string,
    byOtherThan: string,
  ) {
    const found = await this.db
      .select({ id: categories.id })
      .from(categories)
      .where(
        and(
          eq(categories.tenantId, tenantId),
          eq(categories.name, name),
          ne(categories.id, byOtherThan),
        ),
      );
    return found.length > 0;
  }

  /** `false`: this Tenant has no such Category. */
  async updateCategory(tenantId: string, { id, ...changes }: Category) {
    const updated = await this.db
      .update(categories)
      .set(changes)
      .where(and(eq(categories.tenantId, tenantId), eq(categories.id, id)))
      .returning({ id: categories.id });
    return updated.length > 0;
  }

  async goodsPrices(
    tenantId: string,
    tx: Database | Transaction = this.db,
  ): Promise<Map<string, GoodsPrice>> {
    const rows = await tx
      .select({
        id: goodsPrices.goodsId,
        price: goodsPrices.price,
        categoryId: goodsPrices.categoryId,
      })
      .from(goodsPrices)
      .where(eq(goodsPrices.tenantId, tenantId));
    return new Map(rows.map(({ id, ...row }) => [id, row]));
  }

  /** `false`: this Tenant has no such Category. */
  async saveGoodsPrice(
    tx: Transaction,
    tenantId: string,
    goodsId: string,
    { price, categoryId }: GoodsPrice,
  ) {
    try {
      await tx
        .insert(goodsPrices)
        .values({ goodsId, tenantId, price, categoryId })
        .onConflictDoUpdate({
          target: goodsPrices.goodsId,
          set: { price, categoryId },
          setWhere: eq(goodsPrices.tenantId, tenantId),
        });
      return true;
    } catch (error) {
      if (isUnknownReference(error, GOODS_CATEGORY_KEY)) return false;
      throw error;
    }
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
          categoryId: services.categoryId,
        },
        variant: {
          id: serviceVariants.id,
          paperSize: serviceVariants.paperSize,
          colour: serviceVariants.colour,
          sides: serviceVariants.sides,
        },
        machine: {
          machineId: serviceVariants.machineId,
          counter: serviceVariants.counter,
          clicks: serviceVariants.clicks,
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
    for (const { service, variant, machine, tier } of rows) {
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
          machine: machine.machineId === null ? null : (machine as Variant['machine']),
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

  /** `no-category`: this Tenant has no such Category. */
  async insertService(
    tx: Transaction,
    tenantId: string,
    service: ServiceRow,
  ): Promise<'saved' | 'id-exists' | 'no-category'> {
    try {
      const inserted = await tx
        .insert(services)
        .values({ ...service, tenantId })
        .onConflictDoNothing()
        .returning({ id: services.id });
      return inserted.length > 0 ? 'saved' : 'id-exists';
    } catch (error) {
      if (isUnknownReference(error, SERVICE_CATEGORY_KEY)) return 'no-category';
      throw error;
    }
  }

  /** `no-category`: this Tenant has no such Category. */
  async updateService(
    tx: Transaction,
    tenantId: string,
    { id, name, retired, categoryId }: ServiceRow,
  ): Promise<'saved' | 'not-found' | 'no-category'> {
    try {
      const updated = await tx
        .update(services)
        .set({ name, retired, categoryId })
        .where(and(eq(services.tenantId, tenantId), eq(services.id, id)))
        .returning({ id: services.id });
      return updated.length > 0 ? 'saved' : 'not-found';
    } catch (error) {
      if (isUnknownReference(error, SERVICE_CATEGORY_KEY)) return 'no-category';
      throw error;
    }
  }

  /**
   * Makes the variants exactly these. A variant that stays keeps its ID.
   * `id-taken`: a variant ID belongs to another Service. `no-machine`: this
   * Tenant has no such machine, or the machine has no such counter.
   */
  async replaceVariants(
    tx: Transaction,
    tenantId: string,
    serviceId: string,
    variants: Variant[],
  ): Promise<'saved' | 'id-taken' | 'no-machine'> {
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
      { id, tiers, materials, machine, ...options },
    ] of variants.entries()) {
      const columns = {
        position,
        ...options,
        machineId: machine?.machineId ?? null,
        counter: machine?.counter ?? null,
        clicks: machine?.clicks ?? null,
      };
      try {
        const saved = await tx
          .insert(serviceVariants)
          .values({ id, tenantId, serviceId, ...columns })
          .onConflictDoUpdate({
            target: serviceVariants.id,
            set: columns,
            setWhere: and(
              eq(serviceVariants.tenantId, tenantId),
              eq(serviceVariants.serviceId, serviceId),
            ),
          })
          .returning({ id: serviceVariants.id });
        if (saved.length === 0) {
          return 'id-taken';
        }
      } catch (error) {
        if (isUnknownReference(error, VARIANT_MACHINE_KEY)) return 'no-machine';
        throw error;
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
    return 'saved';
  }
}
