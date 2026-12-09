import { convertFile } from "../convert-file"
import { csv } from "./fixtures"

const products = (result: ReturnType<typeof convertFile>) =>
  result.products.map((parsed) =>
    parsed.kind === "product"
      ? {
          handle: parsed.product.handle,
          options: parsed.product.options,
          variants: parsed.product.variants.map(({ sku, price, stock, options }) => ({ sku, price, stock, options })),
          images: parsed.product.images,
          categories: parsed.product.categories,
          warnings: parsed.warnings,
        }
      : { [parsed.kind]: parsed.reason },
  )

describe("WooCommerce export", () => {
  const HEADERS = ["ID", "Type", "SKU", "Name", "Published", "Description", "Stock", "Sale price", "Regular price",
    "Categories", "Images", "Parent", "Weight (lbs)", "Attribute 1 name", "Attribute 1 value(s)", "Attribute 2 name", "Attribute 2 value(s)"]

  it("joins variations to their parent and drops an attribute left as any value", () => {
    const result = convertFile(
      "woocommerce",
      csv(HEADERS, [
        { ID: "44", Type: "variable", SKU: "tee", Name: "V-Neck Tee", Published: "1", Categories: "Clothing > Tshirts, Sale",
          Images: "https://e.com/tee.jpg", "Attribute 1 name": "Color", "Attribute 1 value(s)": "Red, Blue",
          "Attribute 2 name": "Size", "Attribute 2 value(s)": "S, M", "Weight (lbs)": ".5" },
        { ID: "45", Type: "variation", SKU: "tee-red", Name: "V-Neck Tee - Red", Parent: "tee", "Regular price": "20",
          Stock: "4", "Attribute 1 name": "Color", "Attribute 1 value(s)": "Red", "Attribute 2 name": "Size" },
        { ID: "46", Type: "variation", SKU: "tee-blue", Name: "V-Neck Tee - Blue", Parent: "id:44", "Regular price": "15",
          "Sale price": "12", "Attribute 1 name": "Color", "Attribute 1 value(s)": "Blue", "Attribute 2 name": "Size" },
        { ID: "47", Type: "simple, downloadable, virtual", SKU: "album", Name: "Album", Published: "1", "Regular price": "15" },
        { ID: "48", Type: "grouped", SKU: "set", Name: "Logo Set" },
        { ID: "49", Type: "variation", SKU: "lost", Name: "Lost", Parent: "gone", "Regular price": "1" },
      ]),
    )

    expect(products(result)).toEqual([
      {
        handle: "v-neck-tee",
        options: [{ title: "Color", values: ["Red", "Blue"] }],
        variants: [
          { sku: "tee-red", price: 20, stock: 4, options: { Color: "Red" } },
          { sku: "tee-blue", price: 15, stock: null, options: { Color: "Blue" } },
        ],
        images: ["https://e.com/tee.jpg"],
        categories: [["Clothing", "Tshirts"], ["Sale"]],
        warnings: [],
      },
      { handle: "album", options: [], variants: [{ sku: "album", price: 15, stock: null, options: {} }], images: [], categories: [], warnings: [] },
      { skip: "Grouped products aren't imported" },
      { error: "The variation's parent \"gone\" isn't in the file" },
    ])
    const tee = result.products[0]
    expect(tee.kind === "product" && tee.product.variants[0].weight).toBe(226.8)
  })
})

describe("Magento export", () => {
  const HEADERS = ["sku", "store_view_code", "product_type", "categories", "name", "url_key", "price", "qty",
    "base_image", "additional_images", "configurable_variations", "configurable_variation_labels", "product_online"]

  it("builds configurable products from their children and joins image paths to the image address", () => {
    const result = convertFile(
      "magento",
      csv(HEADERS, [
        { sku: "VT-S", product_type: "simple", name: "Top S", price: "58", qty: "10", base_image: "/v/t/vt-s.jpg" },
        { sku: "VT-M", product_type: "simple", name: "Top M", price: "60", qty: "5" },
        { sku: "VT-M", store_view_code: "fr", product_type: "simple", name: "Haut M" },
        { sku: "VT", product_type: "configurable", name: "Jillian Top", url_key: "jillian-top", price: "58",
          categories: "Default Category/Tops/Shirts,Default Category/Sale", base_image: "/v/t/vt.jpg",
          configurable_variations: "sku=VT-S,fashion_size=S|sku=VT-M,fashion_size=M",
          configurable_variation_labels: "fashion_size=Size", product_online: "1" },
        { sku: "BUNDLE", product_type: "bundle", name: "Kit", price: "1" },
      ]),
      undefined,
      { strict: true, imageBaseUrl: "https://shop.example.com/media/catalog/product/" },
    )

    expect(products(result)).toEqual([
      {
        handle: "jillian-top",
        options: [{ title: "Size", values: ["S", "M"] }],
        variants: [
          { sku: "VT-S", price: 58, stock: 10, options: { Size: "S" } },
          { sku: "VT-M", price: 60, stock: 5, options: { Size: "M" } },
        ],
        images: [
          "https://shop.example.com/media/catalog/product/v/t/vt.jpg",
          "https://shop.example.com/media/catalog/product/v/t/vt-s.jpg",
        ],
        categories: [["Tops", "Shirts"], ["Sale"]],
        warnings: [],
      },
      { skip: "Bundle products aren't imported" },
    ])
  })

  it("skips image paths when there is no image address", () => {
    const result = convertFile(
      "magento",
      csv(HEADERS, [{ sku: "A", product_type: "simple", name: "A", price: "1", base_image: "/a/a.jpg" }]),
    )

    expect(products(result)[0]).toMatchObject({
      images: [],
      warnings: ['1 image path skipped, such as "/a/a.jpg": upload the file again with the old store\'s image address'],
    })
  })
})

describe("Wix export", () => {
  it("reads the current export, with media rows and swatch choices", () => {
    const result = convertFile(
      "wix",
      csv(["handle", "fieldType", "name", "visible", "plainDescription", "media", "price", "strikethroughPrice", "inventory",
        "sku", "productOptionName1", "productOptionType1", "productOptionChoices1"], [
        { handle: "Product_1", fieldType: "PRODUCT", name: "Tote Bag", visible: "TRUE",
          media: "aaaaaa_00000000000000000000000000000001~mv2.jpg", productOptionName1: "Color",
          productOptionChoices1: "#800080:purple;#FFFFFF:white" },
        { handle: "Product_1", fieldType: "VARIANT", price: "20", inventory: "12", sku: "TOTE-W", productOptionChoices1: "#FFFFFF:white" },
        { handle: "Product_1", fieldType: "VARIANT", price: "22", inventory: "OUT_OF_STOCK", sku: "TOTE-P", productOptionChoices1: "#800080:purple" },
        { handle: "Product_1", fieldType: "MEDIA", media: "https://e.com/tote-2.jpg" },
      ]),
    )

    expect(products(result)).toEqual([
      {
        handle: "tote-bag",
        options: [{ title: "Color", values: ["white", "purple"] }],
        variants: [
          { sku: "TOTE-W", price: 20, stock: 12, options: { Color: "white" } },
          { sku: "TOTE-P", price: 22, stock: 0, options: { Color: "purple" } },
        ],
        images: [
          "https://static.wixstatic.com/media/aaaaaa_00000000000000000000000000000001~mv2.jpg",
          "https://e.com/tote-2.jpg",
        ],
        categories: [],
        warnings: [],
      },
    ])
  })

  it("reads the older export: surcharges, rgb swatches and a SKU shared by every variant", () => {
    const result = convertFile(
      "wix",
      csv(["handleId", "fieldType", "name", "description", "productImageUrl", "collection", "sku", "price", "surcharge",
        "visible", "inventory", "productOptionName1", "productOptionType1", "productOptionDescription1"], [
        { handleId: "product_1", fieldType: "Product", name: "Lounge Set", collection: "Home;Offers", price: "14.99",
          visible: "TRUE", inventory: "InStock", productOptionName1: "Color",
          productOptionDescription1: "rgb(250,120,0):Orange;#ffc0cb:Pink" },
        { handleId: "product_1", fieldType: "Variant", sku: "LS1", surcharge: "5", inventory: "8", productOptionDescription1: "rgb(250,120,0):Orange" },
        { handleId: "product_1", fieldType: "Variant", sku: "LS1", inventory: "InStock", productOptionDescription1: "#ffc0cb:Pink" },
      ]),
    )

    expect(products(result)).toEqual([
      {
        handle: "lounge-set",
        options: [{ title: "Color", values: ["Orange", "Pink"] }],
        variants: [
          { sku: "LS1-orange", price: 19.99, stock: 8, options: { Color: "Orange" } },
          { sku: "LS1-pink", price: 14.99, stock: null, options: { Color: "Pink" } },
        ],
        images: [],
        categories: [["Home"], ["Offers"]],
        warnings: ['The variants shared the SKU "LS1"; each got it followed by its options'],
      },
    ])
  })
})

describe("OpenCart export", () => {
  it("matches language-suffixed columns and stops at the workbook's next sheet", () => {
    const bytes = Buffer.from(
      [
        "product_id,name(en-gb),categories,sku,quantity,model,image_name,price,weight,weight_unit,status,description(en-gb),tags(en-gb),subtract",
        '53,Sample Lamp,"62,63",,4,LAMP-1,catalog/lamp.jpg,12.00,1.00,kg,true,<p>Bright</p>,"home, light",true',
        "54,Draft Thing,,DT-1,0,DT,,9.50,0,kg,false,,,false",
        "product_id,image,sort_order",
        "53,catalog/lamp-2.jpg,1",
      ].join("\n"),
    )
    const result = convertFile("opencart", bytes, undefined, { strict: true, imageBaseUrl: "https://shop.example.com/image/" })

    expect(result.mapping).toMatchObject({ name: "name(en-gb)", description: "description(en-gb)", tags: "tags(en-gb)" })
    expect(products(result)).toEqual([
      {
        handle: "sample-lamp",
        options: [],
        variants: [{ sku: "LAMP-1", price: 12, stock: 4, options: {} }],
        images: ["https://shop.example.com/image/catalog/lamp.jpg"],
        categories: [],
        warnings: ["Categories are exported as ids, not names, so they weren't imported"],
      },
      { handle: "draft-thing", options: [], variants: [{ sku: "DT-1", price: 9.5, stock: 0, options: {} }], images: [], categories: [], warnings: [] },
    ])
    const bulb = result.products[0]
    expect(bulb.kind === "product" && bulb.product.variants[0].weight).toBe(1000)
  })

  it("reads another language's column names and category names", () => {
    const result = convertFile(
      "opencart",
      csv(["Product id", "Model", "Sku", "Quantity", "Image", "Price", "Status", "Name (bg)", "Category (bg)", "Extra images", "SEO keyword"], [
        { "Product id": "", Model: "TP-1", Quantity: "1", Image: "https://example.com/tp.jpg", Price: "10.5", Status: "1",
          "Name (bg)": "Тестов продукт", "Category (bg)": "Категория|Подкатегория", "Extra images": "https://example.com/tp-a.jpg|https://example.com/tp-b.jpg", "SEO keyword": "test-product-bg" },
      ]),
    )

    expect(products(result)).toEqual([
      {
        handle: "test-product-bg",
        options: [],
        variants: [{ sku: "TP-1", price: 10.5, stock: 1, options: {} }],
        images: ["https://example.com/tp.jpg", "https://example.com/tp-a.jpg", "https://example.com/tp-b.jpg"],
        categories: [["Категория"], ["Подкатегория"]],
        warnings: [],
      },
    ])
  })
})

describe("BigCommerce export", () => {
  const HEADERS = ["Item Type", "Product ID", "Product Name", "Product Type", "Product Code/SKU", "Product Description",
    "Price", "Sale Price", "Product Weight", "Product Visible?", "Track Inventory", "Current Stock Level", "Category",
    "Product Image ID - 1", "Product Image File - 1", "Product Image ID - 2", "Product Image File - 2", "Product URL"]

  it("reads SKU rows' options and skips rules", () => {
    const result = convertFile(
      "bigcommerce",
      csv(HEADERS, [
        { "Item Type": "Product", "Product ID": "77", "Product Name": "Denim Shirt", "Product Code/SKU": "DS", Price: "24.5",
          "Product Visible?": "Y", "Track Inventory": "by option", Category: "Shop All/Shirts;Sale",
          "Product Image File - 1": "https://cdn.example.com/ds.jpg", "Product URL": "/denim-shirt/" },
        { "Item Type": "SKU", "Product Name": "[RB]Size=Small,[CS]Color=Blue:#0000FF", "Product Code/SKU": "DS-S-B", "Current Stock Level": "3" },
        { "Item Type": "SKU", "Product Name": "[RB]Size=Large,[CS]Color=Blue:#0000FF", "Product Code/SKU": "DS-L-B", Price: "26", "Current Stock Level": "0" },
        { "Item Type": "Rule", "Product Name": "[RB]Size=Large" },
        { "Item Type": "Product", "Product Name": "Mug", "Product Code/SKU": "MUG", Price: "8", "Product Visible?": "N", "Track Inventory": "none" },
      ]),
    )

    expect(products(result)).toEqual([
      {
        handle: "denim-shirt",
        options: [
          { title: "Size", values: ["Small", "Large"] },
          { title: "Color", values: ["Blue"] },
        ],
        variants: [
          { sku: "DS-S-B", price: 24.5, stock: 3, options: { Size: "Small", Color: "Blue" } },
          { sku: "DS-L-B", price: 26, stock: 0, options: { Size: "Large", Color: "Blue" } },
        ],
        images: ["https://cdn.example.com/ds.jpg"],
        categories: [["Shop All", "Shirts"], ["Sale"]],
        warnings: ["1 product rule (price or weight changes per option) not imported"],
      },
      { handle: "mug", options: [], variants: [{ sku: "MUG", price: 8, stock: null, options: {} }], images: [], categories: [], warnings: [] },
    ])
  })
})

describe("review cases", () => {
  it("imports the regular price when a WooCommerce product is on sale, and keeps parent-managed stock visible", () => {
    const result = convertFile(
      "woocommerce",
      csv(["Type", "SKU", "Name", "Stock", "Regular price", "Sale price", "Parent", "Attribute 1 name", "Attribute 1 value(s)"], [
        { Type: "variable", SKU: "p", Name: "Parent", Stock: "9", "Attribute 1 name": "Size" },
        { Type: "variation", SKU: "p-s", Name: "Parent - S", Stock: "parent", "Regular price": "10", "Sale price": "8",
          Parent: "p", "Attribute 1 name": "Size", "Attribute 1 value(s)": "S" },
      ]),
    )

    expect(result.products[0]).toMatchObject({
      kind: "product",
      warnings: ["Stock was managed on the parent product, so the variations were imported without stock"],
      product: { status: "published", variants: [{ price: 10, sale_price: 8, stock: null }] },
    })
  })

  it("drops weights whose unit an export doesn't give", () => {
    const result = convertFile(
      "bigcommerce",
      csv(["Item Type", "Product Name", "Price", "Product Weight", "Product Image File - 1", "Product Image URL - 1"], [
        { "Item Type": "Product", "Product Name": "Box", Price: "3", "Product Weight": "2",
          "Product Image File - 1": "a/b/box.jpg", "Product Image URL - 1": "https://cdn.example.com/box.jpg" },
      ]),
    )

    expect(result.products[0]).toMatchObject({
      kind: "product",
      warnings: ["Weights weren't imported: the export doesn't say their unit"],
      product: { images: ["https://cdn.example.com/box.jpg"], variants: [{ weight: null }] },
    })
  })

  it("serves every Wix media id from Wix, with or without an extension", () => {
    const result = convertFile(
      "wix",
      csv(["handle", "fieldType", "name", "price", "media"], [
        { handle: "p", fieldType: "PRODUCT", name: "Print", price: "5", media: "nsplsh_abc123~mv2;bbbbbb_0000;//cdn.example.com/x.jpg" },
      ]),
    )

    expect(result.products[0]).toMatchObject({
      product: {
        images: [
          "https://static.wixstatic.com/media/nsplsh_abc123~mv2",
          "https://static.wixstatic.com/media/bbbbbb_0000",
          "https://cdn.example.com/x.jpg",
        ],
      },
    })
  })
})
