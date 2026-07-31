import { NextResponse } from 'next/server';
import { MongoClient } from 'mongodb';
import { v4 as uuidv4 } from 'uuid';
import OpenAI from 'openai';

const uri = process.env.MONGO_URL || 'mongodb://localhost:27017';
const dbName = process.env.DB_NAME || 'interior_estimator';

let _client = null;
async function getDb() {
  if (!_client) {
    _client = new MongoClient(uri);
    await _client.connect();
  }
  return _client.db(dbName);
}

function ok(data, status = 200) {
  return NextResponse.json(data, { status });
}
function err(msg, status = 400) {
  return NextResponse.json({ error: msg }, { status });
}

// ---------------- SEED DATA ----------------
const SEED_MATERIALS = [
  { category: 'Boards', name: 'Century Club Prime Ply 18mm', sku: 'PLY-CCP-18', brand: 'Century', thickness: 18, sheetSize: '8x4', unit: 'sheet', purchaseRate: 2650, sellingRate: 3200, gst: 18, supplier: 'Century Ply Depot', stock: 'In Stock' },
  { category: 'Boards', name: 'Green MR Grade Ply 18mm', sku: 'PLY-GRN-18', brand: 'Greenply', thickness: 18, sheetSize: '8x4', unit: 'sheet', purchaseRate: 2400, sellingRate: 2900, gst: 18, supplier: 'Greenply Dist.', stock: 'In Stock' },
  { category: 'Boards', name: 'MDF Board 18mm', sku: 'MDF-18', brand: 'Action Tesa', thickness: 18, sheetSize: '8x4', unit: 'sheet', purchaseRate: 1700, sellingRate: 2100, gst: 18, supplier: 'Action Tesa', stock: 'In Stock' },
  { category: 'Boards', name: 'HDHMR 18mm', sku: 'HDH-18', brand: 'Action Tesa', thickness: 18, sheetSize: '8x4', unit: 'sheet', purchaseRate: 3200, sellingRate: 3900, gst: 18, supplier: 'Action Tesa', stock: 'In Stock' },
  { category: 'Boards', name: 'Particle Board 18mm', sku: 'PB-18', brand: 'Bosch', thickness: 18, sheetSize: '8x4', unit: 'sheet', purchaseRate: 1200, sellingRate: 1550, gst: 18, supplier: 'Local', stock: 'In Stock' },
  { category: 'Boards', name: 'Block Board 18mm', sku: 'BLK-18', brand: 'Century', thickness: 18, sheetSize: '8x4', unit: 'sheet', purchaseRate: 2100, sellingRate: 2600, gst: 18, supplier: 'Century', stock: 'In Stock' },
  { category: 'Surface Finish', name: 'Merino Laminate 1mm', sku: 'LAM-MRN-1', brand: 'Merino', thickness: 1, sheetSize: '8x4', unit: 'sqm', purchaseRate: 750, sellingRate: 900, gst: 18, supplier: 'Merino Depot', stock: 'In Stock' },
  { category: 'Surface Finish', name: 'Century Mica Premium 1mm', sku: 'LAM-CEN-1', brand: 'Century', thickness: 1, sheetSize: '8x4', unit: 'sqm', purchaseRate: 900, sellingRate: 1100, gst: 18, supplier: 'Century', stock: 'In Stock' },
  { category: 'Surface Finish', name: 'Acrylic High Gloss', sku: 'ACR-HG', brand: 'Rehau', thickness: 1, sheetSize: '8x4', unit: 'sqm', purchaseRate: 1800, sellingRate: 2400, gst: 18, supplier: 'Rehau', stock: 'In Stock' },
  { category: 'Surface Finish', name: 'Natural Teak Veneer', sku: 'VNR-TK', brand: 'Greenlam', thickness: 4, sheetSize: '8x4', unit: 'sqm', purchaseRate: 2100, sellingRate: 2800, gst: 18, supplier: 'Greenlam', stock: 'In Stock' },
  { category: 'Surface Finish', name: 'PU Paint White', sku: 'PU-WHT', brand: 'Asian Paints', thickness: 0, sheetSize: '', unit: 'sqm', purchaseRate: 380, sellingRate: 550, gst: 18, supplier: 'Asian Paints', stock: 'In Stock' },
  { category: 'Edge Band', name: 'PVC Edge Band 2mm', sku: 'EB-PVC-2', brand: 'Rehau', thickness: 2, sheetSize: '', unit: 'meter', purchaseRate: 18, sellingRate: 25, gst: 18, supplier: 'Rehau', stock: 'In Stock' },
  { category: 'Edge Band', name: 'ABS Edge Band 2mm', sku: 'EB-ABS-2', brand: 'Rehau', thickness: 2, sheetSize: '', unit: 'meter', purchaseRate: 22, sellingRate: 32, gst: 18, supplier: 'Rehau', stock: 'In Stock' },
  { category: 'Hardware', name: 'Hettich Sensys Auto-Close Hinge', sku: 'HW-HNG-STS', brand: 'Hettich', thickness: 0, sheetSize: '', unit: 'piece', purchaseRate: 95, sellingRate: 130, gst: 18, supplier: 'Hettich', stock: 'In Stock' },
  { category: 'Hardware', name: 'Hettich Quadro Push-to-open Channel', sku: 'HW-CH-QDR', brand: 'Hettich', thickness: 0, sheetSize: '', unit: 'set', purchaseRate: 480, sellingRate: 650, gst: 18, supplier: 'Hettich', stock: 'In Stock' },
  { category: 'Hardware', name: 'Godrej SS Handle 128mm', sku: 'HW-HN-GDJ', brand: 'Godrej', thickness: 0, sheetSize: '', unit: 'piece', purchaseRate: 180, sellingRate: 250, gst: 18, supplier: 'Godrej', stock: 'In Stock' },
  { category: 'Hardware', name: 'Blum Aventos HF Lift-Up', sku: 'HW-LU-BLM', brand: 'Blum', thickness: 0, sheetSize: '', unit: 'set', purchaseRate: 4200, sellingRate: 5500, gst: 18, supplier: 'Blum', stock: 'In Stock' },
  { category: 'Countertop', name: 'Kalinga Stone Quartz 20mm', sku: 'CT-QRZ-20', brand: 'Kalinga', thickness: 20, sheetSize: '', unit: 'sqft', purchaseRate: 380, sellingRate: 550, gst: 18, supplier: 'Kalinga Stone', stock: 'In Stock' },
  { category: 'Countertop', name: 'Black Galaxy Granite', sku: 'CT-GRN-BG', brand: 'Local', thickness: 20, sheetSize: '', unit: 'sqft', purchaseRate: 220, sellingRate: 320, gst: 18, supplier: 'Local Depot', stock: 'In Stock' },
  { category: 'Others', name: '6mm Toughened Glass', sku: 'GL-TG-6', brand: 'Saint Gobain', thickness: 6, sheetSize: '', unit: 'sqft', purchaseRate: 180, sellingRate: 250, gst: 18, supplier: 'Saint Gobain', stock: 'In Stock' },
  { category: 'Others', name: 'Aluminium Profile - Silver', sku: 'AL-PRF-SL', brand: 'Ebco', thickness: 0, sheetSize: '', unit: 'meter', purchaseRate: 140, sellingRate: 200, gst: 18, supplier: 'Ebco', stock: 'In Stock' },
];

const SEED_CLIENTS = [
  { name: 'Rajesh Sharma', phone: '+91 98765 43210', email: 'rajesh@example.com', address: 'A-402, Palm Grove, Andheri West, Mumbai 400058', gst: '', notes: 'Prefers premium finishes.' },
  { name: 'Anita Patel', phone: '+91 99887 66554', email: 'anita.p@example.com', address: 'B-12, Prestige Meadows, Whitefield, Bengaluru 560066', gst: '29ABCDE1234F1Z5', notes: '3BHK full home interior.' },
  { name: 'Deep Kapoor', phone: '+91 97110 22334', email: 'deep.k@example.com', address: 'DLF Phase 3, Gurugram 122002', gst: '', notes: 'Villa project.' },
];

function seedProjectsFor(clients) {
  const [c1, c2] = clients;
  return [
    {
      id: uuidv4(),
      name: 'Sharma Residence - 3BHK Interior',
      clientId: c1.id,
      clientName: c1.name,
      siteAddress: c1.address,
      designer: 'Priya Nair',
      status: 'In Progress',
      timeline: '90 days',
      notes: 'Handover expected Q3.',
      createdAt: new Date().toISOString(),
      rates: { plywoodRate: 3200, laminateRate: 900, edgeBandRate: 25, hingeRate: 130, channelRate: 650, handleRate: 250, labourRate: 350, installRate: 80, profitMargin: 0.25, gst: 0.18, discount: 0 },
      rooms: [
        {
          id: uuidv4(),
          name: 'Master Bedroom',
          width: 4200, length: 3600, height: 2900,
          wallFinish: 'Asian Paints Royale', floorFinish: 'Italian Marble', ceilingFinish: 'Gypsum False Ceiling',
          doors: 1, windows: 1, electricalPoints: 8, plumbingPoints: 0,
          furniture: [
            { id: uuidv4(), type: 'Wardrobe', name: '4-Door Sliding Wardrobe', width: 2400, height: 2400, depth: 600, shelves: 8, drawers: 4, shutters: 4, material: 'Century Club Prime Ply 18mm', finish: 'Merino Laminate 1mm', sheetSize: '8x4' },
            { id: uuidv4(), type: 'Bed', name: 'King Size Storage Bed', width: 1830, height: 1200, depth: 2000, shelves: 0, drawers: 2, shutters: 0, material: 'Century Club Prime Ply 18mm', finish: 'Natural Teak Veneer', sheetSize: '8x4' },
            { id: uuidv4(), type: 'Side Table', name: 'Bedside Table x2', width: 500, height: 500, depth: 400, shelves: 1, drawers: 1, shutters: 0, material: 'HDHMR 18mm', finish: 'PU Paint White', sheetSize: '8x4' },
          ],
        },
        {
          id: uuidv4(),
          name: 'Kitchen',
          width: 3600, length: 2400, height: 2900,
          wallFinish: 'Kitchen Tiles', floorFinish: 'Anti-Skid Tiles', ceilingFinish: 'POP',
          doors: 1, windows: 1, electricalPoints: 12, plumbingPoints: 4,
          furniture: [
            { id: uuidv4(), type: 'Modular Kitchen', name: 'Base Cabinets - L Shape', width: 3000, height: 850, depth: 600, shelves: 4, drawers: 6, shutters: 4, material: 'HDHMR 18mm', finish: 'Acrylic High Gloss', sheetSize: '8x4' },
            { id: uuidv4(), type: 'Modular Kitchen', name: 'Wall Cabinets', width: 3000, height: 700, depth: 350, shelves: 4, drawers: 0, shutters: 6, material: 'Century Club Prime Ply 18mm', finish: 'Acrylic High Gloss', sheetSize: '8x4' },
            { id: uuidv4(), type: 'Loft', name: 'Overhead Loft', width: 3000, height: 500, depth: 600, shelves: 0, drawers: 0, shutters: 4, material: 'MDF Board 18mm', finish: 'Merino Laminate 1mm', sheetSize: '8x4' },
          ],
        },
      ],
    },
    {
      id: uuidv4(),
      name: 'Patel Villa - Living & Dining',
      clientId: c2.id,
      clientName: c2.name,
      siteAddress: c2.address,
      designer: 'Amit Verma',
      status: 'Quotation Sent',
      timeline: '60 days',
      notes: 'Client wants veneer finish.',
      createdAt: new Date().toISOString(),
      rates: { plywoodRate: 3200, laminateRate: 900, edgeBandRate: 25, hingeRate: 130, channelRate: 650, handleRate: 250, labourRate: 400, installRate: 90, profitMargin: 0.28, gst: 0.18, discount: 0.05 },
      rooms: [
        {
          id: uuidv4(),
          name: 'Living Room',
          width: 5400, length: 4200, height: 3000,
          wallFinish: 'Textured Paint', floorFinish: 'Italian Marble', ceilingFinish: 'Gypsum False Ceiling',
          doors: 2, windows: 2, electricalPoints: 14, plumbingPoints: 0,
          furniture: [
            { id: uuidv4(), type: 'TV Unit', name: 'Wall Mounted TV Unit', width: 3000, height: 2400, depth: 400, shelves: 3, drawers: 2, shutters: 4, material: 'Century Club Prime Ply 18mm', finish: 'Natural Teak Veneer', sheetSize: '8x4' },
            { id: uuidv4(), type: 'Crockery Unit', name: 'Display Unit', width: 1800, height: 2100, depth: 400, shelves: 5, drawers: 2, shutters: 4, material: 'HDHMR 18mm', finish: 'Natural Teak Veneer', sheetSize: '8x4' },
            { id: uuidv4(), type: 'Bookshelf', name: 'Corner Bookshelf', width: 900, height: 2100, depth: 300, shelves: 6, drawers: 0, shutters: 0, material: 'Green MR Grade Ply 18mm', finish: 'PU Paint White', sheetSize: '8x4' },
          ],
        },
      ],
    },
  ];
}

// ---------------- Router ----------------
export async function GET(request, { params }) {
  return handle(request, params, 'GET');
}
export async function POST(request, { params }) {
  return handle(request, params, 'POST');
}
export async function PATCH(request, { params }) {
  return handle(request, params, 'PATCH');
}
export async function PUT(request, { params }) {
  return handle(request, params, 'PATCH');
}
export async function DELETE(request, { params }) {
  return handle(request, params, 'DELETE');
}

async function handle(request, paramsPromise, method) {
  try {
    const params = await paramsPromise;
    const path = (params?.path || []).join('/');
    const db = await getDb();
    let body = {};
    if (['POST', 'PATCH', 'PUT'].includes(method)) {
      try { body = await request.json(); } catch { body = {}; }
    }

    // ---------- AUTH ----------
    if (path === 'auth/login' && method === 'POST') {
      const { email, password } = body;
      if (!email) return err('Email required');
      let user = await db.collection('users').findOne({ email });
      if (!user) {
        user = { id: uuidv4(), email, name: email.split('@')[0], role: 'Designer', createdAt: new Date().toISOString() };
        await db.collection('users').insertOne(user);
      }
      const token = 'demo_' + user.id;
      return ok({ token, user: sanitize(user) });
    }
    if (path === 'auth/signup' && method === 'POST') {
      const { email, password, name, role } = body;
      if (!email) return err('Email required');
      const exists = await db.collection('users').findOne({ email });
      if (exists) return err('User exists', 409);
      const user = { id: uuidv4(), email, name: name || email.split('@')[0], role: role || 'Designer', createdAt: new Date().toISOString() };
      await db.collection('users').insertOne(user);
      return ok({ token: 'demo_' + user.id, user: sanitize(user) });
    }

    // ---------- SEED ----------
    if (path === 'seed' && method === 'POST') {
      const matCount = await db.collection('materials').countDocuments();
      if (matCount === 0) {
        await db.collection('materials').insertMany(SEED_MATERIALS.map((m) => ({ id: uuidv4(), ...m })));
      }
      const cliCount = await db.collection('clients').countDocuments();
      let clients = [];
      if (cliCount === 0) {
        clients = SEED_CLIENTS.map((c) => ({ id: uuidv4(), ...c, createdAt: new Date().toISOString() }));
        await db.collection('clients').insertMany(clients);
      } else {
        clients = await db.collection('clients').find({}).limit(3).toArray();
      }
      const projCount = await db.collection('projects').countDocuments();
      if (projCount === 0) {
        const projects = seedProjectsFor(clients);
        await db.collection('projects').insertMany(projects);
      }
      return ok({ seeded: true });
    }

    // ---------- DASHBOARD ----------
    if (path === 'dashboard/stats' && method === 'GET') {
      const projects = await db.collection('projects').find({}).toArray();
      const clients = await db.collection('clients').countDocuments();
      const activeQuotes = projects.filter((p) => ['Quotation Sent', 'In Progress'].includes(p.status)).length;
      let revenue = 0, materialCost = 0;
      for (const p of projects) {
        for (const r of p.rooms || []) {
          for (const f of r.furniture || []) {
            // rough estimation (client will recompute)
            const face = (f.width * f.height) / 92903;
            const material = 15000 + face * 800;
            const total = material * 1.5 * 1.18;
            revenue += total;
            materialCost += material;
          }
        }
      }
      return ok({
        totalProjects: projects.length,
        clients,
        activeQuotations: activeQuotes,
        revenue: Math.round(revenue),
        materialCost: Math.round(materialCost),
        recentProjects: projects.slice(-5).reverse().map((p) => sanitize(p)),
        notifications: [
          { id: 1, text: 'New quotation approved by Anita Patel', time: '2h ago', type: 'success' },
          { id: 2, text: 'Material rates updated for Century Ply', time: '5h ago', type: 'info' },
          { id: 3, text: 'Site visit scheduled for Sharma Residence', time: '1d ago', type: 'warning' },
        ],
      });
    }

    // ---------- CLIENTS ----------
    if (path === 'clients' && method === 'GET') {
      const list = await db.collection('clients').find({}).sort({ createdAt: -1 }).toArray();
      return ok(list.map(sanitize));
    }
    if (path === 'clients' && method === 'POST') {
      const c = { id: uuidv4(), createdAt: new Date().toISOString(), ...body };
      await db.collection('clients').insertOne(c);
      return ok(sanitize(c));
    }
    if (path.startsWith('clients/') && method === 'PATCH') {
      const id = path.split('/')[1];
      await db.collection('clients').updateOne({ id }, { $set: body });
      const c = await db.collection('clients').findOne({ id });
      return ok(sanitize(c));
    }
    if (path.startsWith('clients/') && method === 'DELETE') {
      const id = path.split('/')[1];
      await db.collection('clients').deleteOne({ id });
      return ok({ ok: true });
    }

    // ---------- MATERIALS ----------
    if (path === 'materials' && method === 'GET') {
      const list = await db.collection('materials').find({}).toArray();
      return ok(list.map(sanitize));
    }
    if (path === 'materials' && method === 'POST') {
      const m = { id: uuidv4(), ...body };
      await db.collection('materials').insertOne(m);
      return ok(sanitize(m));
    }
    if (path.startsWith('materials/') && method === 'PATCH') {
      const id = path.split('/')[1];
      await db.collection('materials').updateOne({ id }, { $set: body });
      return ok({ ok: true });
    }
    if (path.startsWith('materials/') && method === 'DELETE') {
      const id = path.split('/')[1];
      await db.collection('materials').deleteOne({ id });
      return ok({ ok: true });
    }

    // ---------- PROJECTS ----------
    if (path === 'projects' && method === 'GET') {
      const list = await db.collection('projects').find({}).sort({ createdAt: -1 }).toArray();
      return ok(list.map(sanitize));
    }
    if (path === 'projects' && method === 'POST') {
      const p = {
        id: uuidv4(),
        createdAt: new Date().toISOString(),
        status: 'Draft',
        rooms: [],
        rates: { plywoodRate: 3200, laminateRate: 900, edgeBandRate: 25, hingeRate: 130, channelRate: 650, handleRate: 250, labourRate: 350, installRate: 80, profitMargin: 0.25, gst: 0.18, discount: 0 },
        ...body,
      };
      await db.collection('projects').insertOne(p);
      return ok(sanitize(p));
    }
    if (path.match(/^projects\/[^/]+\/versions\/[^/]+$/) && method === 'PATCH') {
      const parts = path.split('/');
      const id = parts[1], vId = parts[3];
      const { label } = body || {};
      await db.collection('project_versions').updateOne({ id: vId, projectId: id }, { $set: { label: label || 'Untitled' } });
      const v = await db.collection('project_versions').findOne({ id: vId });
      return ok(sanitize(v));
    }
    if (path.startsWith('projects/') && path.endsWith('/versions') && method === 'GET') {
      const id = path.split('/')[1];
      const list = await db.collection('project_versions').find({ projectId: id }).sort({ createdAt: -1 }).toArray();
      return ok(list.map(sanitize));
    }
    if (path.match(/^projects\/[^/]+\/versions\/[^/]+\/restore$/) && method === 'POST') {
      const parts = path.split('/');
      const id = parts[1], vId = parts[3];
      const v = await db.collection('project_versions').findOne({ id: vId, projectId: id });
      if (!v) return err('Version not found', 404);
      const cur = await db.collection('projects').findOne({ id });
      if (cur) {
        const snap = { id: uuidv4(), projectId: id, snapshot: sanitize(cur), createdAt: new Date().toISOString(), label: 'Before restore' };
        await db.collection('project_versions').insertOne(snap);
      }
      const { _id, id: __, ...rest } = v.snapshot;
      await db.collection('projects').updateOne({ id }, { $set: rest });
      const restored = await db.collection('projects').findOne({ id });
      return ok(sanitize(restored));
    }
    if (path.startsWith('projects/') && method === 'GET') {
      const id = path.split('/')[1];
      const p = await db.collection('projects').findOne({ id });
      if (!p) return err('Not found', 404);
      return ok(sanitize(p));
    }
    if (path.startsWith('projects/') && method === 'PATCH') {
      const id = path.split('/')[1];
      // Snapshot before update
      const existing = await db.collection('projects').findOne({ id });
      if (existing) {
        const snap = { id: uuidv4(), projectId: id, snapshot: sanitize(existing), createdAt: new Date().toISOString(), label: body?.__versionLabel || 'Auto-save' };
        await db.collection('project_versions').insertOne(snap);
        // Cap history at 30 per project
        const total = await db.collection('project_versions').countDocuments({ projectId: id });
        if (total > 30) {
          const oldest = await db.collection('project_versions').find({ projectId: id }).sort({ createdAt: 1 }).limit(total - 30).toArray();
          await db.collection('project_versions').deleteMany({ id: { $in: oldest.map((x) => x.id) } });
        }
      }
      const { _id, __versionLabel, ...update } = body;
      await db.collection('projects').updateOne({ id }, { $set: update });
      const p = await db.collection('projects').findOne({ id });
      return ok(sanitize(p));
    }
    if (path.startsWith('projects/') && method === 'DELETE') {
      const id = path.split('/')[1];
      await db.collection('projects').deleteOne({ id });
      await db.collection('project_versions').deleteMany({ projectId: id });
      return ok({ ok: true });
    }

    // ---------- AI ASSISTANT ----------
    if (path === 'ai/chat' && method === 'POST') {
      const { message, context, imageBase64 } = body;
      if (!message && !imageBase64) return err('Message or image required');
      try {
        const client = new OpenAI({
          apiKey: process.env.EMERGENT_LLM_KEY,
          baseURL: 'https://integrations.emergentagent.com/llm',
        });
        const sys = `You are an expert Indian Interior Design Estimation AI. When users describe a requirement or send a room photo, respond with a JSON object suggesting furniture items with realistic dimensions in mm and INR pricing context.

Respond ONLY with valid JSON in this format:
{
  "reply": "friendly explanation",
  "suggestions": [
    {"type": "Modular Kitchen", "name": "Base Cabinets - L Shape", "width": 3000, "height": 850, "depth": 600, "shelves": 4, "drawers": 6, "shutters": 4, "material": "HDHMR 18mm", "finish": "Acrylic High Gloss"}
  ],
  "tips": ["tip 1", "tip 2"]
}

Valid furniture types: Wardrobe, Modular Kitchen, TV Unit, Crockery Unit, Bed, Side Table, Study Table, Office Table, Reception Desk, Dining Unit, Vanity, Shoe Rack, Loft, Bookshelf.
If an image is provided, analyze the room's layout, style, size cues, and suggest furniture that fits both space and aesthetic.`;
        const userContent = imageBase64
          ? [
              { type: 'text', text: (message || 'Analyze this room photo and suggest suitable furniture with dimensions, materials, and finish. Consider the room style and available space.') + (context ? '\nContext: ' + JSON.stringify(context) : '') },
              { type: 'image_url', image_url: { url: imageBase64.startsWith('data:') ? imageBase64 : `data:image/jpeg;base64,${imageBase64}` } },
            ]
          : message + (context ? '\nContext: ' + JSON.stringify(context) : '');
        const completion = await client.chat.completions.create({
          model: imageBase64 ? 'gpt-4o' : 'gpt-4o-mini',
          messages: [
            { role: 'system', content: sys },
            { role: 'user', content: userContent },
          ],
          response_format: { type: 'json_object' },
          temperature: 0.6,
          max_tokens: 1500,
        });
        const content = completion.choices[0]?.message?.content || '{}';
        let parsed;
        try { parsed = JSON.parse(content); } catch { parsed = { reply: content, suggestions: [], tips: [] }; }
        return ok(parsed);
      } catch (e) {
        console.error('AI error:', e?.message);
        return ok(fallbackAI(message || 'room'));
      }
    }

    if (path === 'ai/photos' && method === 'GET') {
      const list = await db.collection('ai_photos').find({}).sort({ createdAt: -1 }).limit(50).toArray();
      return ok(list.map(sanitize));
    }
    if (path === 'ai/photos' && method === 'POST') {
      const doc = { id: uuidv4(), createdAt: new Date().toISOString(), ...body };
      await db.collection('ai_photos').insertOne(doc);
      return ok(sanitize(doc));
    }
    if (path.startsWith('ai/photos/') && method === 'DELETE') {
      const id = path.split('/')[2];
      await db.collection('ai_photos').deleteOne({ id });
      return ok({ ok: true });
    }

    // ---------- PUBLIC PORTAL (read-only project by id) ----------
    if (path.startsWith('portal/') && method === 'GET') {
      const id = path.split('/')[1];
      const p = await db.collection('projects').findOne({ id });
      if (!p) return err('Project not found', 404);
      return ok(sanitize(p));
    }
    if (path.startsWith('portal/') && path.endsWith('/approve') && method === 'POST') {
      const id = path.split('/')[1];
      await db.collection('projects').updateOne({ id }, { $set: { status: 'Approved', approvedAt: new Date().toISOString(), clientApproval: body || {} } });
      return ok({ ok: true });
    }

    // ---------- SEARCH ----------
    if (path === 'search' && method === 'GET') {
      const url = new URL(request.url);
      const q = (url.searchParams.get('q') || '').toLowerCase();
      if (!q) return ok({ clients: [], projects: [], materials: [] });
      const [clients, projects, materials] = await Promise.all([
        db.collection('clients').find({}).toArray(),
        db.collection('projects').find({}).toArray(),
        db.collection('materials').find({}).toArray(),
      ]);
      const filt = (arr, keys) =>
        arr.filter((x) => keys.some((k) => (x[k] || '').toString().toLowerCase().includes(q))).slice(0, 5);
      return ok({
        clients: filt(clients, ['name', 'email', 'phone']).map(sanitize),
        projects: filt(projects, ['name', 'clientName', 'siteAddress']).map(sanitize),
        materials: filt(materials, ['name', 'brand', 'category', 'sku']).map(sanitize),
      });
    }

    if (path === '' || path === 'health') return ok({ ok: true, service: 'interior-estimator' });
    return err('Not found: ' + path, 404);
  } catch (e) {
    console.error('API error', e);
    return err(e.message || 'Server error', 500);
  }
}

function sanitize(obj) {
  if (!obj) return obj;
  const { _id, ...rest } = obj;
  return rest;
}

function fallbackAI(message) {
  const lower = (message || '').toLowerCase();
  if (lower.includes('kitchen')) {
    return {
      reply: 'Here is a suggested Modular Kitchen setup for an average Indian home:',
      suggestions: [
        { type: 'Modular Kitchen', name: 'Base Cabinets - L Shape', width: 3000, height: 850, depth: 600, shelves: 4, drawers: 6, shutters: 4, material: 'HDHMR 18mm', finish: 'Acrylic High Gloss' },
        { type: 'Modular Kitchen', name: 'Wall Cabinets', width: 3000, height: 700, depth: 350, shelves: 4, drawers: 0, shutters: 6, material: 'Century Club Prime Ply 18mm', finish: 'Acrylic High Gloss' },
        { type: 'Loft', name: 'Overhead Loft', width: 3000, height: 500, depth: 600, shelves: 0, drawers: 0, shutters: 4, material: 'MDF Board 18mm', finish: 'Merino Laminate 1mm' },
      ],
      tips: ['Use HDHMR near sinks for water resistance', 'Prefer Blum/Hettich hardware for longevity'],
    };
  }
  if (lower.includes('wardrobe')) {
    return {
      reply: 'Suggested wardrobe configuration:',
      suggestions: [
        { type: 'Wardrobe', name: '4-Door Sliding Wardrobe', width: 2400, height: 2400, depth: 600, shelves: 8, drawers: 4, shutters: 4, material: 'Century Club Prime Ply 18mm', finish: 'Merino Laminate 1mm' },
        { type: 'Loft', name: 'Wardrobe Loft', width: 2400, height: 600, depth: 600, shelves: 0, drawers: 0, shutters: 4, material: 'Century Club Prime Ply 18mm', finish: 'Merino Laminate 1mm' },
      ],
      tips: ['Sliding doors save floor space', 'Add internal drawers for organization'],
    };
  }
  return { reply: "Try: 'I need a modular kitchen' or 'Suggest a master bedroom wardrobe'", suggestions: [], tips: [] };
}
