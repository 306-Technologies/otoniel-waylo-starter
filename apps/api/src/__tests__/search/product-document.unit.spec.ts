import { toMetadataFacets } from "../../search/helpers/metadata";
import { toOptionValues } from "../../search/helpers/option-values";
import { isInStock } from "../../search/helpers/stock";
import { toVariantCodes } from "../../search/helpers/variant-codes";

const level = (
  location_id: string,
  stocked_quantity: number,
  reserved_quantity = 0,
) => ({ location_id, stocked_quantity, reserved_quantity });

const stockedVariant = (
  levels: ReturnType<typeof level>[],
  required_quantity = 1,
) => ({
  manage_inventory: true,
  inventory_items: [
    { required_quantity, inventory: { location_levels: levels } },
  ],
});

const channelAt = (...locationIds: string[]) => ({
  id: "sc_1",
  stock_locations: locationIds.map((id) => ({ id })),
});

describe("product search document fields", () => {
  it("indexes every variant's SKU and barcodes", () => {
    const codes = toVariantCodes([
      { sku: " PN-1001 ", barcode: "4006381333931", ean: null, upc: "" },
      { sku: "PN-1002", barcode: null, ean: "4006381333931", upc: "0123" },
      { sku: null },
      null,
    ]);

    expect(codes).toEqual({
      skus: ["PN-1001", "PN-1002"],
      barcodes: ["4006381333931", "0123"],
    });
    expect(toVariantCodes(null)).toEqual({ skus: [], barcodes: [] });
  });

  it("indexes the selected metadata keys only", () => {
    const facets = toMetadataFacets({
      brand: " Acme ",
      manufacturer: ["Acme GmbH", "Acme GmbH", 42, { nested: true }],
      internal_note: "never indexed",
    });

    expect(facets).toEqual({
      metadata_brand: ["Acme"],
      metadata_manufacturer: ["Acme GmbH", "42"],
    });
    expect(toMetadataFacets(null)).toEqual({
      metadata_brand: [],
      metadata_manufacturer: [],
    });
  });

  it("leaves Medusa's default option out of option values", () => {
    const values = toOptionValues([
      { title: "Default option", values: [{ value: "Default option value" }] },
      { title: "Size", values: [{ value: "M8" }] },
    ]);

    expect(values).toEqual(["Size:M8"]);
  });

  describe("in_stock", () => {
    const channel = [channelAt("sloc_1")];

    it("counts stock at the sales channel's locations only", () => {
      expect(isInStock([stockedVariant([level("sloc_2", 10)])], channel)).toBe(
        false,
      );
      expect(
        isInStock(
          [
            stockedVariant([level("sloc_2", 10)]),
            stockedVariant([level("sloc_1", 1)]),
          ],
          channel,
        ),
      ).toBe(true);
    });

    it("subtracts reservations from stocked quantities", () => {
      expect(
        isInStock([stockedVariant([level("sloc_1", 5, 5)])], channel),
      ).toBe(false);
    });

    it("needs every inventory item of a kit to cover its required quantity", () => {
      expect(
        isInStock([stockedVariant([level("sloc_1", 3)], 4)], channel),
      ).toBe(false);
      expect(
        isInStock(
          [
            {
              manage_inventory: true,
              inventory_items: [
                {
                  required_quantity: 2,
                  inventory: { location_levels: [level("sloc_1", 2)] },
                },
                { required_quantity: 1, inventory: { location_levels: [] } },
              ],
            },
          ],
          channel,
        ),
      ).toBe(false);
    });

    it("accepts a fractional required quantity", () => {
      expect(
        isInStock([stockedVariant([level("sloc_1", 1, 0.5)], 0.5)], channel),
      ).toBe(true);
      expect(
        isInStock([stockedVariant([level("sloc_1", 1, 0.75)], 0.5)], channel),
      ).toBe(false);
    });

    it("treats a variant without managed inventory as in stock", () => {
      expect(
        isInStock([{ manage_inventory: false, inventory_items: [] }], []),
      ).toBe(true);
    });

    it("is false for a managed variant with no inventory item", () => {
      expect(
        isInStock([{ manage_inventory: true, inventory_items: [] }], channel),
      ).toBe(false);
      expect(isInStock(null, null)).toBe(false);
    });

    it("reads quantities returned as strings", () => {
      expect(
        isInStock(
          [
            {
              manage_inventory: true,
              inventory_items: [
                {
                  required_quantity: 1,
                  inventory: {
                    location_levels: [
                      {
                        location_id: "sloc_1",
                        stocked_quantity: "3",
                        reserved_quantity: "2",
                      },
                    ],
                  },
                },
              ],
            },
          ],
          channel,
        ),
      ).toBe(true);
    });
  });
});
