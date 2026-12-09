const { resolve } = require("node:path");
const medusaVitePlugin = require("@medusajs/admin-vite-plugin").default;

it("registers company creation as a child of the companies list", async () => {
  const plugin = medusaVitePlugin({ sources: [resolve(__dirname, "..")] });
  const { code } = await plugin.load(plugin.resolveId("virtual:medusa/routes"));

  expect(code).toMatch(
    /path: "\/companies",\s+handle: \{[^}]*\.\.\.handle\d+ \},\s+children: \[\s+\{[^}]*path: "\/companies\/create"/,
  );
});

it("registers company drawers as children of the detail route", async () => {
  const plugin = medusaVitePlugin({ sources: [resolve(__dirname, "..")] });
  const { code } = await plugin.load(plugin.resolveId("virtual:medusa/routes"));

  expect(code).toMatch(
    /path: "\/companies\/:id",\s+handle: handle\d+,\s+loader: loader\d+,\s+children: \[[\s\S]*path: "\/companies\/:id\/edit"/,
  );
  expect(code).toMatch(
    /path: "\/companies\/:id",\s+handle: handle\d+,\s+loader: loader\d+,\s+children: \[[\s\S]*path: "\/companies\/:id\/edit-details"/,
  );
  expect(code).toMatch(
    /path: "\/companies\/:id",\s+handle: handle\d+,\s+loader: loader\d+,\s+children: \[[\s\S]*path: "\/companies\/:id\/addresses\/create"/,
  );
  expect(code).toMatch(
    /path: "\/companies\/:id",\s+handle: handle\d+,\s+loader: loader\d+,\s+children: \[[\s\S]*path: "\/companies\/:id\/employees\/create"/,
  );
  expect(code).toMatch(
    /path: "\/companies\/:id",\s+handle: handle\d+,\s+loader: loader\d+,\s+children: \[[\s\S]*path: "\/companies\/:id\/credit"/,
  );
});
