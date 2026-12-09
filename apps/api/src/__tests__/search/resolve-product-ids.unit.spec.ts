import type { SearchTypes } from "@medusajs/framework/types";

import { resolveProductIds } from "../../search/helpers/resolve-product-ids";

type GraphInput = {
  entity: string;
  fields: string[];
  filters: { id: string[] };
  withDeleted: boolean;
};

function contextReturning(rows: Record<string, unknown>[]) {
  const graph = jest.fn(async (_input: GraphInput) => ({ data: rows }));
  const context = {
    container: { query: { graph } },
  } as unknown as SearchTypes.SearchIngestionContext;
  return { graph, context };
}

describe("resolveProductIds", () => {
  it("returns every product sharing an option", async () => {
    const { graph, context } = contextReturning([
      { id: "opt_1", products: [{ id: "prod_1" }, { id: "prod_2" }] },
    ]);

    const ids = await resolveProductIds(
      { name: "product-option.updated", data: { id: "opt_1" } },
      context,
    );

    expect(ids).toEqual(["prod_1", "prod_2"]);
    expect(graph).toHaveBeenCalledWith({
      entity: "product_option",
      fields: ["products.id"],
      filters: { id: ["opt_1"] },
      withDeleted: false,
    });
  });

  it("reads a deleted option with its soft-deleted rows", async () => {
    const { graph, context } = contextReturning([
      { id: "opt_1", products: [{ id: "prod_1" }] },
    ]);

    const ids = await resolveProductIds(
      { name: "product-option.deleted", data: [{ id: "opt_1" }] },
      context,
    );

    expect(ids).toEqual(["prod_1"]);
    expect(graph.mock.calls[0][0].withDeleted).toBe(true);
  });

  it("returns every product behind an option value", async () => {
    const { graph, context } = contextReturning([
      {
        id: "optval_1",
        option: { products: [{ id: "prod_1" }, null, { id: "prod_3" }] },
      },
      { id: "optval_2", option: null },
    ]);

    const ids = await resolveProductIds(
      {
        name: "product-option-value.updated",
        data: [{ id: "optval_1" }, { id: "optval_2" }],
      },
      context,
    );

    expect(ids).toEqual(["prod_1", "prod_3"]);
    expect(graph.mock.calls[0][0].fields).toEqual(["option.products.id"]);
  });

  it("returns nothing for an option no product uses", async () => {
    const { context } = contextReturning([{ id: "opt_1", products: [] }]);

    const ids = await resolveProductIds(
      { name: "product-option.created", data: { id: "opt_1" } },
      context,
    );

    expect(ids).toEqual([]);
  });

  it("returns the products in an updated collection or type", async () => {
    const { graph, context } = contextReturning([
      { id: "pcol_1", products: [{ id: "prod_1" }, { id: "prod_2" }] },
    ]);

    const ids = await resolveProductIds(
      { name: "product-collection.updated", data: { id: "pcol_1" } },
      context,
    );
    const typeIds = await resolveProductIds(
      { name: "product-type.deleted", data: { id: "ptyp_1" } },
      context,
    );

    expect(ids).toEqual(["prod_1", "prod_2"]);
    expect(typeIds).toEqual(["prod_1", "prod_2"]);
    expect(graph.mock.calls[0][0].entity).toBe("product_collection");
    expect(graph.mock.calls[1][0]).toMatchObject({
      entity: "product_type",
      withDeleted: true,
    });
  });

  it("returns the products whose variants use a changed inventory level", async () => {
    const { graph, context } = contextReturning([
      {
        id: "ilev_1",
        inventory_item: {
          variants: [{ product_id: "prod_1" }, null, { product_id: "prod_2" }],
        },
      },
      { id: "ilev_2", inventory_item: null },
    ]);

    const ids = await resolveProductIds(
      {
        name: "inventory-level.updated",
        data: [{ id: "ilev_1" }, { id: "ilev_2" }],
      },
      context,
    );

    expect(ids).toEqual(["prod_1", "prod_2"]);
    expect(graph).toHaveBeenCalledWith({
      entity: "inventory_level",
      fields: ["inventory_item.variants.product_id"],
      filters: { id: ["ilev_1", "ilev_2"] },
      withDeleted: false,
    });
  });

  it("reads a deleted reservation with its soft-deleted rows", async () => {
    const { graph, context } = contextReturning([
      {
        id: "resitem_1",
        inventory_item: { variants: [{ product_id: "prod_1" }] },
      },
    ]);

    const ids = await resolveProductIds(
      {
        name: "reservation-item.deleted",
        data: [{ id: "resitem_1", order_id: "order_1" }],
      },
      context,
    );

    expect(ids).toEqual(["prod_1"]);
    expect(graph.mock.calls[0][0]).toMatchObject({
      entity: "reservation_item",
      withDeleted: true,
    });
  });

  it("returns the products with a value for a deleted attribute", async () => {
    const { graph, context } = contextReturning([
      {
        id: "pattr_1",
        values: [{ product_id: "prod_1" }, { product_id: "prod_2" }, null],
      },
    ]);

    const ids = await resolveProductIds(
      { name: "product-attribute.deleted", data: { id: "pattr_1" } },
      context,
    );

    expect(ids).toEqual(["prod_1", "prod_2"]);
    expect(graph).toHaveBeenCalledWith({
      entity: "product_attribute",
      fields: ["values.product_id"],
      filters: { id: ["pattr_1"] },
      withDeleted: true,
    });
  });

  it("re-indexes the product whose attribute values changed", async () => {
    const { graph, context } = contextReturning([]);

    const ids = await resolveProductIds(
      { name: "product.attribute-values-updated", data: { id: "prod_1" } },
      context,
    );

    expect(ids).toEqual(["prod_1"]);
    expect(graph).not.toHaveBeenCalled();
  });
});
