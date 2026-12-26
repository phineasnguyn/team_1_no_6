const CLOTHING_SIZES = Object.freeze(["S", "M", "L", "XL"]);
const CLOTHING_CURVE = Object.freeze([4, 9, 8, 5]);

const FOOTWEAR_SIZES = Object.freeze(["36", "37", "38", "39", "40"]);
const FOOTWEAR_CURVE = Object.freeze([3, 7, 9, 7, 4]);

const KIND_MATRIX = Object.freeze({
  coat: Object.freeze({
    basePrice: 2890000,
    step: 100000,
    tempMin: 2,
    tempMax: 14,
    group: "clothing",
    stockBias: 1,
  }),
  puffer: Object.freeze({
    basePrice: 2590000,
    step: 100000,
    tempMin: -3,
    tempMax: 10,
    group: "clothing",
    stockBias: 1,
  }),
  trench: Object.freeze({
    basePrice: 2290000,
    step: 80000,
    tempMin: 2,
    tempMax: 16,
    group: "clothing",
    stockBias: 0,
  }),
  jacket: Object.freeze({
    basePrice: 1790000,
    step: 80000,
    tempMin: 7,
    tempMax: 17,
    group: "clothing",
    stockBias: 2,
  }),
  blazer: Object.freeze({
    basePrice: 1650000,
    step: 70000,
    tempMin: 8,
    tempMax: 19,
    group: "clothing",
    stockBias: 0,
  }),
  cardigan: Object.freeze({
    basePrice: 980000,
    step: 50000,
    tempMin: 6,
    tempMax: 18,
    group: "clothing",
    stockBias: 2,
  }),
  sweater: Object.freeze({
    basePrice: 920000,
    step: 50000,
    tempMin: 6,
    tempMax: 17,
    group: "clothing",
    stockBias: 3,
  }),
  dress: Object.freeze({
    basePrice: 1250000,
    step: 60000,
    tempMin: 5,
    tempMax: 17,
    group: "clothing",
    stockBias: 0,
  }),
  shirt: Object.freeze({
    basePrice: 720000,
    step: 40000,
    tempMin: 10,
    tempMax: 21,
    group: "clothing",
    stockBias: 2,
  }),
  tee: Object.freeze({
    basePrice: 420000,
    step: 30000,
    tempMin: 13,
    tempMax: 24,
    group: "clothing",
    stockBias: 4,
  }),
  pants: Object.freeze({
    basePrice: 950000,
    step: 50000,
    tempMin: 2,
    tempMax: 18,
    group: "clothing",
    stockBias: 2,
  }),
  jeans: Object.freeze({
    basePrice: 1050000,
    step: 50000,
    tempMin: 0,
    tempMax: 18,
    group: "clothing",
    stockBias: 2,
  }),
  skirt: Object.freeze({
    basePrice: 790000,
    step: 40000,
    tempMin: 7,
    tempMax: 19,
    group: "clothing",
    stockBias: 1,
  }),
  boots: Object.freeze({
    basePrice: 1990000,
    step: 90000,
    tempMin: -15,
    tempMax: 10,
    group: "footwear",
    stockBias: 1,
  }),
  shoes: Object.freeze({
    basePrice: 1450000,
    step: 70000,
    tempMin: 2,
    tempMax: 18,
    group: "footwear",
    stockBias: 2,
  }),
  bag: Object.freeze({
    basePrice: 1190000,
    step: 60000,
    tempMin: -15,
    tempMax: 22,
    group: "none",
    baseStock: 10,
  }),
  scarf: Object.freeze({
    basePrice: 520000,
    step: 30000,
    tempMin: -12,
    tempMax: 12,
    group: "none",
    baseStock: 16,
  }),
  hat: Object.freeze({
    basePrice: 380000,
    step: 30000,
    tempMin: -15,
    tempMax: 10,
    group: "none",
    baseStock: 18,
  }),
  belt: Object.freeze({
    basePrice: 480000,
    step: 30000,
    tempMin: -10,
    tempMax: 22,
    group: "none",
    baseStock: 12,
  }),
});

function hashString(value, seed = 0x811c9dc5) {
  let h = seed >>> 0;
  for (let i = 0; i < value.length; i += 1) {
    h ^= value.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  h ^= h >>> 16;
  h = Math.imul(h, 0x85ebca6b) >>> 0;
  h ^= h >>> 13;
  h = Math.imul(h, 0xc2b2ae35) >>> 0;
  h ^= h >>> 16;
  return h >>> 0;
}

function assertNonBlankString(value, fieldName) {
  if (typeof value !== "string" || value.trim().length === 0) {
    throw new Error(`Invalid or blank ${fieldName}`);
  }
}

function roundTo10k(amount) {
  return Math.round(amount / 10000) * 10000;
}

function buildSizesAndQuantity(key, spec) {
  if (spec.group === "none") {
    const standaloneQty = spec.baseStock + (hashString(key, 0x9e3779b9) % 15);
    return { sizes: [], quantity: standaloneQty };
  }

  const codes = spec.group === "footwear" ? FOOTWEAR_SIZES : CLOTHING_SIZES;
  const curve = spec.group === "footwear" ? FOOTWEAR_CURVE : CLOTHING_CURVE;

  const hSoldOut = hashString(key, 0x27d4eb2d);
  const hasSoldOutSize = hSoldOut % 5 < 3;
  const soldOutIndex = (hSoldOut >>> 5) % codes.length;

  const sizes = codes.map((size_code, idx) => {
    if (hasSoldOutSize && idx === soldOutIndex) {
      return { size_code, quantity: 0 };
    }
    const hQty = hashString(`${key}:${size_code}`, 0x165667b1);
    const quantity = Math.max(2, curve[idx] + spec.stockBias + (hQty % 8) - 2);
    return { size_code, quantity };
  });

  const distinctQuantities = new Set(sizes.map((entry) => entry.quantity));
  if (distinctQuantities.size < 2) {
    sizes[0] = {
      size_code: sizes[0].size_code,
      quantity: sizes[0].quantity + 2,
    };
  }

  const quantity = sizes.reduce((sum, entry) => sum + entry.quantity, 0);
  return { sizes, quantity };
}

export function buildCatalog(rows) {
  if (!Array.isArray(rows)) {
    throw new TypeError("Input rows must be an array");
  }

  const seenKeys = new Set();
  const seenNames = new Set();

  return rows.map((row) => {
    if (row === null || typeof row !== "object" || Array.isArray(row)) {
      throw new TypeError("Each catalog row must be a plain object");
    }

    const { key, name, description, kind, category_id } = row;

    assertNonBlankString(key, "key");
    assertNonBlankString(name, "name");
    assertNonBlankString(description, "description");
    assertNonBlankString(kind, "kind");

    if (!Object.hasOwn(KIND_MATRIX, kind)) {
      throw new Error(`Unsupported product kind: ${kind}`);
    }

    if (
      !Number.isInteger(category_id) ||
      category_id < 1 ||
      category_id > 2147483647
    ) {
      throw new Error(
        `Invalid category_id for "${key}": must be a positive 32-bit signed integer (1..2147483647).`,
      );
    }
    if ([...name.trim()].length > 100) {
      throw new Error(
        `Invalid name for "${key}": must not exceed 100 code points after trimming.`,
      );
    }
    if ([...description.trim()].length > 1000) {
      throw new Error(
        `Invalid description for "${key}": must not exceed 1000 code points after trimming.`,
      );
    }

    const normalizedKey = key.trim().normalize("NFC");
    if (seenKeys.has(normalizedKey)) {
      throw new Error(`Duplicate product key: ${key}`);
    }
    seenKeys.add(normalizedKey);

    const normalizedName = name.trim().normalize("NFC").toLowerCase();
    if (seenNames.has(normalizedName)) {
      throw new Error(`Duplicate product name: ${name}`);
    }
    seenNames.add(normalizedName);

    const spec = KIND_MATRIX[kind];
    const hPrice = hashString(key, 0x811c9dc5);
    const hTemp = hashString(key, 0x517cc1b7);

    const price = roundTo10k(spec.basePrice + (hPrice % 6) * spec.step);
    const tempShift = (hTemp % 3) - 1;
    const temp_min = spec.tempMin + tempShift;
    const temp_max = Math.max(
      temp_min + 4,
      spec.tempMax + ((hTemp >>> 3) % 3) - 1,
    );

    const { sizes, quantity } = buildSizesAndQuantity(key, spec);

    return {
      key,
      name,
      description,
      category_id,
      price,
      temp_min,
      temp_max,
      quantity,
      sizes,
    };
  });
}
