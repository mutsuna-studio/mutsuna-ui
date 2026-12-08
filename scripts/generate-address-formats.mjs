// Extract the UI fields from commerceguys/addressing, not postal validation patterns.
// Usage: node scripts/generate-address-formats.mjs /path/to/commerceguys/addressing
import { readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";

const source = process.argv[2];
if (!source) throw new Error("Pass the upstream commerceguys/addressing checkout.");
const output = new URL("../src/lib/address-input/", import.meta.url);
const formats = await readFile(join(source, "src/AddressFormat/AddressFormatRepository.php"), "utf8");
const names = JSON.parse(await readFile(join(source, "resources/country/en.json"), "utf8"));
const japan = JSON.parse(await readFile(join(source, "resources/subdivision/JP.json"), "utf8"));
const fields = new Set(["administrativeArea", "locality", "dependentLocality", "postalCode", "sortingCode", "addressLine1", "addressLine2", "addressLine3"]);
const genericFormat = formats.match(/'format' => "([^"]+)"/)?.[1];
if (!genericFormat) throw new Error("The upstream default address format was not found.");
const records = new Map();
for (const [, code, block] of formats.matchAll(/^ {12}'([A-Z]{2})' => \[\n([\s\S]*?)^ {12}\],/gm)) {
  const format = block.match(/'local_format' => "([^"]+)"/)?.[1] ?? block.match(/'format' => "([^"]+)"/)?.[1] ?? genericFormat;
  const order = [...new Set([...format.matchAll(/%(\w+)/g)].map((match) => match[1]).filter((key) => fields.has(key)))];
  const requiredList = block.match(/'required_fields' => \[([\s\S]*?)\]/)?.[1];
  const required = requiredList === undefined
    ? ["addressLine1", "locality"]
    : [...requiredList.matchAll(/'(\w+)'/g)].map((match) => match[1]);
  const type = (key) => block.match(new RegExp("'" + key + "_type' => '(\\w+)'"))?.[1];
  records.set(code, [order, required.filter((key) => order.includes(key)), type("administrative_area") ?? "", type("locality") ?? "", type("dependent_locality") ?? "", type("postal_code") ?? ""]);
}
if (records.size < 200 || !records.has("JP") || !records.has("US")) throw new Error("Unexpected upstream format coverage.");
if (Object.values(japan.subdivisions).length !== 47) throw new Error("Unexpected Japan prefecture metadata.");
const encode = (data) => JSON.stringify(data);
const countries = Object.fromEntries([...new Set([...Object.keys(names), ...records.keys()])].sort().map((code) => [code, names[code] ?? code]));
const header = "// Generated from commerceguys/addressing v2.3.3 (MIT). See address-format.LICENSE.txt.\n";
const variants = [...records.entries()].sort().map(([code, record]) => "  " + encode(code) + ": " + encode(record) + ",").join("\n");
await writeFile(new URL("address-format-data.ts", output), header +
  "export const countryNames = " + encode(countries) + " as Record<string, string>;\n\n" +
  "export const regionFormats = {\n" + variants + "\n} as const;\n\n" +
  "export const japanesePrefectures = " + encode(Object.entries(japan.subdivisions).sort(([a], [b]) => a.localeCompare(b)).map(([, { local_name, name }]) => ({ value: local_name, name }))) + ";\n");
await writeFile(new URL("address-format.LICENSE.txt", output), await readFile(join(source, "LICENSE")));
