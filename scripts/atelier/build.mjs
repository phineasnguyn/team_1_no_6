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
const categories = [
  "Áo khoác",
  "Đồ len",
  "Quần",
  "Túi xách",
  "Phụ kiện",
  "Áo thun",
  "Giày",
];
const visible = JSON.parse(read("catalog.json")).filter(
  (p) => categories[p.category_id - 1],
);
for (const id of visible.map((p) => p.photo)) {
  pictures[id] =
    "data:image/jpeg;base64," +
    readFileSync(
      resolve(root, "final-api/web/collection/" + id + ".jpg"),
    ).toString("base64");
}
// Public fashion references and the optional personal listing have distinct sources.
function addSample(folder, file, item) {
  const data = readFileSync(resolve(folder, file));
  const png = file.endsWith(".png");
  if (
    data.length > 6000000 ||
    !(png
      ? data.subarray(0, 8).toString("hex") === "89504e470d0a1a0a"
      : data.subarray(0, 3).toString("hex") === "ffd8ff")
  )
    throw new Error("Tệp ảnh không đúng định dạng");
  pictures[item.photo] =
    "data:image/" +
    (png ? "png" : "jpeg") +
    ";base64," +
    data.toString("base64");
  visible.push({
    ...item,
    total: Object.values(item.sizes).reduce((n, v) => n + v, 0),
    test_range_c: null,
  });
}
const collection = process.env.ATELIER_CAMPAIGN;
if (collection) {
  addSample(collection, "grazia.png", {
    id: 21,
    photo: 121,
    campaign: true,
    name: "Áo len dáng dài Brume",
    description: "Len gân màu xám sương, cổ cao và tay dài ôm nhẹ.",
    category_id: 2,
    price_vnd: 890000,
    sizes: { S: 1, M: 3, L: 2, XL: 0 },
  });
  addSample(collection, "p2.jpg", {
    id: 22,
    photo: 122,
    campaign: true,
    name: "Áo khoác dạ Fjord",
    description: "Dáng dài, ve áo rộng và hai hàng khuy trên nền dạ xám than.",
    category_id: 1,
    price_vnd: 1890000,
    sizes: { S: 0, M: 3, L: 2, XL: 1 },
  });
  addSample(collection, "q1.jpg", {
    id: 23,
    photo: 123,
    campaign: true,
    name: "Áo len họa tiết Moss",
    description: "Những ô màu rêu và kem đan xen trên dáng áo rộng.",
    category_id: 2,
    price_vnd: 790000,
    sizes: { S: 1, M: 2, L: 4, XL: 1 },
  });
}
// A local-only sample is older than every catalog item in the default sort.
if (process.env.ATELIER_PHOTOS) {
  categories[8] = "Sơ mi";
  addSample(process.env.ATELIER_PHOTOS, "2.jpg", {
    id: 0,
    photo: 102,
    privateOnly: true,
    name: "Sơ mi Lumière",
    description: "Sơ mi sáng màu cổ rộng, phom thoải mái.",
    category_id: 9,
    price_vnd: 590000,
    sizes: { S: 2, M: 3, L: 2, XL: 1 },
  });
}
const enabled = ["lookbook", "system", "shop", "cart", "orders"];
const components = [
  read("shop.html"),
  read("cart.html"),
  read("orders.html"),
  read("lookbook.html"),
];
const templates = { system: read("studio.html") };
const styles = [
  read("system.css"),
  read("shop.css"),
  read("operations.css"),
  read("winter.css"),
  read("campaign.css"),
];
const scripts = [
  read("studio.js"),
  read("shop.js"),
  read("cart.js"),
  read("orders.js"),
  read("lookbook.js"),
];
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
 const products=${json(visible)}.map(p=>({...p,img:PICS[p.photo],description:p.description||p.name+' · Bộ sưu tập mùa đông. Phom thoải mái, dễ phối đồ.'}))
 const cart=Vue.reactive([{id:11,size:'L',qty:2},{id:2,size:'',qty:1}]), member=Vue.ref(true)
 Object.assign(context,{products,cart,member,categories:${json(categories)},cartCount:Vue.computed(()=>cart.reduce((s,l)=>s+l.qty,0)),expanded:Vue.ref(false),compact:Vue.ref(false),account:Vue.ref(false),pad:n=>String(n).padStart(2,'0')})
 Object.assign(context,useShop(context))
 const book=useLookbook(context)
 Object.assign(context,book)
 if(!book.looks.length)context.looks=[11,15].map(id=>products.find(p=>p.id===id&&!p.privateOnly)).filter(Boolean)
 Vue.provide('store',context)
 const orders=sampleOrders(products)
 Object.assign(context,{orders,statuses:{1:'Mới đặt',2:'Đang giao',3:'Hoàn tất',9:'Đã hủy'},pending:Vue.ref(null),detail:Vue.ref(null),openDialog(id){Vue.nextTick(()=>document.getElementById(id)?.showModal())}},useCart(context),useOrders({orders}))
 Vue.watch(studio.screen,(_,previous)=>{
 context.account.value=false
 context.shortage.value=false
 // Only invalid, uncommitted quantities are kept in drafts.
 if(previous==='cart')for(const key of Object.keys(context.drafts))delete context.drafts[key]
 })
 return context
 }
})
App.component("campaign-home",Campaign)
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
const filename = process.env.ATELIER_PHOTOS
  ? "Nordic-Private.html"
  : "Nordic-Atelier.html";
writeFileSync(resolve(out, filename), doc);
console.log(
  "output/atelier/" + filename,
  Math.round(Buffer.byteLength(doc) / 1024),
  "KiB",
);
