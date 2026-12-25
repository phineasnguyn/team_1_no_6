// Build a self-contained review file without an API, a server, or a network dependency.
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
const base = fileURLToPath(new URL("./", import.meta.url));
const root = resolve(base, "../..");
const deps = resolve(root, "final-frontend/node_modules");
const read = (f) => readFileSync(resolve(base, f), "utf8");
const json = (value) => JSON.stringify(value).replaceAll("<", "\\u003c");
const vue = read(deps + "/vue/dist/vue.global.prod.js");
const license = ["vue", "@lucide/vue"]
  .map((lib) => read(deps + "/" + lib + "/LICENSE"))
  .join("\n");
const icons = {};
for (const name of "shopping-bag search arrow-up-right arrow-right arrow-left arrow-down check x copy plus minus zoom-in sliders-horizontal thermometer-snowflake chevron-down chevron-left chevron-right trash user-round circle-check log-out clipboard-list package calendar-days store layers grid-2x2 list-filter info".split(
  " ",
)) {
  const mod = await import(
    pathToFileURL(deps + "/@lucide/vue/dist/esm/icons/" + name + ".mjs")
  );
  icons[name] = mod.__iconData.node;
}
const pictures = {};
for (const id of [12, 13, 26]) {
  pictures[id] =
    "data:image/jpeg;base64," +
    readFileSync(
      resolve(root, "final-api/web/collection/" + id + ".jpg"),
    ).toString("base64");
}
const enabled = ["system"];
const components = [];
const templates = { system: read("studio.html") };
const styles = [read("system.css")];
const scripts = [read("studio.js")];
const html = templates.system
  .replace("<!--SCREENS-->", components.join("\n"))
  .replace(/<ic ([^>]*?)\/>/g, "<ic $1></ic>");
const boot = `
const ENABLED=${json(enabled)}, PICS=${json(pictures)}, ICONS=${json(icons)}
${scripts.join("\n")}
const App = Vue.createApp({
 setup(){
 const studio=useStudio()
 const money=v=>new Intl.NumberFormat('vi-VN').format(v)+' đ'
 const context={...studio,money,pics:PICS,demoSize:Vue.ref('')}
 return context
 }
})
App.component("ic",{props:{name:String},setup(props){return ()=>Vue.h('svg',{width:20,height:20,viewBox:'0 0 24 24',fill:'none',stroke:'currentColor','stroke-width':1.6,'stroke-linecap':'round','stroke-linejoin':'round','aria-hidden':'true'},ICONS[props.name].map(([el,opts])=>Vue.h(el,opts)))}})
App.mount('#app')`;
const out = resolve(root, "output/atelier");
mkdirSync(out, { recursive: true });
const doc =
  '<!doctype html><html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="referrer" content="no-referrer"><title>Nordic Atelier · The Winter Prince</title><style>' +
  styles.join("\n") +
  "</style></head><body>" +
  html +
  "<!--\n" +
  license.replaceAll("--", "—") +
  "\n--><script>" +
  vue.replace(/<\/script/gi, "<\\/script") +
  "</script><script>" +
  boot.replace(/<\/script/gi, "<\\/script") +
  "</script></body></html>";
writeFileSync(resolve(out, "Nordic-Atelier.html"), doc);
console.log(
  "output/atelier/Nordic-Atelier.html",
  Math.round(Buffer.byteLength(doc) / 1024),
  "KiB",
);
