/**
 * MOCK DATA — shaped exactly like rows from the SQL tables
 * (column names as in the ER diagram, lower-cased).
 * Delete this folder once the real API is connected.
 */

export const categories = [
  { category_id: 1, category_name: 'Processors' },
  { category_id: 2, category_name: 'Graphics Cards' },
  { category_id: 3, category_name: 'Memory (RAM)' },
  { category_id: 4, category_name: 'Storage' },
  { category_id: 5, category_name: 'Motherboards' },
  { category_id: 6, category_name: 'Monitors' },
  { category_id: 7, category_name: 'Keyboards' },
  { category_id: 8, category_name: 'Mice' },
  { category_id: 9, category_name: 'Headsets' },
  { category_id: 10, category_name: 'Power Supplies' },
  { category_id: 11, category_name: 'PC Cases' },
  { category_id: 12, category_name: 'Cooling' },
];

export const suppliers = [
  { sid: 1, sname: 'Gulf Tech Distribution', mobile_number: '0551234870', email: 'orders@gulftech-dist.sa' },
  { sid: 2, sname: 'NextGen Components Co.', mobile_number: '0569981204', email: 'sales@nextgen-components.sa' },
  { sid: 3, sname: 'Eastern Peripherals Trading', mobile_number: '0503317745', email: 'info@eastern-peripherals.sa' },
  { sid: 4, sname: 'Prime Display Arabia', mobile_number: '0548862013', email: 'b2b@primedisplay.sa' },
  { sid: 5, sname: 'Riyadh Silicon Wholesale', mobile_number: '0597720436', email: 'wholesale@riyadhsilicon.sa' },
  { sid: 6, sname: 'Coolwave Systems', mobile_number: '0534409918', email: 'support@coolwave.sa' },
  { sid: 7, sname: 'Jubail Electronics Hub', mobile_number: '0582205571', email: 'hello@jubail-ehub.sa' },
];

// pid, pname, price (SAR), quantity, discount (%), category_id, sid
const P = (pid, pname, price, quantity, discount, category_id, sid) => ({ pid, pname, price, quantity, discount, category_id, sid });

export const products = [
  P(1, 'AMD Ryzen 7 7800X3D', 1699, 14, 5, 1, 2),
  P(2, 'AMD Ryzen 5 7600', 899, 22, 0, 1, 2),
  P(3, 'Intel Core i7-14700K', 1649, 16, 0, 1, 5),
  P(4, 'Intel Core i5-14400F', 799, 31, 10, 1, 5),
  P(5, 'Intel Core i9-14900K', 2399, 3, 0, 1, 5),
  P(6, 'NVIDIA GeForce RTX 4070 SUPER 12GB', 2799, 7, 0, 2, 2),
  P(7, 'NVIDIA GeForce RTX 4060 8GB', 1299, 18, 5, 2, 2),
  P(8, 'AMD Radeon RX 7800 XT 16GB', 2149, 0, 0, 2, 5),
  P(9, 'NVIDIA GeForce RTX 4090 24GB', 8499, 2, 0, 2, 2),
  P(10, 'Corsair Vengeance 32GB DDR5-6000', 499, 26, 10, 3, 1),
  P(11, 'G.Skill Trident Z5 RGB 32GB DDR5', 579, 12, 0, 3, 1),
  P(12, 'Kingston FURY Beast 16GB DDR4-3200', 229, 40, 15, 3, 7),
  P(13, 'Samsung 990 PRO 2TB NVMe SSD', 749, 15, 0, 4, 1),
  P(14, 'WD Black SN850X 1TB NVMe SSD', 399, 18, 5, 4, 1),
  P(15, 'Crucial P3 Plus 1TB NVMe SSD', 279, 33, 0, 4, 7),
  P(16, 'Seagate BarraCuda 2TB HDD', 259, 19, 0, 4, 7),
  P(17, 'ASUS ROG STRIX B650-A Gaming WiFi', 1099, 13, 0, 5, 5),
  P(18, 'MSI MAG B760 Tomahawk WiFi', 849, 11, 10, 5, 5),
  P(19, 'Gigabyte X670E AORUS Master', 1999, 7, 0, 5, 5),
  P(20, 'LG UltraGear 27GP850 27" QHD 180Hz', 1499, 21, 10, 6, 4),
  P(21, 'Samsung Odyssey G7 32" QHD 240Hz', 2299, 12, 0, 6, 4),
  P(22, 'Dell S2721DGF 27" QHD 165Hz', 1299, 13, 0, 6, 4),
  P(23, 'AOC 24G2 24" FHD 144Hz', 649, 24, 5, 6, 4),
  P(24, 'Logitech G915 TKL Wireless', 849, 15, 0, 7, 3),
  P(25, 'Razer BlackWidow V4 Mechanical', 699, 2, 0, 7, 3),
  P(26, 'Keychron K8 Pro', 429, 16, 0, 7, 3),
  P(27, 'HyperX Alloy Origins Core', 349, 21, 10, 7, 3),
  P(28, 'Logitech G502 X Plus', 599, 4, 0, 8, 3),
  P(29, 'Razer DeathAdder V3 Pro', 649, 12, 5, 8, 3),
  P(30, 'Razer Viper V3 Pro', 699, 6, 0, 8, 3),
  P(31, 'SteelSeries Rival 3', 149, 37, 0, 8, 3),
  P(32, 'Logitech G Pro X Superlight 2', 599, 1, 0, 8, 3),
  P(33, 'HyperX Cloud III', 399, 3, 0, 9, 3),
  P(34, 'SteelSeries Arctis Nova Pro', 1299, 0, 0, 9, 3),
  P(35, 'Razer BlackShark V2 Pro', 749, 14, 10, 9, 3),
  P(36, 'Logitech G435 Wireless', 279, 28, 15, 9, 3),
  P(37, 'Corsair RM850x 850W 80+ Gold', 549, 17, 0, 10, 1),
  P(38, 'Seasonic Focus GX-750 750W', 449, 5, 0, 10, 1),
  P(39, 'Lian Li O11 Dynamic EVO', 699, 12, 0, 11, 6),
  P(40, 'NZXT H5 Flow', 379, 14, 5, 11, 6),
  P(41, 'Fractal Design North', 599, 0, 0, 11, 6),
  P(42, 'Noctua NH-D15 CPU Cooler', 449, 11, 0, 12, 6),
  P(43, 'Arctic Liquid Freezer III 360', 499, 19, 10, 12, 6),
  P(44, 'Corsair iCUE H150i Elite 360mm', 899, 4, 0, 12, 6),
];

export const customers = [
  { cid: 1, cname: 'Walk-in Customer', mobile_number: '0500000000' },
  { cid: 2, cname: 'Mohammed Al-Otaibi', mobile_number: '0551840273' },
  { cid: 3, cname: 'Faisal Al-Qahtani', mobile_number: '0563309182' },
  { cid: 4, cname: 'Sara Al-Harbi', mobile_number: '0507716254' },
  { cid: 5, cname: 'Abdullah Al-Shehri', mobile_number: '0598832107' },
  { cid: 6, cname: 'Noura Al-Dosari', mobile_number: '0542290618' },
  { cid: 7, cname: 'Khalid Al-Zahrani', mobile_number: '0536671920' },
  { cid: 8, cname: 'Omar Al-Ghamdi', mobile_number: '0559904431' },
  { cid: 9, cname: 'Reem Al-Mutairi', mobile_number: '0581127763' },
  { cid: 10, cname: 'Yousef Al-Shammari', mobile_number: '0504458829' },
  { cid: 11, cname: 'Lama Al-Anazi', mobile_number: '0567732015' },
  { cid: 12, cname: 'Turki Al-Subaie', mobile_number: '0590016648' },
  { cid: 13, cname: 'Hessa Al-Rashid', mobile_number: '0548823390' },
  { cid: 14, cname: 'Majed Al-Juhani', mobile_number: '0533370142' },
  { cid: 15, cname: 'Rakan Al-Malki', mobile_number: '0576619084' },
];

/**
 * Role = access role (Admin | Cashier | NULL).
 * NULL = signed up with Google but not approved yet (Faris below).
 * google_sub is filled by the backend at Google sign-in; the UI never shows it.
 */
const today = new Date().toISOString().slice(0, 10);
export const employees = [
  { eid: 1, ename: 'Abdulrahman Al-Saeed', google_sub: 'g-demo-1', email: 'abdulrahman@amastore.sa', role: 'Admin', join_date: '2022-03-14', mobile_number: '0551002201' },
  { eid: 2, ename: 'Nasser Al-Yami', google_sub: 'g-demo-2', email: 'nasser@amastore.sa', role: 'Cashier', join_date: '2023-08-01', mobile_number: '0561002202' },
  { eid: 3, ename: 'Layla Al-Hamdan', google_sub: 'g-demo-3', email: 'layla@amastore.sa', role: 'Cashier', join_date: '2024-01-20', mobile_number: '0501002203' },
  { eid: 4, ename: 'Mansour Al-Khaldi', google_sub: 'g-demo-4', email: 'mansour@amastore.sa', role: 'Admin', join_date: '2023-11-05', mobile_number: '0591002204' },
  { eid: 5, ename: 'Saud Al-Fahad', google_sub: 'g-demo-5', email: 'saud@amastore.sa', role: 'Cashier', join_date: '2025-02-09', mobile_number: '0541002205' },
  { eid: 6, ename: 'Dana Al-Qurashi', google_sub: 'g-demo-6', email: 'dana@amastore.sa', role: 'Cashier', join_date: '2025-09-15', mobile_number: '0531002206' },
  { eid: 7, ename: 'Faris Al-Otaibi', google_sub: 'g-demo-7', email: 'faris.otaibi@gmail.com', role: null, join_date: today, mobile_number: null },
];

/* ------------------------------------------------------------------ */
/*  Receipts are generated (deterministically) relative to today so    */
/*  the "Sales This Week" chart always has recent data.                */
/* ------------------------------------------------------------------ */

function mulberry32(seed) {
  return function rand() {
    let t = (seed += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Products that appear on receipts, with popularity weights.
 *  Some products are deliberately never sold so they can be deleted in demos. */
const SELLABLE = [
  [28, 9], [33, 8], [34, 6], [30, 6], [32, 5], [29, 4], [31, 5], [36, 4], [24, 4], [25, 3],
  [27, 3], [7, 4], [6, 3], [1, 3], [4, 3], [10, 4], [12, 3], [13, 3], [15, 3], [20, 3],
  [23, 3], [21, 2], [37, 2], [43, 2], [40, 2], [2, 2], [14, 2], [35, 2], [8, 2], [9, 1],
];

export function generateReceipts(now = new Date()) {
  const rand = mulberry32(354);
  const totalWeight = SELLABLE.reduce((s, [, w]) => s + w, 0);
  const pickProduct = () => {
    let r = rand() * totalWeight;
    for (const [pid, w] of SELLABLE) { if ((r -= w) <= 0) return pid; }
    return SELLABLE[0][0];
  };
  const productById = new Map(products.map((p) => [p.pid, p]));
  const receipts = [];
  const details = [];
  let rid = 1001;

  for (let daysAgo = 34; daysAgo >= 0; daysAgo -= 1) {
    const recent = daysAgo < 7;
    const count = Math.floor(rand() * (recent ? 4 : 3)) + (recent ? 2 : 1);
    for (let i = 0; i < count; i += 1) {
      const date = new Date(now);
      date.setDate(date.getDate() - daysAgo);
      date.setHours(10 + Math.floor(rand() * 11), Math.floor(rand() * 60), 0, 0);
      if (date > now) date.setTime(now.getTime() - (i + 1) * 17 * 60000);

      const lineCount = 1 + Math.floor(rand() * 3);
      const used = new Set();
      let gross = 0;
      let discount = 0;
      for (let l = 0; l < lineCount; l += 1) {
        const pid = pickProduct();
        if (used.has(pid)) continue;
        used.add(pid);
        const p = productById.get(pid);
        const qty = p.price > 1500 ? 1 : 1 + Math.floor(rand() * 2);
        gross += p.price * qty;
        discount += (p.price * qty * p.discount) / 100;
        details.push({ rid, pid, quantity_sold: qty, price_at_sale: p.price });
      }
      const cid = rand() < 0.3 ? 1 : 2 + Math.floor(rand() * 14);
      const eid = [2, 2, 6, 6, 3, 1][Math.floor(rand() * 6)];
      receipts.push({
        rid,
        date: date.toISOString(),
        total_discount: Math.round(discount * 100) / 100,
        total_price: Math.round((gross - discount) * 100) / 100,
        cid,
        eid,
      });
      rid += 1;
    }
  }
  // Re-number so receipt IDs follow the order of their dates (like AUTO_INCREMENT).
  receipts.sort((a, b) => new Date(a.date) - new Date(b.date));
  const remap = new Map(receipts.map((r, i) => [r.rid, 1001 + i]));
  receipts.forEach((r) => { r.rid = remap.get(r.rid); });
  details.forEach((d) => { d.rid = remap.get(d.rid); });
  return { receipts, receipt_details: details };
}

/** Seed entries for the "Recent Activity" feed (frontend-only feature). */
export function generateActivity(now = new Date()) {
  const ago = (minutes) => new Date(now.getTime() - minutes * 60000).toISOString();
  const list = [
    { id: 'a6', type: 'created', entity: 'Receipt', label: 'New sale completed at POS', at: ago(18) },
    { id: 'a5', type: 'updated', entity: 'Product', label: 'Stock updated for Logitech G502 X Plus', at: ago(64) },
    { id: 'a4', type: 'created', entity: 'Product', label: 'Product added: Corsair iCUE H150i Elite 360mm', at: ago(190) },
    { id: 'a3', type: 'updated', entity: 'Supplier', label: 'Supplier updated: Coolwave Systems', at: ago(380) },
    { id: 'a2', type: 'updated', entity: 'Category', label: 'Category modified: Cooling', at: ago(1440) },
    { id: 'a1', type: 'created', entity: 'Customer', label: 'Customer added: Rakan Al-Malki', at: ago(2900) },
    { id: 'a0', type: 'created', entity: 'Employee', label: 'New Google sign-up: Faris Al-Otaibi (waiting for approval)', at: ago(35) },
  ];
  return list.sort((a, b) => new Date(b.at) - new Date(a.at));
}
