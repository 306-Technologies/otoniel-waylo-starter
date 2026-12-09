// Checks every event schema in docs/specs/events against docs/conventions/events.md:
// file name <entity>.<action>.v<N>.json, matching $id and title, a description,
// a valid JSON Schema 2020-12 document, and examples that pass the schema.
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import Ajv2020 from "ajv/dist/2020.js";
import addFormats from "ajv-formats";

const EVENTS_DIR = "docs/specs/events";
const FILE_NAME = /^([a-z0-9-]+)\.([a-z0-9-]+)\.v([1-9][0-9]*)\.json$/;
const DIALECT = "https://json-schema.org/draft/2020-12/schema";

const ajv = new Ajv2020({ strict: true, allErrors: true });
addFormats(ajv);

const files = readdirSync(EVENTS_DIR).filter((file) => file.endsWith(".json"));
const problems = [];

for (const file of files) {
  const report = (message) => problems.push(`${file}: ${message}`);
  const match = FILE_NAME.exec(file);

  if (!match) {
    report("name must be <entity>.<action>.v<N>.json");
    continue;
  }

  const [, entity, action, version] = match;
  const eventName = `${entity}.${action}`;
  const schema = JSON.parse(readFileSync(path.join(EVENTS_DIR, file), "utf8"));

  if (schema.$schema !== DIALECT) report(`$schema must be ${DIALECT}`);
  if (schema.$id !== `urn:waylo-commerce:event:${eventName}:v${version}`) {
    report(`$id must be urn:waylo-commerce:event:${eventName}:v${version}`);
  }
  if (schema.title !== eventName) report(`title must be ${eventName}`);
  if (!schema.description) report("description is required");
  if (!Array.isArray(schema.examples) || schema.examples.length === 0) {
    report("at least one example is required");
  }

  let validate;
  try {
    validate = ajv.compile(schema);
  } catch (error) {
    report(`invalid schema: ${error.message}`);
    continue;
  }

  for (const [index, example] of (schema.examples ?? []).entries()) {
    if (!validate(example)) {
      report(
        `example ${index} fails the schema: ${ajv.errorsText(validate.errors)}`,
      );
    }
  }
}

if (problems.length > 0) {
  console.error(problems.join("\n"));
  process.exit(1);
}

console.log(`Event schemas OK (${files.length})`);
