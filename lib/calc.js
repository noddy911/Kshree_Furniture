// Interior Estimation Calculation Engine
// All dimensions in millimeters, prices in INR

export const SHEET_SIZES = {
  '8x4': { name: '8x4 ft (2440×1220mm)', w: 2440, h: 1220 },
  '9x4': { name: '9x4 ft (2745×1220mm)', w: 2745, h: 1220 },
  '10x4': { name: '10x4 ft (3050×1220mm)', w: 3050, h: 1220 },
};

export function getAllSheetSizes() {
  if (typeof window === 'undefined') return { ...SHEET_SIZES };
  try {
    const custom = JSON.parse(localStorage.getItem('interia_sheet_sizes') || '{}');
    return { ...SHEET_SIZES, ...custom };
  } catch { return { ...SHEET_SIZES }; }
}

export function getSheetSize(key) {
  const all = getAllSheetSizes();
  return all[key] || all['8x4'];
}

// Generate panel list for a furniture item based on type + dims + config
export function generatePanels(furniture) {
  const { type, width: W, height: H, depth: D, shelves = 0, drawers = 0, shutters = 0 } = furniture;
  const panels = [];
  const backThk = 6; // 6mm back panel typically

  const add = (name, w, h, edges = 0, exposed = false, thk = 18) =>
    panels.push({ name, w, h, area: (w * h) / 1e6, edges, exposed, thk });

  // Common carcass: 2 sides + top + bottom + back + shelves
  switch ((type || 'wardrobe').toLowerCase()) {
    case 'modular kitchen':
    case 'wardrobe':
    case 'crockery unit':
    case 'bookshelf':
    case 'shoe rack':
    case 'tv unit':
    case 'loft': {
      // 2 sides: H x D (edge visible on front = H)
      add('Left Side', H, D, H, true);
      add('Right Side', H, D, H, true);
      // Top & Bottom: W x D (edge visible on front = W)
      add('Top', W, D, W, true);
      add('Bottom', W, D, W, true);
      // Back panel 6mm
      add('Back', W, H, 0, false, backThk);
      // Shelves: W x (D-20)
      for (let i = 0; i < (shelves || 0); i++) add(`Shelf ${i + 1}`, W - 4, D - 20, W - 4, false);
      // Shutters: (W/shutters) x H, edges all around visible
      if (shutters > 0) {
        const sw = Math.floor(W / shutters);
        const sh = H;
        for (let i = 0; i < shutters; i++)
          add(`Shutter ${i + 1}`, sw - 4, sh - 4, 2 * (sw + sh) - 8, true);
      }
      // Drawer fronts + drawer boxes
      for (let i = 0; i < (drawers || 0); i++) {
        add(`Drawer Front ${i + 1}`, W - 4, 200, 2 * (W - 4 + 200), true);
        add(`Drawer Bottom ${i + 1}`, W - 40, D - 40, 0, false, 12);
        add(`Drawer Side L ${i + 1}`, D - 40, 180, D - 40, false, 12);
        add(`Drawer Side R ${i + 1}`, D - 40, 180, D - 40, false, 12);
        add(`Drawer Back ${i + 1}`, W - 40, 180, W - 40, false, 12);
      }
      break;
    }
    case 'bed': {
      add('Headboard', W, H, 2 * (W + H), true);
      add('Footboard', W, 400, 2 * (W + 400), true);
      add('Left Rail', D, 300, D, true);
      add('Right Rail', D, 300, D, true);
      add('Slat Support Base', W - 40, D - 40, 0, false);
      // Storage drawers
      for (let i = 0; i < (drawers || 0); i++) {
        add(`Storage Drawer ${i + 1}`, W - 40, 200, 2 * (W + 200), true);
      }
      break;
    }
    case 'side table':
    case 'study table':
    case 'office table':
    case 'reception desk':
    case 'dining unit':
    case 'vanity': {
      add('Top', W, D, 2 * (W + D), true, 25);
      add('Left Leg', H, D, H, true);
      add('Right Leg', H, D, H, true);
      add('Modesty Panel', W - 40, H - 100, 0, false);
      for (let i = 0; i < (drawers || 0); i++) {
        add(`Drawer Front ${i + 1}`, W / 2 - 20, 150, 2 * (W / 2 + 150), true);
        add(`Drawer Bottom ${i + 1}`, W / 2 - 40, D - 40, 0, false, 12);
      }
      break;
    }
    default: {
      add('Left Side', H, D, H, true);
      add('Right Side', H, D, H, true);
      add('Top', W, D, W, true);
      add('Bottom', W, D, W, true);
      add('Back', W, H, 0, false, backThk);
    }
  }
  return panels;
}

// Shelf-based (skyline) bin packing to compute sheet requirement
export function packSheets(panels, sheetKey = '8x4') {
  const sheet = getSheetSize(sheetKey);
  const SW = sheet.w, SH = sheet.h;
  // Group by thickness
  const groups = {};
  panels.forEach((p) => {
    const k = p.thk || 18;
    groups[k] = groups[k] || [];
    // Auto-split oversized panels (with a joint) so they fit sheet dimensions
    let w = p.w, h = p.h;
    // Ensure w is the longer dimension for consistency
    if (h > w) { const t = w; w = h; h = t; }
    const maxLong = Math.max(SW, SH);
    const maxShort = Math.min(SW, SH);
    if (w <= maxLong && h <= maxShort) {
      groups[k].push({ ...p });
    } else if (h <= maxShort) {
      // Split along w into segments of length maxLong
      const parts = Math.ceil(w / maxLong);
      const partW = w / parts;
      for (let i = 0; i < parts; i++) {
        groups[k].push({ ...p, name: p.name + ` (pc${i + 1}/${parts})`, w: partW, h, area: (partW * h) / 1e6 });
      }
    } else {
      // Both dims too large: grid split
      const partsW = Math.ceil(w / maxLong);
      const partsH = Math.ceil(h / maxShort);
      const partW = w / partsW, partH = h / partsH;
      for (let i = 0; i < partsW; i++)
        for (let j = 0; j < partsH; j++)
          groups[k].push({ ...p, name: p.name + ` (r${j + 1}c${i + 1})`, w: partW, h: partH, area: (partW * partH) / 1e6 });
    }
  });

  const result = { sheets: [], byThickness: {}, sheetCount: 0, totalPanelArea: 0, totalSheetArea: 0 };

  for (const thk of Object.keys(groups)) {
    const arr = groups[thk].map((p) => ({ ...p })).sort((a, b) => Math.max(b.w, b.h) - Math.max(a.w, a.h));
    const sheetsUsed = [];
    for (const panel of arr) {
      let pw = panel.w, ph = panel.h;
      // Ensure fits in sheet with rotation
      const fitsRot = pw <= SH && ph <= SW;
      const fits = pw <= SW && ph <= SH;
      if (!fits && !fitsRot) continue; // skip oversized
      let placed = false;
      for (const sheetObj of sheetsUsed) {
        // Try shelf packing
        for (const shelf of sheetObj.shelves) {
          const canFit = pw <= (SW - shelf.usedW) && ph <= shelf.height;
          const canFitRot = ph <= (SW - shelf.usedW) && pw <= shelf.height;
          if (canFit) {
            shelf.panels.push({ ...panel, x: shelf.usedW, y: shelf.y, rot: false });
            shelf.usedW += pw;
            placed = true;
            break;
          } else if (canFitRot) {
            shelf.panels.push({ ...panel, x: shelf.usedW, y: shelf.y, w: ph, h: pw, rot: true });
            shelf.usedW += ph;
            placed = true;
            break;
          }
        }
        if (placed) break;
        // Try new shelf on existing sheet
        const nextY = sheetObj.usedH;
        const shelfH = ph;
        if (nextY + shelfH <= SH && pw <= SW) {
          sheetObj.shelves.push({
            y: nextY, height: shelfH, usedW: pw,
            panels: [{ ...panel, x: 0, y: nextY, rot: false }],
          });
          sheetObj.usedH = nextY + shelfH;
          placed = true;
          break;
        }
      }
      if (!placed) {
        // New sheet
        const newSheet = {
          id: sheetsUsed.length + 1,
          usedH: ph,
          shelves: [{ y: 0, height: ph, usedW: pw, panels: [{ ...panel, x: 0, y: 0, rot: false }] }],
        };
        sheetsUsed.push(newSheet);
      }
    }
    const thickArea = arr.reduce((s, p) => s + p.area, 0);
    const sheetsArea = (sheetsUsed.length * SW * SH) / 1e6;
    result.byThickness[thk] = {
      thickness: Number(thk),
      sheetCount: sheetsUsed.length,
      sheets: sheetsUsed,
      panelArea: +thickArea.toFixed(3),
      sheetArea: +sheetsArea.toFixed(3),
      wastagePct: sheetsArea ? +(((sheetsArea - thickArea) / sheetsArea) * 100).toFixed(2) : 0,
    };
    result.sheetCount += sheetsUsed.length;
    result.totalPanelArea += thickArea;
    result.totalSheetArea += sheetsArea;
  }
  result.wastagePct = result.totalSheetArea
    ? +(((result.totalSheetArea - result.totalPanelArea) / result.totalSheetArea) * 100).toFixed(2)
    : 0;
  return result;
}

// Compute quantities
export function computeFurniture(furniture, materials = {}) {
  const panels = generatePanels(furniture);
  const packing = packSheets(panels, furniture.sheetSize || '8x4');

  const laminateArea = panels.filter((p) => p.exposed).reduce((s, p) => s + p.area, 0);
  const edgeBandMm = panels.reduce((s, p) => s + (p.edges || 0), 0);
  const edgeBandM = edgeBandMm / 1000;

  // Hardware
  const hinges = (furniture.shutters || 0) * 2;
  const channels = furniture.drawers || 0;
  const handles = (furniture.shutters || 0) + (furniture.drawers || 0);
  const screws = panels.length * 8;

  // Rates (INR)
  const R = {
    plywoodPerSheet: materials.plywoodRate || 3200,
    laminatePerSqm: materials.laminateRate || 900,
    edgeBandPerM: materials.edgeBandRate || 25,
    hingePerPc: materials.hingeRate || 120,
    channelPerSet: materials.channelRate || 550,
    handlePerPc: materials.handleRate || 220,
    screwPerPc: 2,
    labourPerSqft: materials.labourRate || 350,
    installPerSqft: materials.installRate || 80,
    profitMargin: materials.profitMargin ?? 0.25,
    gst: materials.gst ?? 0.18,
    discount: materials.discount ?? 0,
  };

  const plywoodCost = packing.sheetCount * R.plywoodPerSheet;
  const laminateCost = laminateArea * R.laminatePerSqm;
  const edgeBandCost = edgeBandM * R.edgeBandPerM;
  const hardwareCost =
    hinges * R.hingePerPc + channels * R.channelPerSet + handles * R.handlePerPc + screws * R.screwPerPc;
  const materialCost = plywoodCost + laminateCost + edgeBandCost + hardwareCost;

  const totalSqft = (furniture.width * furniture.height) / 92903; // approx face sqft
  const labourCost = totalSqft * R.labourPerSqft;
  const installCost = totalSqft * R.installPerSqft;
  const manufacturingCost = labourCost + installCost;

  const subtotal = materialCost + manufacturingCost;
  const profit = subtotal * R.profitMargin;
  const beforeTax = subtotal + profit;
  const discountAmt = beforeTax * (R.discount || 0);
  const taxable = beforeTax - discountAmt;
  const gstAmt = taxable * R.gst;
  const finalPrice = taxable + gstAmt;

  return {
    panels,
    packing,
    quantities: {
      sheetCount: packing.sheetCount,
      laminateAreaSqm: +laminateArea.toFixed(3),
      edgeBandLengthM: +edgeBandM.toFixed(2),
      wastagePct: packing.wastagePct,
      hinges, channels, handles, screws,
      faceSqft: +totalSqft.toFixed(2),
    },
    costs: {
      plywood: Math.round(plywoodCost),
      laminate: Math.round(laminateCost),
      edgeBand: Math.round(edgeBandCost),
      hardware: Math.round(hardwareCost),
      material: Math.round(materialCost),
      labour: Math.round(labourCost),
      install: Math.round(installCost),
      manufacturing: Math.round(manufacturingCost),
      subtotal: Math.round(subtotal),
      profit: Math.round(profit),
      discount: Math.round(discountAmt),
      taxable: Math.round(taxable),
      gst: Math.round(gstAmt),
      final: Math.round(finalPrice),
    },
    rates: R,
  };
}

export function computeProject(project) {
  const rooms = project.rooms || [];
  let totalMaterial = 0, totalManufacturing = 0, totalFinal = 0, totalGst = 0, totalDiscount = 0, totalSubtotal = 0, totalProfit = 0;
  const itemsBreakdown = [];
  for (const room of rooms) {
    for (const fur of room.furniture || []) {
      const calc = computeFurniture(fur, project.rates || {});
      itemsBreakdown.push({ roomName: room.name, furniture: fur, calc });
      totalMaterial += calc.costs.material;
      totalManufacturing += calc.costs.manufacturing;
      totalSubtotal += calc.costs.subtotal;
      totalProfit += calc.costs.profit;
      totalDiscount += calc.costs.discount;
      totalGst += calc.costs.gst;
      totalFinal += calc.costs.final;
    }
  }
  return {
    itemsBreakdown,
    totals: {
      material: Math.round(totalMaterial),
      manufacturing: Math.round(totalManufacturing),
      subtotal: Math.round(totalSubtotal),
      profit: Math.round(totalProfit),
      discount: Math.round(totalDiscount),
      gst: Math.round(totalGst),
      final: Math.round(totalFinal),
    },
  };
}

export const FURNITURE_TYPES = [
  'Wardrobe', 'Modular Kitchen', 'TV Unit', 'Crockery Unit', 'Bed', 'Side Table',
  'Study Table', 'Office Table', 'Reception Desk', 'Dining Unit', 'Vanity',
  'Shoe Rack', 'Loft', 'Bookshelf',
];

export const fmtINR = (n) =>
  '₹' + Math.round(n || 0).toLocaleString('en-IN');
