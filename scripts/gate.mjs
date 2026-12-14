import { gate } from "./workflow/gates.mjs";
try {
  gate(process.argv.slice(2));
} catch (error) {
  console.error("Winter · " + error.message);
  process.exitCode = 1;
}
