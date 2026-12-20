import { readFileSync, existsSync } from "node:fs";
const stages = ["T2", "T4", "T5"];
const stage = process.argv[2];
if (!stages.includes(stage)) throw Error("Specify T2, T4 or T5");
const files = {
  T2: ["login.php", "session.php", "admin/categories.php", "shop/products.php"],
  T4: [
    "admin/products.php",
    "admin/order.php",
    "admin/users.php",
    "shop/checkout.php",
    "user/activate.php",
  ],
  T5: ["admin/report.php", "shop/orders.php", "user/profile.php"],
};
const checklist = readFileSync("docs/requirements/checkpoints.md", "utf8");
for (const s of stages.slice(0, stages.indexOf(stage) + 1)) {
  const entries = checklist
    .split("\n")
    .filter((r) => r.startsWith("| " + s + "-"));
  if (entries.length !== { T2: 4, T4: 13, T5: 3 }[s])
    throw Error("Check scope of " + s);
  for (const name of files[s])
    if (!existsSync("final-api/" + name)) throw Error("Missing " + name);
  console.log(entries.join("\n"));
}
console.log(
  "Scope files present. Review the live flows, test report and submission documents separately.",
);
