'use client';
import React, { useEffect, useMemo, useState, useCallback } from 'react';
import { useTheme } from 'next-themes';
import { toast } from 'sonner';
import {
  Home, Users, FolderKanban, Package, Sparkles, BarChart3, Settings as SettingsIcon,
  Sun, Moon, Search, Command, LogOut, Plus, Trash2, Download, Edit3, ChevronRight,
  Building2, TrendingUp, DollarSign, ShoppingCart, Bell, MoreHorizontal, X, Loader2,
  FileText, FileSpreadsheet, Bot, Layers, Ruler, Wrench, ArrowLeft, Check, Sparkle,
  Scissors, Copy, Share2, Camera, MessageCircle, Image as ImageIcon, History, RotateCcw,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Progress } from '@/components/ui/progress';
import { Separator } from '@/components/ui/separator';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger, SheetDescription } from '@/components/ui/sheet';
import { motion, AnimatePresence } from 'framer-motion';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar, Legend, PieChart, Pie, Cell } from 'recharts';
import { api } from '@/lib/api';
import { computeFurniture, computeProject, fmtINR, FURNITURE_TYPES, SHEET_SIZES, getAllSheetSizes, getSheetSize } from '@/lib/calc';
import { generateQuotationPDF, generateBOQExcel, downloadPDF, downloadXLSX } from '@/lib/export';

const NAV = [
  { id: 'dashboard', label: 'Dashboard', icon: Home },
  { id: 'clients', label: 'Clients', icon: Users },
  { id: 'projects', label: 'Projects', icon: FolderKanban },
  { id: 'materials', label: 'Materials', icon: Package },
  { id: 'ai', label: 'AI Assistant', icon: Sparkles },
  { id: 'reports', label: 'Reports', icon: BarChart3 },
  { id: 'settings', label: 'Settings', icon: SettingsIcon },
];

function useLocalUser() {
  const [user, setUser] = useState(null);
  useEffect(() => {
    const raw = typeof window !== 'undefined' ? localStorage.getItem('interia_user') : null;
    if (raw) try { setUser(JSON.parse(raw)); } catch {}
  }, []);
  const save = (u) => { localStorage.setItem('interia_user', JSON.stringify(u)); setUser(u); };
  const clear = () => { localStorage.removeItem('interia_user'); setUser(null); };
  return { user, save, clear };
}

function Login({ onLogin }) {
  const [email, setEmail] = useState('demo@interia.io');
  const [password, setPassword] = useState('demo');
  const [name, setName] = useState('Demo Designer');
  const [mode, setMode] = useState('login');
  const [loading, setLoading] = useState(false);

  const submit = async () => {
    setLoading(true);
    try {
      const fn = mode === 'login' ? api.login(email, password) : api.signup({ email, password, name });
      const res = await fn;
      await api.seed().catch(() => {});
      toast.success(mode === 'login' ? 'Welcome back!' : 'Account created!');
      onLogin(res.user);
    } catch (e) { toast.error(e.message); } finally { setLoading(false); }
  };

  return (
    <div className="min-h-screen flex items-center justify-center gradient-mesh p-4">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="w-full max-w-md">
        <Card className="shadow-2xl border-primary/10">
          <CardHeader className="text-center pb-4">
            <div className="mx-auto w-14 h-14 rounded-2xl bg-gradient-to-br from-primary to-accent flex items-center justify-center mb-2 shadow-lg">
              <Layers className="w-7 h-7 text-white" />
            </div>
            <CardTitle className="text-3xl font-bold tracking-tight">Interia</CardTitle>
            <CardDescription>AI Interior Estimation & Quotation Platform</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {mode === 'signup' && (
              <div className="space-y-2">
                <Label>Full Name</Label>
                <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name" />
              </div>
            )}
            <div className="space-y-2">
              <Label>Email</Label>
              <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@studio.com" />
            </div>
            <div className="space-y-2">
              <Label>Password</Label>
              <Input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" />
            </div>
            <Button className="w-full h-11 text-base font-semibold" onClick={submit} disabled={loading}>
              {loading && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              {mode === 'login' ? 'Sign In' : 'Create Account'}
            </Button>
            <div className="text-center text-sm text-muted-foreground">
              {mode === 'login' ? "New here? " : 'Already have an account? '}
              <button className="text-primary font-medium hover:underline" onClick={() => setMode(mode === 'login' ? 'signup' : 'login')}>
                {mode === 'login' ? 'Create account' : 'Sign in'}
              </button>
            </div>
            <div className="pt-2 text-xs text-center text-muted-foreground border-t">
              Demo mode — any email works. Sample data auto-loaded.
            </div>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
}

function Sidebar({ view, setView, user, onLogout }) {
  return (
    <aside className="hidden md:flex w-60 flex-col bg-sidebar text-sidebar-foreground border-r border-sidebar-border">
      <div className="p-5 flex items-center gap-2">
        <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-sidebar-primary to-accent flex items-center justify-center shadow">
          <Layers className="w-5 h-5 text-white" />
        </div>
        <div>
          <div className="font-bold text-lg leading-none">Interia</div>
          <div className="text-[10px] uppercase tracking-widest text-sidebar-foreground/50">Estimation Suite</div>
        </div>
      </div>
      <nav className="flex-1 px-3 space-y-1">
        {NAV.map((n) => {
          const Icon = n.icon;
          const active = view.startsWith(n.id);
          return (
            <button
              key={n.id}
              onClick={() => setView(n.id)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition ${
                active
                  ? 'bg-sidebar-primary text-sidebar-primary-foreground shadow'
                  : 'text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground'
              }`}
            >
              <Icon className="w-4 h-4" />
              {n.label}
            </button>
          );
        })}
      </nav>
      <div className="p-3 border-t border-sidebar-border">
        <div className="flex items-center gap-2 px-2 py-2">
          <div className="w-8 h-8 rounded-full bg-gradient-to-br from-primary to-accent flex items-center justify-center text-white text-xs font-bold">
            {(user?.name || 'D').charAt(0).toUpperCase()}
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-sm font-medium truncate">{user?.name || 'Designer'}</div>
            <div className="text-xs text-sidebar-foreground/50 truncate">{user?.email}</div>
          </div>
          <button onClick={onLogout} className="p-1.5 rounded hover:bg-sidebar-accent" title="Logout">
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </aside>
  );
}

function Header({ onSearchOpen }) {
  const { theme, setTheme } = useTheme();
  return (
    <header className="sticky top-0 z-30 h-14 bg-background/80 backdrop-blur border-b flex items-center gap-3 px-4 md:px-6">
      <button
        onClick={onSearchOpen}
        className="flex-1 max-w-md flex items-center gap-2 px-3 h-9 rounded-md border bg-muted/30 text-sm text-muted-foreground hover:bg-muted transition"
      >
        <Search className="w-4 h-4" />
        <span className="flex-1 text-left">Search anything...</span>
        <kbd className="hidden sm:inline-flex items-center gap-1 text-[10px] font-mono border rounded px-1.5 py-0.5">
          <Command className="w-3 h-3" /> K
        </kbd>
      </button>
      <div className="ml-auto flex items-center gap-2">
        <Button size="icon" variant="ghost" onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}>
          {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
        </Button>
        <Button size="icon" variant="ghost"><Bell className="w-4 h-4" /></Button>
      </div>
    </header>
  );
}

function StatCard({ icon: Icon, label, value, trend, color = 'primary' }) {
  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
      <Card className="relative overflow-hidden hover:shadow-lg transition">
        <CardContent className="p-5">
          <div className="flex items-start justify-between">
            <div>
              <div className="text-xs uppercase tracking-wider text-muted-foreground font-medium">{label}</div>
              <div className="text-2xl font-bold mt-1">{value}</div>
              {trend && <div className="text-xs text-emerald-600 mt-1 font-medium">{trend}</div>}
            </div>
            <div className={`w-10 h-10 rounded-lg bg-${color}/10 flex items-center justify-center`}>
              <Icon className={`w-5 h-5 text-${color}`} />
            </div>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}

function Dashboard({ setView, setSelectedProject }) {
  const [stats, setStats] = useState(null);
  useEffect(() => { api.dashboardStats().then(setStats).catch(() => {}); }, []);
  const revenueSeries = [
    { m: 'Jan', v: 220 }, { m: 'Feb', v: 340 }, { m: 'Mar', v: 280 }, { m: 'Apr', v: 420 },
    { m: 'May', v: 510 }, { m: 'Jun', v: 480 }, { m: 'Jul', v: 620 },
  ];
  const cats = [
    { name: 'Kitchens', value: 35, fill: 'hsl(221 83% 53%)' },
    { name: 'Wardrobes', value: 28, fill: 'hsl(173 58% 39%)' },
    { name: 'Living', value: 18, fill: 'hsl(27 87% 67%)' },
    { name: 'Bedroom', value: 12, fill: 'hsl(291 64% 55%)' },
    { name: 'Other', value: 7, fill: 'hsl(340 75% 55%)' },
  ];
  return (
    <div className="p-6 space-y-6 max-w-[1600px] mx-auto">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Dashboard</h1>
        <p className="text-muted-foreground text-sm">Overview of your studio operations.</p>
      </div>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard icon={FolderKanban} label="Total Projects" value={stats?.totalProjects ?? '—'} trend="+12% this month" />
        <StatCard icon={FileText} label="Active Quotations" value={stats?.activeQuotations ?? '—'} trend="+3 new" />
        <StatCard icon={DollarSign} label="Revenue Pipeline" value={stats ? fmtINR(stats.revenue) : '—'} trend="+18%" />
        <StatCard icon={ShoppingCart} label="Material Cost" value={stats ? fmtINR(stats.materialCost) : '—'} trend="Optimized" />
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card className="lg:col-span-2">
          <CardHeader><CardTitle className="text-base">Revenue Trend</CardTitle></CardHeader>
          <CardContent className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={revenueSeries}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                <XAxis dataKey="m" fontSize={12} />
                <YAxis fontSize={12} />
                <Tooltip contentStyle={{ background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: 8 }} />
                <Line type="monotone" dataKey="v" stroke="hsl(var(--primary))" strokeWidth={2.5} dot={{ r: 3 }} />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle className="text-base">Category Mix</CardTitle></CardHeader>
          <CardContent className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={cats} dataKey="value" innerRadius={45} outerRadius={80} paddingAngle={2}>
                  {cats.map((c, i) => <Cell key={i} fill={c.fill} />)}
                </Pie>
                <Tooltip contentStyle={{ background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: 8 }} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card className="lg:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-base">Recent Projects</CardTitle>
            <Button size="sm" variant="ghost" onClick={() => setView('projects')}>View all <ChevronRight className="w-4 h-4" /></Button>
          </CardHeader>
          <CardContent>
            <div className="space-y-1">
              {(stats?.recentProjects || []).map((p) => (
                <button key={p.id} onClick={() => { setSelectedProject(p.id); setView('project-detail'); }} className="w-full flex items-center gap-3 p-3 rounded-lg hover:bg-muted transition text-left">
                  <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center">
                    <Building2 className="w-4 h-4 text-primary" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="font-medium text-sm truncate">{p.name}</div>
                    <div className="text-xs text-muted-foreground truncate">{p.clientName} • {p.rooms?.length || 0} rooms</div>
                  </div>
                  <Badge variant="secondary">{p.status}</Badge>
                </button>
              ))}
              {!stats?.recentProjects?.length && <div className="text-sm text-muted-foreground py-8 text-center">No projects yet</div>}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle className="text-base">Recent Activity</CardTitle></CardHeader>
          <CardContent>
            <div className="space-y-3">
              {(stats?.notifications || []).map((n) => (
                <div key={n.id} className="flex gap-3">
                  <div className={`w-2 h-2 rounded-full mt-1.5 ${n.type === 'success' ? 'bg-emerald-500' : n.type === 'warning' ? 'bg-amber-500' : 'bg-blue-500'}`} />
                  <div className="flex-1">
                    <div className="text-sm">{n.text}</div>
                    <div className="text-xs text-muted-foreground">{n.time}</div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function Clients() {
  const [items, setItems] = useState([]);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ name: '', phone: '', email: '', address: '', gst: '', notes: '' });
  const load = () => api.clients.list().then(setItems);
  useEffect(() => { load(); }, []);
  const save = async () => {
    if (!form.name) return toast.error('Name is required');
    await api.clients.create(form);
    toast.success('Client added');
    setOpen(false); setForm({ name: '', phone: '', email: '', address: '', gst: '', notes: '' });
    load();
  };
  const del = async (id) => { await api.clients.remove(id); toast.success('Deleted'); load(); };
  return (
    <div className="p-6 space-y-4 max-w-[1600px] mx-auto">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Clients</h1>
          <p className="text-sm text-muted-foreground">{items.length} clients in your directory</p>
        </div>
        <Button onClick={() => setOpen(true)}><Plus className="w-4 h-4 mr-2" />New Client</Button>
      </div>
      <Card>
        <Table>
          <TableHeader><TableRow>
            <TableHead>Name</TableHead><TableHead>Contact</TableHead><TableHead>Address</TableHead><TableHead>GST</TableHead><TableHead></TableHead>
          </TableRow></TableHeader>
          <TableBody>
            {items.map((c) => (
              <TableRow key={c.id}>
                <TableCell className="font-medium">{c.name}</TableCell>
                <TableCell><div className="text-sm">{c.phone}</div><div className="text-xs text-muted-foreground">{c.email}</div></TableCell>
                <TableCell className="text-sm max-w-xs truncate">{c.address}</TableCell>
                <TableCell className="text-xs">{c.gst || '—'}</TableCell>
                <TableCell><Button size="icon" variant="ghost" onClick={() => del(c.id)}><Trash2 className="w-4 h-4" /></Button></TableCell>
              </TableRow>
            ))}
            {!items.length && <TableRow><TableCell colSpan={5} className="text-center py-10 text-muted-foreground">No clients yet</TableCell></TableRow>}
          </TableBody>
        </Table>
      </Card>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>New Client</DialogTitle></DialogHeader>
          <div className="grid grid-cols-2 gap-3">
            <div className="col-span-2 space-y-1"><Label>Name *</Label><Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
            <div className="space-y-1"><Label>Phone</Label><Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></div>
            <div className="space-y-1"><Label>Email</Label><Input value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
            <div className="col-span-2 space-y-1"><Label>Address</Label><Textarea rows={2} value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} /></div>
            <div className="space-y-1"><Label>GST Number</Label><Input value={form.gst} onChange={(e) => setForm({ ...form, gst: e.target.value })} /></div>
            <div className="col-span-2 space-y-1"><Label>Notes</Label><Textarea rows={2} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></div>
          </div>
          <DialogFooter><Button onClick={save}>Create Client</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function Projects({ setView, setSelectedProject }) {
  const [items, setItems] = useState([]);
  const [clients, setClients] = useState([]);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ name: '', clientId: '', siteAddress: '', designer: '', timeline: '60 days', notes: '', status: 'Draft' });
  const load = () => Promise.all([api.projects.list(), api.clients.list()]).then(([p, c]) => { setItems(p); setClients(c); });
  useEffect(() => { load(); }, []);
  const create = async () => {
    if (!form.name) return toast.error('Project name required');
    const client = clients.find((x) => x.id === form.clientId);
    const p = await api.projects.create({ ...form, clientName: client?.name, siteAddress: form.siteAddress || client?.address || '' });
    toast.success('Project created');
    setOpen(false);
    setSelectedProject(p.id);
    setView('project-detail');
  };
  const del = async (id) => { await api.projects.remove(id); toast.success('Deleted'); load(); };
  return (
    <div className="p-6 space-y-4 max-w-[1600px] mx-auto">
      <div className="flex items-center justify-between">
        <div><h1 className="text-2xl font-bold">Projects</h1><p className="text-sm text-muted-foreground">{items.length} projects</p></div>
        <Button onClick={() => setOpen(true)}><Plus className="w-4 h-4 mr-2" />New Project</Button>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {items.map((p) => {
          const c = computeProject(p);
          const furnCount = (p.rooms || []).reduce((s, r) => s + (r.furniture?.length || 0), 0);
          return (
            <motion.div key={p.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
              <Card className="hover:shadow-xl transition cursor-pointer group" onClick={() => { setSelectedProject(p.id); setView('project-detail'); }}>
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between">
                    <div className="flex-1 min-w-0">
                      <CardTitle className="text-base truncate">{p.name}</CardTitle>
                      <CardDescription className="truncate">{p.clientName}</CardDescription>
                    </div>
                    <Badge variant="secondary">{p.status}</Badge>
                  </div>
                </CardHeader>
                <CardContent className="pt-0">
                  <div className="grid grid-cols-3 gap-2 text-center py-3 border-y">
                    <div><div className="text-lg font-bold">{p.rooms?.length || 0}</div><div className="text-[10px] uppercase text-muted-foreground">Rooms</div></div>
                    <div><div className="text-lg font-bold">{furnCount}</div><div className="text-[10px] uppercase text-muted-foreground">Items</div></div>
                    <div><div className="text-lg font-bold text-primary">{fmtINR(c.totals.final)}</div><div className="text-[10px] uppercase text-muted-foreground">Total</div></div>
                  </div>
                  <div className="flex items-center justify-between pt-3">
                    <div className="text-xs text-muted-foreground">{p.designer || 'Unassigned'}</div>
                    <Button size="icon" variant="ghost" onClick={(e) => { e.stopPropagation(); del(p.id); }}><Trash2 className="w-3.5 h-3.5" /></Button>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          );
        })}
      </div>
      {!items.length && <div className="text-center py-12 text-muted-foreground">No projects yet. Create one to get started.</div>}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>New Project</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1"><Label>Project Name *</Label><Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. Sharma Residence 3BHK" /></div>
            <div className="space-y-1"><Label>Client</Label>
              <Select value={form.clientId} onValueChange={(v) => setForm({ ...form, clientId: v })}>
                <SelectTrigger><SelectValue placeholder="Select client" /></SelectTrigger>
                <SelectContent>{clients.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1"><Label>Designer</Label><Input value={form.designer} onChange={(e) => setForm({ ...form, designer: e.target.value })} /></div>
              <div className="space-y-1"><Label>Timeline</Label><Input value={form.timeline} onChange={(e) => setForm({ ...form, timeline: e.target.value })} /></div>
            </div>
            <div className="space-y-1"><Label>Site Address</Label><Textarea rows={2} value={form.siteAddress} onChange={(e) => setForm({ ...form, siteAddress: e.target.value })} /></div>
          </div>
          <DialogFooter><Button onClick={create}>Create & Open</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function FurnitureEditor({ furniture, onChange, onClose, onSave, materials }) {
  const [f, setF] = useState(furniture || null);
  useEffect(() => setF(furniture || null), [furniture]);
  const calc = useMemo(() => (f ? computeFurniture(f) : null), [f]);
  if (!f || !calc) return null;
  const update = (k, v) => setF({ ...f, [k]: v });
  const boards = materials.filter((m) => m.category === 'Boards');
  const finishes = materials.filter((m) => m.category === 'Surface Finish');
  return (
    <Sheet open={!!furniture} onOpenChange={(o) => !o && onClose()}>
      <SheetContent side="right" className="w-full sm:max-w-3xl overflow-y-auto scrollbar-thin">
        <SheetHeader>
          <SheetTitle className="flex items-center gap-2"><Wrench className="w-4 h-4" /> {f?.name || 'Furniture'}</SheetTitle>
          <SheetDescription>Auto-calculating cutting, materials & cost — in real time.</SheetDescription>
        </SheetHeader>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mt-4">
          <div className="space-y-3">
            <div className="space-y-1"><Label>Item Name</Label><Input value={f?.name || ''} onChange={(e) => update('name', e.target.value)} /></div>
            <div className="space-y-1"><Label>Type</Label>
              <Select value={f?.type} onValueChange={(v) => update('type', v)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{FURNITURE_TYPES.map((t) => <SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <div className="space-y-1"><Label>Width (mm)</Label><Input type="number" value={f?.width || 0} onChange={(e) => update('width', +e.target.value)} /></div>
              <div className="space-y-1"><Label>Height (mm)</Label><Input type="number" value={f?.height || 0} onChange={(e) => update('height', +e.target.value)} /></div>
              <div className="space-y-1"><Label>Depth (mm)</Label><Input type="number" value={f?.depth || 0} onChange={(e) => update('depth', +e.target.value)} /></div>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <div className="space-y-1"><Label>Shelves</Label><Input type="number" value={f?.shelves || 0} onChange={(e) => update('shelves', +e.target.value)} /></div>
              <div className="space-y-1"><Label>Drawers</Label><Input type="number" value={f?.drawers || 0} onChange={(e) => update('drawers', +e.target.value)} /></div>
              <div className="space-y-1"><Label>Shutters</Label><Input type="number" value={f?.shutters || 0} onChange={(e) => update('shutters', +e.target.value)} /></div>
            </div>
            <div className="space-y-1"><Label>Board / Material</Label>
              <Select value={f?.material} onValueChange={(v) => update('material', v)}>
                <SelectTrigger><SelectValue placeholder="Choose board" /></SelectTrigger>
                <SelectContent>{boards.map((m) => <SelectItem key={m.id} value={m.name}>{m.name} — {fmtINR(m.sellingRate)}/{m.unit}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="space-y-1"><Label>Surface Finish</Label>
              <Select value={f?.finish} onValueChange={(v) => update('finish', v)}>
                <SelectTrigger><SelectValue placeholder="Choose finish" /></SelectTrigger>
                <SelectContent>{finishes.map((m) => <SelectItem key={m.id} value={m.name}>{m.name} — {fmtINR(m.sellingRate)}/{m.unit}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="space-y-1"><Label>Sheet Size</Label>
              <Select value={f?.sheetSize || '8x4'} onValueChange={(v) => update('sheetSize', v)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{Object.entries(getAllSheetSizes()).map(([k, v]) => <SelectItem key={k} value={k}>{v.name}</SelectItem>)}</SelectContent>
              </Select>
            </div>
          </div>
          <div className="space-y-3">
            <Card className="bg-gradient-to-br from-primary/5 to-accent/5 border-primary/20">
              <CardHeader className="pb-2"><CardTitle className="text-sm flex items-center gap-2"><Ruler className="w-4 h-4" />Auto-Calculated</CardTitle></CardHeader>
              <CardContent className="space-y-2 text-sm">
                <div className="grid grid-cols-2 gap-2">
                  <div className="p-2 rounded bg-background/50"><div className="text-xs text-muted-foreground">Sheets</div><div className="font-bold text-lg">{calc.quantities.sheetCount}</div></div>
                  <div className="p-2 rounded bg-background/50"><div className="text-xs text-muted-foreground">Wastage</div><div className="font-bold text-lg">{calc.quantities.wastagePct}%</div></div>
                  <div className="p-2 rounded bg-background/50"><div className="text-xs text-muted-foreground">Laminate</div><div className="font-bold">{calc.quantities.laminateAreaSqm} sqm</div></div>
                  <div className="p-2 rounded bg-background/50"><div className="text-xs text-muted-foreground">Edge Band</div><div className="font-bold">{calc.quantities.edgeBandLengthM} m</div></div>
                  <div className="p-2 rounded bg-background/50"><div className="text-xs text-muted-foreground">Hinges</div><div className="font-bold">{calc.quantities.hinges}</div></div>
                  <div className="p-2 rounded bg-background/50"><div className="text-xs text-muted-foreground">Handles</div><div className="font-bold">{calc.quantities.handles}</div></div>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-2"><CardTitle className="text-sm">Cost Breakdown</CardTitle></CardHeader>
              <CardContent className="text-sm space-y-1">
                <div className="flex justify-between"><span className="text-muted-foreground">Plywood</span><span>{fmtINR(calc.costs.plywood)}</span></div>
                <div className="flex justify-between"><span className="text-muted-foreground">Laminate</span><span>{fmtINR(calc.costs.laminate)}</span></div>
                <div className="flex justify-between"><span className="text-muted-foreground">Edge Band</span><span>{fmtINR(calc.costs.edgeBand)}</span></div>
                <div className="flex justify-between"><span className="text-muted-foreground">Hardware</span><span>{fmtINR(calc.costs.hardware)}</span></div>
                <div className="flex justify-between"><span className="text-muted-foreground">Labour & Install</span><span>{fmtINR(calc.costs.manufacturing)}</span></div>
                <Separator className="my-1" />
                <div className="flex justify-between font-medium"><span>Sub Total</span><span>{fmtINR(calc.costs.subtotal)}</span></div>
                <div className="flex justify-between"><span className="text-muted-foreground">Profit ({(calc.rates.profitMargin*100).toFixed(0)}%)</span><span>{fmtINR(calc.costs.profit)}</span></div>
                <div className="flex justify-between"><span className="text-muted-foreground">GST (18%)</span><span>{fmtINR(calc.costs.gst)}</span></div>
                <Separator className="my-1" />
                <div className="flex justify-between font-bold text-lg text-primary"><span>Final Price</span><span>{fmtINR(calc.costs.final)}</span></div>
              </CardContent>
            </Card>
          </div>
        </div>
        <Card className="mt-4">
          <CardHeader className="pb-2"><CardTitle className="text-sm">Cutting List ({calc.panels.length} panels)</CardTitle></CardHeader>
          <CardContent>
            <ScrollArea className="h-56">
              <Table>
                <TableHeader><TableRow><TableHead>Panel</TableHead><TableHead>W×H (mm)</TableHead><TableHead>Thk</TableHead><TableHead>Area</TableHead><TableHead>Edge</TableHead></TableRow></TableHeader>
                <TableBody>
                  {calc.panels.map((p, i) => (
                    <TableRow key={i}><TableCell>{p.name}</TableCell><TableCell>{p.w}×{p.h}</TableCell><TableCell>{p.thk}</TableCell><TableCell>{p.area.toFixed(3)} sqm</TableCell><TableCell>{p.edges} mm</TableCell></TableRow>
                  ))}
                </TableBody>
              </Table>
            </ScrollArea>
          </CardContent>
        </Card>
        <div className="flex gap-2 mt-4 sticky bottom-0 py-3 bg-background border-t">
          <Button variant="outline" onClick={onClose} className="flex-1">Cancel</Button>
          <Button onClick={() => onSave(f)} className="flex-1"><Check className="w-4 h-4 mr-2" />Save Item</Button>
        </div>
      </SheetContent>
    </Sheet>
  );
}

const PANEL_CATEGORIES = [
  { key: 'Side',    color: 'hsl(220, 65%, 70%)' },
  { key: 'Top',     color: 'hsl(160, 55%, 65%)' },
  { key: 'Bottom',  color: 'hsl(185, 60%, 70%)' },
  { key: 'Back',    color: 'hsl(30, 20%, 78%)' },
  { key: 'Shelf',   color: 'hsl(120, 45%, 72%)' },
  { key: 'Shutter', color: 'hsl(30, 90%, 72%)' },
  { key: 'Drawer',  color: 'hsl(280, 55%, 78%)' },
  { key: 'Other',   color: 'hsl(340, 60%, 78%)' },
];
const CAT_COLOR = Object.fromEntries(PANEL_CATEGORIES.map((c) => [c.key, c.color]));
function panelCategory(name) {
  const n = (name || '').toLowerCase();
  if (n.startsWith('left') || n.startsWith('right') || n.includes('side')) return 'Side';
  if (n.startsWith('top')) return 'Top';
  if (n.startsWith('bottom')) return 'Bottom';
  if (n.startsWith('back')) return 'Back';
  if (n.startsWith('shelf')) return 'Shelf';
  if (n.startsWith('shutter')) return 'Shutter';
  if (n.startsWith('drawer')) return 'Drawer';
  return 'Other';
}

function CuttingLayout({ project }) {
  const compiled = useMemo(() => computeProject(project), [project]);
  const print = () => window.print();
  return (
    <div className="space-y-4 cutting-print-root">
      <div className="flex items-center justify-between print:hidden">
        <p className="text-sm text-muted-foreground">Colour-coded panel layout for every sheet. Print or save as PDF for the carpentry team.</p>
        <Button variant="outline" size="sm" onClick={print}><FileText className="w-4 h-4 mr-2" />Print Cutting Sheets</Button>
      </div>
      <div className="hidden print:block cutting-print-header">
        <div className="text-2xl font-bold">Cutting Sheets — {project.name}</div>
        <div className="text-sm text-muted-foreground">Client: {project.clientName} • Generated {new Date().toLocaleDateString('en-IN')}</div>
      </div>
      <Card className="print:shadow-none print:border-0 legend-card">
        <CardContent className="p-4 flex flex-wrap items-center gap-3">
          <span className="text-xs uppercase tracking-wider text-muted-foreground font-semibold">Legend:</span>
          {PANEL_CATEGORIES.map((c) => (
            <div key={c.key} className="flex items-center gap-1.5">
              <div className="w-4 h-4 rounded border border-slate-900/60" style={{ background: c.color }} />
              <span className="text-xs font-medium">{c.key}</span>
            </div>
          ))}
        </CardContent>
      </Card>
      {compiled.itemsBreakdown.map((it, i) => (
        <Card key={i} className="print:shadow-none print:border-0 break-inside-avoid furniture-block">
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2">
              <Scissors className="w-4 h-4 text-primary print:hidden" />
              {it.furniture.name}
              <span className="text-xs text-muted-foreground font-normal">— {it.roomName}</span>
            </CardTitle>
            <CardDescription className="text-xs">
              {it.calc.packing.sheetCount} sheets • {it.calc.packing.wastagePct}% wastage • Material: {it.furniture.material}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {Object.values(it.calc.packing.byThickness).map((thk, ti) => (
              <div key={ti}>
                <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">
                  {thk.thickness}mm • {thk.sheetCount} sheets • {thk.wastagePct}% waste
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 print:grid-cols-1 gap-3">
                  {thk.sheets.map((sheet, si) => (
                    <SheetSVG key={si} sheet={sheet} sheetKey={it.furniture.sheetSize || '8x4'} idx={si} itemName={it.furniture.name} />
                  ))}
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      ))}
      {!compiled.itemsBreakdown.length && <div className="text-center py-10 text-muted-foreground">Add furniture items to see the cutting layout.</div>}
    </div>
  );
}

function SheetSVG({ sheet, sheetKey, idx, itemName }) {
  const size = getSheetSize(sheetKey);
  const SW = size.w, SH = size.h;
  return (
    <div className="rounded-lg border p-3 bg-white dark:bg-card sheet-card">
      <div className="flex items-center justify-between text-xs mb-2">
        <div className="font-semibold">{itemName} — Sheet {idx + 1}</div>
        <div className="text-muted-foreground">{size.name}</div>
      </div>
      <svg viewBox={`-30 -30 ${SW + 60} ${SH + 60}`} className="w-full h-auto">
        <rect x="0" y="0" width={SW} height={SH} fill="#f8fafc" stroke="#0f172a" strokeWidth={6} strokeDasharray="24 12" />
        {sheet.shelves.map((shelf, siShelf) =>
          shelf.panels.map((p, pi) => {
            const w = p.w, h = p.h;
            const fs = Math.min(w, h) * 0.11;
            const cat = panelCategory(p.name);
            return (
              <g key={siShelf + '-' + pi}>
                <rect x={p.x} y={p.y} width={w} height={h} fill={CAT_COLOR[cat]} stroke="#0f172a" strokeWidth={4} opacity={0.9} />
                <text x={p.x + w / 2} y={p.y + h / 2 - fs * 0.6} textAnchor="middle" dominantBaseline="middle" fill="#0f172a" fontSize={fs} fontWeight="600">
                  {p.name.slice(0, 22)}
                </text>
                <text x={p.x + w / 2} y={p.y + h / 2 + fs * 0.85} textAnchor="middle" dominantBaseline="middle" fill="#334155" fontSize={fs * 0.85}>
                  {Math.round(w)}×{Math.round(h)}
                </text>
              </g>
            );
          })
        )}
      </svg>
    </div>
  );
}

function ProjectDetail({ projectId, setView }) {
  const [project, setProject] = useState(null);
  const [materials, setMaterials] = useState([]);
  const [clients, setClients] = useState([]);
  const [furOpen, setFurOpen] = useState(null); // {roomId, furniture}
  const [roomForm, setRoomForm] = useState(null);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [versions, setVersions] = useState([]);
  const load = async () => {
    const [p, m, cs] = await Promise.all([api.projects.get(projectId), api.materials.list(), api.clients.list()]);
    setProject(p); setMaterials(m); setClients(cs);
  };
  const loadVersions = async () => {
    try { const v = await api.projects.versions(projectId); setVersions(v); } catch {}
  };
  useEffect(() => { load(); }, [projectId]);
  const openHistory = () => { loadVersions(); setHistoryOpen(true); };
  const restoreVersion = async (vid) => {
    if (!confirm('Restore this version? Current state will be saved as a snapshot first.')) return;
    try {
      await api.projects.restore(projectId, vid);
      toast.success('Version restored');
      setHistoryOpen(false);
      await load();
      await loadVersions();
    } catch (e) { toast.error(e.message); }
  };

  const save = async (patch) => {
    const p = await api.projects.update(projectId, patch);
    setProject(p);
  };

  const addRoom = () => setRoomForm({ id: null, name: '', width: 3600, length: 3000, height: 2900, wallFinish: '', floorFinish: '', ceilingFinish: '', doors: 1, windows: 1, electricalPoints: 6, plumbingPoints: 0, furniture: [] });
  const saveRoom = async () => {
    const rooms = [...(project.rooms || [])];
    if (roomForm.id) {
      const idx = rooms.findIndex((r) => r.id === roomForm.id);
      if (idx >= 0) rooms[idx] = { ...rooms[idx], ...roomForm };
    } else {
      rooms.push({ ...roomForm, id: crypto.randomUUID(), furniture: [] });
    }
    await save({ rooms });
    setRoomForm(null); toast.success('Room saved');
  };
  const delRoom = async (id) => { await save({ rooms: project.rooms.filter((r) => r.id !== id) }); toast.success('Room removed'); };
  const duplicateRoom = async (room) => {
    const clone = {
      ...room,
      id: crypto.randomUUID(),
      name: room.name + ' (Copy)',
      furniture: (room.furniture || []).map((f) => ({ ...f, id: crypto.randomUUID() })),
    };
    const rooms = [...(project.rooms || [])];
    const idx = rooms.findIndex((r) => r.id === room.id);
    rooms.splice(idx + 1, 0, clone);
    await save({ rooms });
    toast.success('Room duplicated');
  };
  const saveMilestone = async () => {
    const label = window.prompt('Milestone name?\nExamples: "V1 sent to client", "Post-approval revision", "Ready for handover"');
    if (!label) return;
    try {
      await api.projects.update(projectId, { __versionLabel: label });
      toast.success('Milestone saved: ' + label);
    } catch (e) { toast.error(e.message); }
  };
  const renameVersion = async (v) => {
    const label = window.prompt('Rename this snapshot', v.label || '');
    if (!label || label === v.label) return;
    try {
      await api.projects.renameVersion(projectId, v.id, label);
      setVersions((arr) => arr.map((x) => x.id === v.id ? { ...x, label } : x));
      toast.success('Renamed');
    } catch (e) { toast.error(e.message); }
  };
  const [compareIds, setCompareIds] = useState([]);
  const [compareOpen, setCompareOpen] = useState(false);
  const toggleCompare = (vid) => {
    setCompareIds((arr) => {
      if (arr.includes(vid)) return arr.filter((x) => x !== vid);
      if (arr.length >= 2) return [arr[1], vid];
      return [...arr, vid];
    });
  };
  const addFurniture = (roomId) => {
    const nf = { id: crypto.randomUUID(), type: 'Wardrobe', name: 'New Wardrobe', width: 2400, height: 2400, depth: 600, shelves: 6, drawers: 3, shutters: 4, material: materials.find((m) => m.category === 'Boards')?.name || '', finish: materials.find((m) => m.category === 'Surface Finish')?.name || '', sheetSize: '8x4' };
    setFurOpen({ roomId, furniture: nf, isNew: true });
  };
  const saveFurniture = async (fur) => {
    const rooms = project.rooms.map((r) => {
      if (r.id !== furOpen.roomId) return r;
      const list = r.furniture || [];
      const idx = list.findIndex((f) => f.id === fur.id);
      if (idx >= 0) list[idx] = fur; else list.push(fur);
      return { ...r, furniture: list };
    });
    await save({ rooms });
    setFurOpen(null); toast.success('Item saved');
  };
  const delFurniture = async (roomId, fid) => {
    const rooms = project.rooms.map((r) => r.id === roomId ? { ...r, furniture: r.furniture.filter((f) => f.id !== fid) } : r);
    await save({ rooms });
    toast.success('Item deleted');
  };
  const duplicateFurniture = async (roomId, fur) => {
    const rooms = project.rooms.map((r) => {
      if (r.id !== roomId) return r;
      const clone = { ...fur, id: crypto.randomUUID(), name: fur.name + ' (Copy)' };
      const list = [...(r.furniture || [])];
      const idx = list.findIndex((f) => f.id === fur.id);
      list.splice(idx + 1, 0, clone);
      return { ...r, furniture: list };
    });
    await save({ rooms });
    toast.success('Item duplicated');
  };

  const exportPDF = () => {
    const doc = generateQuotationPDF(project, { name: 'Interia Studio', tagline: 'Premium Interior Design & Estimation', address: 'Mumbai • Bengaluru • Delhi' });
    downloadPDF(doc, `Quotation-${project.name}.pdf`);
    toast.success('PDF downloaded');
  };
  const exportXLSX = () => {
    const wb = generateBOQExcel(project);
    downloadXLSX(wb, `BOQ-${project.name}.xlsx`);
    toast.success('Excel BOQ downloaded');
  };
  const portalUrl = typeof window !== 'undefined' ? `${window.location.origin}/portal/${projectId}` : '';
  const copyPortalLink = async () => {
    try { await navigator.clipboard.writeText(portalUrl); toast.success('Client link copied to clipboard'); }
    catch { toast.error('Copy failed — link: ' + portalUrl); }
  };
  const sendWhatsApp = () => {
    if (!project) return;
    const compiled = computeProject(project);
    const advance = Math.round(compiled.totals.final * 0.5);
    const client = clients.find((c) => c.id === project.clientId);
    let phoneRaw = (client?.phone || '').replace(/\D/g, '');
    if (phoneRaw.startsWith('0')) phoneRaw = phoneRaw.slice(1);
    // Default to India country code if 10-digit number
    if (phoneRaw && phoneRaw.length === 10) phoneRaw = '91' + phoneRaw;
    const msg = `Hi ${project.clientName || ''},\n\nHere is the quotation for *${project.name}*:\n\n• Rooms: ${project.rooms?.length || 0}\n• Total Items: ${compiled.itemsBreakdown.length}\n• *Grand Total: ${fmtINR(compiled.totals.final)}*\n• Advance (50%): ${fmtINR(advance)}\n\nReview and approve online here:\n${portalUrl}\n\n— Interia Studio`;
    const url = `https://wa.me/${phoneRaw}?text=${encodeURIComponent(msg)}`;
    window.open(url, '_blank');
    if (!phoneRaw) toast.info('Client phone not saved — WhatsApp opened with picker');
    else toast.success(`Opening WhatsApp for ${client?.name}`);
  };

  if (!project) return <div className="p-6"><Loader2 className="w-6 h-6 animate-spin" /></div>;
  const compiled = computeProject(project);

  return (
    <div className="p-6 space-y-4 max-w-[1600px] mx-auto">
      <div className="flex items-center gap-2">
        <Button size="icon" variant="ghost" onClick={() => setView('projects')}><ArrowLeft className="w-4 h-4" /></Button>
        <div className="flex-1">
          <div className="text-xs text-muted-foreground">Projects / {project.clientName}</div>
          <h1 className="text-2xl font-bold">{project.name}</h1>
        </div>
        <Badge>{project.status}</Badge>
        <Button variant="outline" size="sm" onClick={openHistory}><History className="w-4 h-4 mr-2" />History</Button>
        <Button variant="outline" size="sm" onClick={copyPortalLink}><Share2 className="w-4 h-4 mr-2" />Share Link</Button>
        <Button variant="outline" size="sm" onClick={sendWhatsApp} className="text-emerald-600 hover:text-emerald-700"><MessageCircle className="w-4 h-4 mr-2" />WhatsApp</Button>
        <Button variant="outline" onClick={exportXLSX}><FileSpreadsheet className="w-4 h-4 mr-2" />BOQ Excel</Button>
        <Button onClick={exportPDF}><FileText className="w-4 h-4 mr-2" />Quotation PDF</Button>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        <StatCard icon={Building2} label="Rooms" value={project.rooms?.length || 0} />
        <StatCard icon={Layers} label="Furniture Items" value={compiled.itemsBreakdown.length} />
        <StatCard icon={Package} label="Material Cost" value={fmtINR(compiled.totals.material)} />
        <StatCard icon={Wrench} label="Labour Cost" value={fmtINR(compiled.totals.manufacturing)} />
        <StatCard icon={DollarSign} label="Grand Total" value={fmtINR(compiled.totals.final)} />
      </div>

      <Tabs defaultValue="rooms">
        <TabsList><TabsTrigger value="rooms">Rooms & Furniture</TabsTrigger><TabsTrigger value="cutting">Cutting Layout</TabsTrigger><TabsTrigger value="boq">BOQ</TabsTrigger><TabsTrigger value="cost">Cost Summary</TabsTrigger><TabsTrigger value="settings">Settings</TabsTrigger></TabsList>
        <TabsContent value="rooms" className="space-y-4">
          <Button onClick={addRoom} variant="outline"><Plus className="w-4 h-4 mr-2" />Add Room</Button>
          {(project.rooms || []).map((room) => {
            const roomCalc = { items: (room.furniture || []).map((f) => computeFurniture(f, project.rates)) };
            const roomTotal = roomCalc.items.reduce((s, c) => s + c.costs.final, 0);
            return (
              <Card key={room.id}>
                <CardHeader className="flex flex-row items-center justify-between">
                  <div>
                    <CardTitle className="text-base">{room.name}</CardTitle>
                    <CardDescription>{room.width}×{room.length}×{room.height} mm • {room.furniture?.length || 0} items • <span className="text-primary font-semibold">{fmtINR(roomTotal)}</span></CardDescription>
                  </div>
                  <div className="flex gap-1">
                    <Button size="sm" variant="outline" onClick={() => addFurniture(room.id)}><Plus className="w-4 h-4 mr-1" />Add Item</Button>
                    <Button size="icon" variant="ghost" onClick={() => duplicateRoom(room)} title="Duplicate room"><Copy className="w-4 h-4" /></Button>
                    <Button size="icon" variant="ghost" onClick={() => setRoomForm(room)}><Edit3 className="w-4 h-4" /></Button>
                    <Button size="icon" variant="ghost" onClick={() => delRoom(room.id)}><Trash2 className="w-4 h-4" /></Button>
                  </div>
                </CardHeader>
                <CardContent>
                  {(room.furniture || []).length === 0 ? (
                    <div className="text-sm text-muted-foreground text-center py-6">No items in this room yet.</div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                      {room.furniture.map((f) => {
                        const c = computeFurniture(f, project.rates);
                        return (
                          <div key={f.id} className="p-3 rounded-lg border bg-muted/30 hover:bg-muted transition group cursor-pointer" onClick={() => setFurOpen({ roomId: room.id, furniture: f })}>
                            <div className="flex items-start justify-between">
                              <div className="flex-1 min-w-0">
                                <div className="text-xs text-muted-foreground uppercase tracking-wide">{f.type}</div>
                                <div className="font-semibold truncate">{f.name}</div>
                                <div className="text-xs text-muted-foreground">{f.width}×{f.height}×{f.depth} mm</div>
                              </div>
                              <div className="flex opacity-0 group-hover:opacity-100 transition">
                                <button onClick={(e) => { e.stopPropagation(); duplicateFurniture(room.id, f); }} className="p-1 hover:text-primary" title="Duplicate item"><Copy className="w-3 h-3" /></button>
                                <button onClick={(e) => { e.stopPropagation(); delFurniture(room.id, f.id); }} className="p-1 hover:text-destructive" title="Delete item"><Trash2 className="w-3 h-3" /></button>
                              </div>
                            </div>
                            <div className="mt-2 flex items-center justify-between text-xs">
                              <div>{c.quantities.sheetCount} sheets • {c.quantities.wastagePct}% waste</div>
                              <div className="font-bold text-primary">{fmtINR(c.costs.final)}</div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })}
          {!project.rooms?.length && <div className="text-center py-10 text-muted-foreground">Add a room to begin.</div>}
        </TabsContent>
        <TabsContent value="cutting" className="space-y-4">
          <CuttingLayout project={project} />
        </TabsContent>
        <TabsContent value="boq">
          <Card><CardContent className="p-0">
            <Table>
              <TableHeader><TableRow><TableHead>Room</TableHead><TableHead>Item</TableHead><TableHead>Sheets</TableHead><TableHead>Waste%</TableHead><TableHead>Laminate</TableHead><TableHead>Edge Band</TableHead><TableHead>Hardware</TableHead><TableHead className="text-right">Total</TableHead></TableRow></TableHeader>
              <TableBody>
                {compiled.itemsBreakdown.map((it, i) => (
                  <TableRow key={i}>
                    <TableCell className="text-xs">{it.roomName}</TableCell>
                    <TableCell><div className="font-medium">{it.furniture.name}</div><div className="text-xs text-muted-foreground">{it.furniture.type}</div></TableCell>
                    <TableCell>{it.calc.quantities.sheetCount}</TableCell>
                    <TableCell>{it.calc.quantities.wastagePct}%</TableCell>
                    <TableCell>{it.calc.quantities.laminateAreaSqm} sqm</TableCell>
                    <TableCell>{it.calc.quantities.edgeBandLengthM} m</TableCell>
                    <TableCell className="text-xs">{it.calc.quantities.hinges}H • {it.calc.quantities.channels}C • {it.calc.quantities.handles}Hd</TableCell>
                    <TableCell className="text-right font-semibold">{fmtINR(it.calc.costs.final)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent></Card>
        </TabsContent>
        <TabsContent value="cost">
          <Card><CardContent className="p-6 max-w-xl">
            <div className="space-y-2 text-sm">
              <div className="flex justify-between"><span className="text-muted-foreground">Total Material</span><span className="font-medium">{fmtINR(compiled.totals.material)}</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground">Manufacturing & Labour</span><span className="font-medium">{fmtINR(compiled.totals.manufacturing)}</span></div>
              <Separator />
              <div className="flex justify-between font-semibold"><span>Sub Total</span><span>{fmtINR(compiled.totals.subtotal)}</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground">Design & Profit</span><span>{fmtINR(compiled.totals.profit)}</span></div>
              {compiled.totals.discount > 0 && <div className="flex justify-between text-emerald-600"><span>Discount</span><span>-{fmtINR(compiled.totals.discount)}</span></div>}
              <div className="flex justify-between"><span className="text-muted-foreground">GST 18%</span><span>{fmtINR(compiled.totals.gst)}</span></div>
              <Separator />
              <div className="flex justify-between text-2xl font-bold text-primary"><span>Grand Total</span><span>{fmtINR(compiled.totals.final)}</span></div>
            </div>
          </CardContent></Card>
        </TabsContent>
        <TabsContent value="settings">
          <Card><CardContent className="p-6 space-y-3 max-w-2xl">
            <h3 className="font-semibold">Project Rates & Margins</h3>
            <div className="grid grid-cols-2 gap-3">
              {Object.entries(project.rates || {}).map(([k, v]) => (
                <div key={k} className="space-y-1"><Label className="text-xs uppercase">{k}</Label><Input type="number" step="0.01" value={v} onChange={(e) => save({ rates: { ...project.rates, [k]: +e.target.value } })} /></div>
              ))}
            </div>
          </CardContent></Card>
        </TabsContent>
      </Tabs>

      <FurnitureEditor furniture={furOpen?.furniture} onChange={() => {}} onClose={() => setFurOpen(null)} onSave={saveFurniture} materials={materials} />

      <Sheet open={historyOpen} onOpenChange={setHistoryOpen}>
        <SheetContent side="right" className="w-full sm:max-w-lg overflow-y-auto scrollbar-thin">
          <SheetHeader>
            <SheetTitle className="flex items-center gap-2"><History className="w-4 h-4" />Version History</SheetTitle>
            <SheetDescription>Every save is snapshotted. Rewind, rename, or compare any two versions.</SheetDescription>
          </SheetHeader>
          <div className="mt-3 flex gap-2">
            <Button size="sm" variant="outline" className="flex-1" onClick={saveMilestone}>
              <Sparkle className="w-3.5 h-3.5 mr-1.5" />Save Milestone
            </Button>
            {compareIds.length === 2 && (
              <Button size="sm" onClick={() => setCompareOpen(true)}>
                <Layers className="w-3.5 h-3.5 mr-1.5" />Compare ({compareIds.length}/2)
              </Button>
            )}
            {compareIds.length > 0 && compareIds.length < 2 && (
              <div className="flex-1 text-xs text-muted-foreground self-center">Select {2 - compareIds.length} more to compare</div>
            )}
          </div>
          <div className="mt-4 space-y-2">
            {versions.length === 0 && <div className="text-center py-10 text-sm text-muted-foreground">No saved versions yet.</div>}
            {versions.map((v, i) => {
              const snap = v.snapshot || {};
              const rooms = (snap.rooms || []).length;
              const items = (snap.rooms || []).reduce((s, r) => s + (r.furniture?.length || 0), 0);
              const total = snap.rooms ? computeProject(snap).totals.final : 0;
              const isRecent = i === 0;
              const isSelected = compareIds.includes(v.id);
              return (
                <div key={v.id} className={`relative pl-6 pb-4 border-l-2 ${isRecent ? 'border-primary' : 'border-muted'}`}>
                  <div className={`absolute -left-[7px] top-1 w-3 h-3 rounded-full ${isRecent ? 'bg-primary' : 'bg-muted-foreground/40'}`} />
                  <Card className={isSelected ? 'ring-2 ring-primary' : ''}>
                    <CardContent className="p-3">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <input type="checkbox" checked={isSelected} onChange={() => toggleCompare(v.id)} className="h-3.5 w-3.5" title="Select to compare" />
                            <Badge variant={isRecent ? 'default' : 'secondary'} className="text-[10px] h-5 cursor-pointer hover:opacity-80" onClick={() => renameVersion(v)} title="Click to rename">{v.label || 'Auto-save'}</Badge>
                            {isRecent && <span className="text-[10px] uppercase tracking-wider text-primary font-semibold">Latest</span>}
                            <button onClick={() => renameVersion(v)} className="text-muted-foreground hover:text-foreground" title="Rename"><Edit3 className="w-3 h-3" /></button>
                          </div>
                          <div className="text-xs text-muted-foreground mt-1">{new Date(v.createdAt).toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}</div>
                          <div className="mt-2 grid grid-cols-3 gap-2 text-xs">
                            <div><span className="text-muted-foreground">Rooms:</span> <span className="font-medium">{rooms}</span></div>
                            <div><span className="text-muted-foreground">Items:</span> <span className="font-medium">{items}</span></div>
                            <div><span className="text-muted-foreground">Total:</span> <span className="font-semibold text-primary">{fmtINR(total)}</span></div>
                          </div>
                          <div className="text-xs text-muted-foreground mt-1">Status: {snap.status || 'Draft'}</div>
                        </div>
                        <Button size="sm" variant="outline" onClick={() => restoreVersion(v.id)}>
                          <RotateCcw className="w-3 h-3 mr-1.5" />Restore
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                </div>
              );
            })}
          </div>
        </SheetContent>
      </Sheet>

      <Dialog open={compareOpen} onOpenChange={setCompareOpen}>
        <DialogContent className="max-w-5xl max-h-[85vh] overflow-y-auto scrollbar-thin">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2"><Layers className="w-4 h-4" />Compare Versions</DialogTitle>
            <DialogDescription>Side-by-side diff of the two selected snapshots.</DialogDescription>
          </DialogHeader>
          {(() => {
            const a = versions.find((x) => x.id === compareIds[0]);
            const b = versions.find((x) => x.id === compareIds[1]);
            if (!a || !b) return <div className="text-sm text-muted-foreground">Select two snapshots to compare.</div>;
            // Order older on left
            const [left, right] = new Date(a.createdAt) < new Date(b.createdAt) ? [a, b] : [b, a];
            const lProj = left.snapshot, rProj = right.snapshot;
            const lCalc = computeProject(lProj), rCalc = computeProject(rProj);
            const lRoomIds = new Set((lProj.rooms || []).map((r) => r.id));
            const rRoomIds = new Set((rProj.rooms || []).map((r) => r.id));
            const delta = rCalc.totals.final - lCalc.totals.final;
            const itemsL = lCalc.itemsBreakdown.length, itemsR = rCalc.itemsBreakdown.length;
            const RoomList = ({ project, otherRoomIds, otherProject }) => (
              <div className="space-y-2">
                {(project.rooms || []).map((r) => {
                  const otherRoom = (otherProject.rooms || []).find((x) => x.id === r.id);
                  const isNew = !otherRoomIds.has(r.id);
                  return (
                    <div key={r.id} className={`p-2 rounded border ${isNew ? 'border-emerald-400 bg-emerald-500/5' : 'border-border'}`}>
                      <div className="flex items-center justify-between">
                        <div className="text-sm font-medium">
                          {r.name} {isNew && <Badge variant="secondary" className="ml-1 text-[10px] bg-emerald-500/20 text-emerald-700">NEW</Badge>}
                        </div>
                        <div className="text-xs text-muted-foreground">{r.furniture?.length || 0} items</div>
                      </div>
                      <div className="mt-1 space-y-0.5">
                        {(r.furniture || []).map((f) => {
                          const otherFur = otherRoom ? (otherRoom.furniture || []).find((x) => x.id === f.id) : null;
                          const isNewItem = !otherFur;
                          const isChanged = otherFur && (otherFur.width !== f.width || otherFur.height !== f.height || otherFur.depth !== f.depth || otherFur.shelves !== f.shelves || otherFur.drawers !== f.drawers || otherFur.shutters !== f.shutters || otherFur.material !== f.material || otherFur.finish !== f.finish);
                          const cls = isNewItem ? 'text-emerald-600' : isChanged ? 'text-amber-600' : 'text-muted-foreground';
                          return (
                            <div key={f.id} className={`text-xs flex justify-between ${cls}`}>
                              <span className="truncate">
                                {isNewItem && '+ '}{isChanged && '~ '}{f.name}
                              </span>
                              <span className="whitespace-nowrap ml-2">{f.width}×{f.height}×{f.depth}</span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            );
            return (
              <>
                <div className="grid grid-cols-2 gap-4 pb-3 border-b">
                  <div>
                    <div className="text-xs uppercase tracking-wider text-muted-foreground font-semibold">Older</div>
                    <div className="font-semibold">{left.label || 'Auto-save'}</div>
                    <div className="text-xs text-muted-foreground">{new Date(left.createdAt).toLocaleString('en-IN')}</div>
                    <div className="mt-2 text-sm">
                      <span className="text-muted-foreground">Rooms:</span> {(lProj.rooms || []).length} • {' '}
                      <span className="text-muted-foreground">Items:</span> {itemsL} • {' '}
                      <span className="text-muted-foreground">Total:</span> <span className="font-semibold">{fmtINR(lCalc.totals.final)}</span>
                    </div>
                  </div>
                  <div>
                    <div className="text-xs uppercase tracking-wider text-muted-foreground font-semibold">Newer</div>
                    <div className="font-semibold">{right.label || 'Auto-save'}</div>
                    <div className="text-xs text-muted-foreground">{new Date(right.createdAt).toLocaleString('en-IN')}</div>
                    <div className="mt-2 text-sm">
                      <span className="text-muted-foreground">Rooms:</span> {(rProj.rooms || []).length} • {' '}
                      <span className="text-muted-foreground">Items:</span> {itemsR} • {' '}
                      <span className="text-muted-foreground">Total:</span> <span className="font-semibold">{fmtINR(rCalc.totals.final)}</span>
                    </div>
                  </div>
                </div>
                <div className="p-3 rounded-lg bg-primary/5 border border-primary/20">
                  <div className="text-xs uppercase tracking-wider text-muted-foreground font-semibold mb-1">Summary of changes</div>
                  <div className="flex flex-wrap gap-3 text-sm">
                    <div><span className="text-muted-foreground">Items:</span> <span className={`font-semibold ${itemsR > itemsL ? 'text-emerald-600' : itemsR < itemsL ? 'text-red-600' : ''}`}>{itemsR - itemsL >= 0 ? '+' : ''}{itemsR - itemsL}</span></div>
                    <div><span className="text-muted-foreground">Rooms:</span> <span className="font-semibold">{(rProj.rooms || []).length - (lProj.rooms || []).length >= 0 ? '+' : ''}{(rProj.rooms || []).length - (lProj.rooms || []).length}</span></div>
                    <div><span className="text-muted-foreground">Cost delta:</span> <span className={`font-semibold ${delta > 0 ? 'text-emerald-600' : delta < 0 ? 'text-red-600' : ''}`}>{delta >= 0 ? '+' : '-'}{fmtINR(Math.abs(delta))}</span></div>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <div className="text-xs uppercase tracking-wider text-muted-foreground font-semibold mb-2">Older Version</div>
                    <RoomList project={lProj} otherRoomIds={rRoomIds} otherProject={rProj} />
                  </div>
                  <div>
                    <div className="text-xs uppercase tracking-wider text-muted-foreground font-semibold mb-2">Newer Version</div>
                    <RoomList project={rProj} otherRoomIds={lRoomIds} otherProject={lProj} />
                  </div>
                </div>
                <div className="pt-2 text-xs text-muted-foreground border-t">
                  Legend: <span className="text-emerald-600">+ green = added</span> • <span className="text-amber-600">~ amber = changed dimensions/material</span>
                </div>
              </>
            );
          })()}
          <DialogFooter>
            <Button variant="outline" onClick={() => { setCompareIds([]); setCompareOpen(false); }}>Clear selection</Button>
            <Button onClick={() => setCompareOpen(false)}>Close</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!roomForm} onOpenChange={(o) => !o && setRoomForm(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>{roomForm?.id ? 'Edit' : 'New'} Room</DialogTitle></DialogHeader>
          {roomForm && (
            <div className="grid grid-cols-2 gap-3">
              <div className="col-span-2 space-y-1"><Label>Room Name</Label><Input value={roomForm.name} onChange={(e) => setRoomForm({ ...roomForm, name: e.target.value })} placeholder="e.g. Master Bedroom" /></div>
              <div className="space-y-1"><Label>Width (mm)</Label><Input type="number" value={roomForm.width} onChange={(e) => setRoomForm({ ...roomForm, width: +e.target.value })} /></div>
              <div className="space-y-1"><Label>Length (mm)</Label><Input type="number" value={roomForm.length} onChange={(e) => setRoomForm({ ...roomForm, length: +e.target.value })} /></div>
              <div className="space-y-1"><Label>Height (mm)</Label><Input type="number" value={roomForm.height} onChange={(e) => setRoomForm({ ...roomForm, height: +e.target.value })} /></div>
              <div className="space-y-1"><Label>Wall Finish</Label><Input value={roomForm.wallFinish} onChange={(e) => setRoomForm({ ...roomForm, wallFinish: e.target.value })} /></div>
              <div className="space-y-1"><Label>Floor Finish</Label><Input value={roomForm.floorFinish} onChange={(e) => setRoomForm({ ...roomForm, floorFinish: e.target.value })} /></div>
              <div className="space-y-1"><Label>Ceiling Finish</Label><Input value={roomForm.ceilingFinish} onChange={(e) => setRoomForm({ ...roomForm, ceilingFinish: e.target.value })} /></div>
              <div className="space-y-1"><Label>Doors</Label><Input type="number" value={roomForm.doors} onChange={(e) => setRoomForm({ ...roomForm, doors: +e.target.value })} /></div>
              <div className="space-y-1"><Label>Windows</Label><Input type="number" value={roomForm.windows} onChange={(e) => setRoomForm({ ...roomForm, windows: +e.target.value })} /></div>
              <div className="space-y-1"><Label>Electrical Pts</Label><Input type="number" value={roomForm.electricalPoints} onChange={(e) => setRoomForm({ ...roomForm, electricalPoints: +e.target.value })} /></div>
              <div className="space-y-1"><Label>Plumbing Pts</Label><Input type="number" value={roomForm.plumbingPoints} onChange={(e) => setRoomForm({ ...roomForm, plumbingPoints: +e.target.value })} /></div>
            </div>
          )}
          <DialogFooter><Button onClick={saveRoom}>Save Room</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function Materials() {
  const [items, setItems] = useState([]);
  const [cat, setCat] = useState('All');
  useEffect(() => { api.materials.list().then(setItems); }, []);
  const cats = ['All', ...Array.from(new Set(items.map((i) => i.category)))];
  const filtered = cat === 'All' ? items : items.filter((i) => i.category === cat);
  return (
    <div className="p-6 space-y-4 max-w-[1600px] mx-auto">
      <div><h1 className="text-2xl font-bold">Material Master</h1><p className="text-sm text-muted-foreground">{items.length} materials • Indian market rates</p></div>
      <div className="flex gap-2 flex-wrap">{cats.map((c) => (
        <button key={c} onClick={() => setCat(c)} className={`px-3 py-1.5 text-xs rounded-full border transition ${cat === c ? 'bg-primary text-primary-foreground border-primary' : 'hover:bg-muted'}`}>{c}</button>
      ))}</div>
      <Card><Table>
        <TableHeader><TableRow><TableHead>Name</TableHead><TableHead>Brand</TableHead><TableHead>SKU</TableHead><TableHead>Unit</TableHead><TableHead className="text-right">Purchase</TableHead><TableHead className="text-right">Selling</TableHead><TableHead>GST</TableHead><TableHead>Stock</TableHead></TableRow></TableHeader>
        <TableBody>{filtered.map((m) => (
          <TableRow key={m.id}>
            <TableCell><div className="font-medium">{m.name}</div><div className="text-xs text-muted-foreground">{m.category} {m.thickness ? '• ' + m.thickness + 'mm' : ''}</div></TableCell>
            <TableCell className="text-sm">{m.brand}</TableCell>
            <TableCell className="text-xs font-mono">{m.sku}</TableCell>
            <TableCell className="text-xs">{m.unit}</TableCell>
            <TableCell className="text-right">{fmtINR(m.purchaseRate)}</TableCell>
            <TableCell className="text-right font-semibold">{fmtINR(m.sellingRate)}</TableCell>
            <TableCell className="text-xs">{m.gst}%</TableCell>
            <TableCell><Badge variant="secondary" className="text-xs">{m.stock}</Badge></TableCell>
          </TableRow>
        ))}</TableBody>
      </Table></Card>
    </div>
  );
}

async function compressImage(dataUrl, maxWidth = 400) {
  return new Promise((resolve) => {
    const img = new window.Image();
    img.onload = () => {
      const scale = Math.min(1, maxWidth / img.width);
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
      resolve(canvas.toDataURL('image/jpeg', 0.72));
    };
    img.onerror = () => resolve(dataUrl);
    img.src = dataUrl;
  });
}

function AIAssistant({ setView, setSelectedProject }) {
  const [msgs, setMsgs] = useState([{ role: 'assistant', content: "Hi! I'm your Interior AI. Describe what you need (e.g., 'I need a modular kitchen for a 10x8 ft space') OR upload a room photo and I'll suggest furniture that fits your space & style." }]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [lastSuggestions, setLastSuggestions] = useState([]);
  const [projects, setProjects] = useState([]);
  const [clients, setClients] = useState([]);
  const [imgPreview, setImgPreview] = useState(null);
  const [imgBase64, setImgBase64] = useState(null);
  const [gallery, setGallery] = useState([]);
  const [galleryOpen, setGalleryOpen] = useState(false);
  const [galleryFilterClient, setGalleryFilterClient] = useState('__all__');
  const [selectedClientId, setSelectedClientId] = useState('');
  const fileRef = React.useRef();

  const loadGallery = () => api.photos.list().then(setGallery).catch(() => {});
  useEffect(() => {
    api.projects.list().then(setProjects);
    api.clients.list().then(setClients);
    loadGallery();
  }, []);

  const onFile = (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    if (f.size > 5 * 1024 * 1024) return toast.error('Image too large (max 5MB)');
    const reader = new FileReader();
    reader.onload = () => {
      setImgBase64(reader.result);
      setImgPreview(reader.result);
      toast.success('Image ready — describe what you want or click Send');
    };
    reader.readAsDataURL(f);
  };

  const send = async (msg) => {
    const q = (msg || input).trim();
    if (!q && !imgBase64) return;
    const userMsg = { role: 'user', content: q || 'Analyze this room photo', image: imgPreview };
    setMsgs((m) => [...m, userMsg]);
    setInput(''); setLoading(true);
    const currentImg = imgBase64;
    setImgBase64(null); setImgPreview(null);
    try {
      const res = await api.ai(q || 'Analyze this room photo and suggest furniture', null, currentImg);
      setMsgs((m) => [...m, { role: 'assistant', content: res.reply, tips: res.tips, suggestions: res.suggestions }]);
      if (res.suggestions?.length) setLastSuggestions(res.suggestions);
      // Save to gallery if photo was analyzed
      if (currentImg) {
        try {
          const thumb = await compressImage(currentImg, 400);
          const saved = await api.photos.save({
            image: thumb,
            message: q || 'Room photo analysis',
            reply: res.reply || '',
            suggestions: res.suggestions || [],
            tips: res.tips || [],
            clientId: selectedClientId || null,
            clientName: clients.find((c) => c.id === selectedClientId)?.name || null,
          });
          setGallery((g) => [saved, ...g]);
        } catch (e) { console.warn('Gallery save failed', e); }
      }
    } catch (e) { toast.error(e.message); } finally { setLoading(false); }
  };

  const applyToProject = async (projectId, suggestions) => {
    const list = suggestions || lastSuggestions;
    if (!list.length) return;
    const project = await api.projects.get(projectId);
    const newRoom = { id: crypto.randomUUID(), name: 'AI Suggested Room', width: 3600, length: 3000, height: 2900, doors: 1, windows: 1, electricalPoints: 6, plumbingPoints: 0, furniture: list.map((s) => ({ id: crypto.randomUUID(), sheetSize: '8x4', ...s })) };
    await api.projects.update(projectId, { rooms: [...(project.rooms || []), newRoom] });
    toast.success('Added to project!');
    setSelectedProject(projectId); setView('project-detail');
  };

  const deletePhoto = async (id) => {
    await api.photos.remove(id);
    setGallery((g) => g.filter((x) => x.id !== id));
    toast.success('Removed');
  };

  const quickPrompts = ['I need a modular kitchen', 'Suggest a master bedroom wardrobe', 'Design a TV unit for living room', 'Home office setup for 1 person'];

  return (
    <div className="p-6 max-w-4xl mx-auto space-y-4">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary to-accent flex items-center justify-center shadow-lg">
          <Sparkles className="w-5 h-5 text-white" />
        </div>
        <div className="flex-1">
          <h1 className="text-2xl font-bold">AI Assistant</h1>
          <p className="text-sm text-muted-foreground">Describe your requirement or upload a room photo — get instant furniture suggestions.</p>
        </div>
        <Button variant="outline" size="sm" onClick={() => { loadGallery(); setGalleryOpen(true); }}>
          <ImageIcon className="w-4 h-4 mr-2" />Photo History <Badge variant="secondary" className="ml-2 h-5 text-[10px]">{gallery.length}</Badge>
        </Button>
      </div>
      <Card className="flex flex-col h-[65vh]">
        <ScrollArea className="flex-1 p-4">
          <div className="space-y-4">
            {msgs.map((m, i) => (
              <div key={i} className={`flex gap-3 ${m.role === 'user' ? 'flex-row-reverse' : ''}`}>
                <div className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 ${m.role === 'user' ? 'bg-primary text-white' : 'bg-gradient-to-br from-primary to-accent text-white'}`}>
                  {m.role === 'user' ? '👤' : <Bot className="w-4 h-4" />}
                </div>
                <div className={`flex-1 space-y-2 max-w-[80%] ${m.role === 'user' ? 'items-end flex flex-col' : ''}`}>
                  {m.image && (
                    <img src={m.image} alt="upload" className="rounded-lg max-w-xs border" />
                  )}
                  {m.content && <div className={`rounded-2xl px-4 py-2.5 text-sm ${m.role === 'user' ? 'bg-primary text-primary-foreground' : 'bg-muted'}`}>{m.content}</div>}
                  {m.suggestions?.length > 0 && (
                    <div className="space-y-1 w-full">
                      {m.suggestions.map((s, j) => (
                        <div key={j} className="p-2.5 rounded-lg border bg-card text-xs">
                          <div className="font-semibold">{s.name} <span className="text-muted-foreground font-normal">({s.type})</span></div>
                          <div className="text-muted-foreground">{s.width}×{s.height}×{s.depth} mm • {s.shutters || 0} shutters • {s.drawers || 0} drawers • {s.shelves || 0} shelves</div>
                          <div className="text-muted-foreground">Material: {s.material} • Finish: {s.finish}</div>
                        </div>
                      ))}
                      <div className="flex gap-2 pt-1">
                        <Select onValueChange={(v) => applyToProject(v)}>
                          <SelectTrigger className="h-8 text-xs"><SelectValue placeholder="Apply to project..." /></SelectTrigger>
                          <SelectContent>{projects.map((p) => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}</SelectContent>
                        </Select>
                      </div>
                    </div>
                  )}
                  {m.tips?.length > 0 && (
                    <div className="space-y-1">{m.tips.map((t, k) => <div key={k} className="text-xs text-muted-foreground flex gap-1"><Sparkle className="w-3 h-3 text-primary mt-0.5" />{t}</div>)}</div>
                  )}
                </div>
              </div>
            ))}
            {loading && <div className="flex gap-2 items-center text-sm text-muted-foreground"><Loader2 className="w-4 h-4 animate-spin" /> Thinking...</div>}
          </div>
        </ScrollArea>
        <div className="border-t p-3 space-y-2">
          {imgPreview && (
            <div className="flex items-center gap-2 p-2 rounded-lg border bg-muted/50">
              <img src={imgPreview} alt="preview" className="w-16 h-16 rounded object-cover" />
              <div className="flex-1 text-xs text-muted-foreground">Room photo attached — describe what you want or press Send.</div>
              <Button size="icon" variant="ghost" onClick={() => { setImgBase64(null); setImgPreview(null); }}><X className="w-4 h-4" /></Button>
            </div>
          )}
          <div className="flex gap-1.5 flex-wrap">{quickPrompts.map((p) => (
            <button key={p} onClick={() => send(p)} className="text-xs px-2.5 py-1 rounded-full border hover:bg-muted transition">{p}</button>
          ))}</div>
          <div className="flex gap-2">
            <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={onFile} />
            <Button variant="outline" size="icon" onClick={() => fileRef.current?.click()} title="Upload room photo"><Camera className="w-4 h-4" /></Button>
            <Input value={input} onChange={(e) => setInput(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && send()} placeholder={imgPreview ? "Describe what you need for this room..." : "Ask me about interior design..."} />
            <Button onClick={() => send()} disabled={loading}>Send</Button>
          </div>
          {imgPreview && (
            <div className="flex items-center gap-2 pt-1">
              <span className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold">Save for client:</span>
              <Select value={selectedClientId} onValueChange={setSelectedClientId}>
                <SelectTrigger className="h-7 text-xs w-56"><SelectValue placeholder="(Optional) Choose client" /></SelectTrigger>
                <SelectContent>{clients.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}</SelectContent>
              </Select>
            </div>
          )}
        </div>
      </Card>

      <Sheet open={galleryOpen} onOpenChange={setGalleryOpen}>
        <SheetContent side="right" className="w-full sm:max-w-xl overflow-y-auto scrollbar-thin">
          <SheetHeader>
            <SheetTitle className="flex items-center gap-2"><ImageIcon className="w-4 h-4" />Photo History Gallery</SheetTitle>
            <SheetDescription>Every room photo you've analyzed, with the AI suggestions saved for future reference.</SheetDescription>
          </SheetHeader>
          <div className="mt-3 flex items-center gap-2">
            <span className="text-xs uppercase tracking-wider text-muted-foreground font-semibold">Filter:</span>
            <Select value={galleryFilterClient} onValueChange={setGalleryFilterClient}>
              <SelectTrigger className="h-8 text-xs flex-1"><SelectValue placeholder="All clients" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="__all__">All clients</SelectItem>
                <SelectItem value="__unassigned__">Unassigned</SelectItem>
                {clients.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
              </SelectContent>
            </Select>
            {galleryFilterClient !== '__all__' && (
              <Button size="sm" variant="ghost" onClick={() => setGalleryFilterClient('__all__')}>
                <X className="w-3.5 h-3.5" />
              </Button>
            )}
          </div>
          <div className="mt-4 space-y-3">
            {(() => {
              const filtered = gallery.filter((g) => {
                if (galleryFilterClient === '__all__') return true;
                if (galleryFilterClient === '__unassigned__') return !g.clientId;
                return g.clientId === galleryFilterClient;
              });
              if (filtered.length === 0) return <div className="text-center py-10 text-sm text-muted-foreground">{gallery.length === 0 ? 'No analyzed photos yet. Upload a room photo to get started.' : 'No photos match this filter.'}</div>;
              return filtered.map((g) => (
              <Card key={g.id} className="overflow-hidden">
                <div className="flex gap-3 p-3">
                  <img src={g.image} alt="room" className="w-24 h-24 object-cover rounded-md border flex-shrink-0" />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-xs text-muted-foreground">{new Date(g.createdAt).toLocaleString('en-IN')}</div>
                        {g.clientName && <Badge variant="secondary" className="mt-0.5 text-[10px]">{g.clientName}</Badge>}
                      </div>
                      <Button size="icon" variant="ghost" onClick={() => deletePhoto(g.id)}><Trash2 className="w-3.5 h-3.5" /></Button>
                    </div>
                    <div className="text-sm font-medium truncate mt-1">{g.message}</div>
                    <div className="text-xs text-muted-foreground line-clamp-2">{g.reply}</div>
                  </div>
                </div>
                {g.suggestions?.length > 0 && (
                  <div className="border-t bg-muted/30 p-3 space-y-1.5">
                    <div className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold">
                      {g.suggestions.length} AI suggestions
                    </div>
                    {g.suggestions.slice(0, 3).map((s, k) => (
                      <div key={k} className="text-xs">
                        <span className="font-medium">{s.name}</span>{' '}
                        <span className="text-muted-foreground">— {s.width}×{s.height}×{s.depth} mm</span>
                      </div>
                    ))}
                    {g.suggestions.length > 3 && <div className="text-xs text-muted-foreground">+ {g.suggestions.length - 3} more</div>}
                    <Select onValueChange={(v) => { applyToProject(v, g.suggestions); setGalleryOpen(false); }}>
                      <SelectTrigger className="h-8 text-xs mt-2"><SelectValue placeholder="Apply to project..." /></SelectTrigger>
                      <SelectContent>{projects.map((p) => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                )}
              </Card>
              ));
            })()}
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
}

function Reports() {
  const [projects, setProjects] = useState([]);
  useEffect(() => { api.projects.list().then(setProjects); }, []);
  const revData = projects.map((p) => { const c = computeProject(p); return { name: p.name.slice(0, 20), revenue: c.totals.final, material: c.totals.material, profit: c.totals.profit }; });
  return (
    <div className="p-6 space-y-4 max-w-[1600px] mx-auto">
      <div><h1 className="text-2xl font-bold">Reports</h1><p className="text-sm text-muted-foreground">Business intelligence for your studio.</p></div>
      <Card>
        <CardHeader><CardTitle className="text-base">Project Revenue vs Material Cost</CardTitle></CardHeader>
        <CardContent className="h-80">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={revData}>
              <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
              <XAxis dataKey="name" fontSize={11} />
              <YAxis fontSize={11} />
              <Tooltip contentStyle={{ background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: 8 }} />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Bar dataKey="material" fill="hsl(var(--chart-3))" name="Material" />
              <Bar dataKey="revenue" fill="hsl(var(--chart-1))" name="Revenue" />
              <Bar dataKey="profit" fill="hsl(var(--chart-2))" name="Profit" />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card><CardHeader><CardTitle className="text-base">Sales Report</CardTitle></CardHeader><CardContent><Table><TableHeader><TableRow><TableHead>Project</TableHead><TableHead>Client</TableHead><TableHead className="text-right">Amount</TableHead></TableRow></TableHeader><TableBody>{projects.map((p) => { const c = computeProject(p); return <TableRow key={p.id}><TableCell className="text-sm">{p.name}</TableCell><TableCell className="text-xs">{p.clientName}</TableCell><TableCell className="text-right font-medium">{fmtINR(c.totals.final)}</TableCell></TableRow>; })}</TableBody></Table></CardContent></Card>
        <Card><CardHeader><CardTitle className="text-base">Profit Report</CardTitle></CardHeader><CardContent><Table><TableHeader><TableRow><TableHead>Project</TableHead><TableHead className="text-right">Cost</TableHead><TableHead className="text-right">Profit</TableHead></TableRow></TableHeader><TableBody>{projects.map((p) => { const c = computeProject(p); return <TableRow key={p.id}><TableCell className="text-sm">{p.name}</TableCell><TableCell className="text-right text-xs">{fmtINR(c.totals.subtotal)}</TableCell><TableCell className="text-right font-medium text-emerald-600">{fmtINR(c.totals.profit)}</TableCell></TableRow>; })}</TableBody></Table></CardContent></Card>
      </div>
    </div>
  );
}

function SettingsView() {
  const [company, setCompany] = useState({ name: 'Interia Studio', tagline: 'Premium Interior Design & Estimation', address: 'Mumbai • Bengaluru • Delhi', gst: '27AAAAA0000A1Z5', currency: 'INR', defaultGst: 18, defaultProfit: 25, defaultLabour: 350 });
  const [customSizes, setCustomSizes] = useState({});
  const [newSize, setNewSize] = useState({ key: '', name: '', w: 2440, h: 1220 });
  useEffect(() => {
    const s = localStorage.getItem('interia_settings'); if (s) try { setCompany(JSON.parse(s)); } catch {}
    const ss = localStorage.getItem('interia_sheet_sizes'); if (ss) try { setCustomSizes(JSON.parse(ss)); } catch {}
  }, []);
  const save = () => { localStorage.setItem('interia_settings', JSON.stringify(company)); toast.success('Settings saved'); };
  const saveSizes = (next) => {
    setCustomSizes(next);
    localStorage.setItem('interia_sheet_sizes', JSON.stringify(next));
  };
  const addSize = () => {
    if (!newSize.key || !newSize.name || !newSize.w || !newSize.h) return toast.error('All fields required');
    if (SHEET_SIZES[newSize.key]) return toast.error('This key clashes with a default size — use a different key');
    saveSizes({ ...customSizes, [newSize.key]: { name: newSize.name, w: +newSize.w, h: +newSize.h } });
    setNewSize({ key: '', name: '', w: 2440, h: 1220 });
    toast.success('Sheet size added');
  };
  const removeSize = (k) => { const c = { ...customSizes }; delete c[k]; saveSizes(c); toast.success('Removed'); };
  return (
    <div className="p-6 space-y-4 max-w-3xl mx-auto">
      <div><h1 className="text-2xl font-bold">Settings</h1><p className="text-sm text-muted-foreground">Studio-wide configuration.</p></div>
      <Card><CardHeader><CardTitle className="text-base">Company Profile</CardTitle></CardHeader><CardContent className="grid grid-cols-2 gap-3">
        <div className="col-span-2 space-y-1"><Label>Studio Name</Label><Input value={company.name} onChange={(e) => setCompany({ ...company, name: e.target.value })} /></div>
        <div className="col-span-2 space-y-1"><Label>Tagline</Label><Input value={company.tagline} onChange={(e) => setCompany({ ...company, tagline: e.target.value })} /></div>
        <div className="col-span-2 space-y-1"><Label>Address</Label><Textarea rows={2} value={company.address} onChange={(e) => setCompany({ ...company, address: e.target.value })} /></div>
        <div className="space-y-1"><Label>GST Number</Label><Input value={company.gst} onChange={(e) => setCompany({ ...company, gst: e.target.value })} /></div>
        <div className="space-y-1"><Label>Currency</Label><Input value={company.currency} onChange={(e) => setCompany({ ...company, currency: e.target.value })} /></div>
      </CardContent></Card>
      <Card><CardHeader><CardTitle className="text-base">Default Rates & Margins</CardTitle></CardHeader><CardContent className="grid grid-cols-3 gap-3">
        <div className="space-y-1"><Label>Default GST %</Label><Input type="number" value={company.defaultGst} onChange={(e) => setCompany({ ...company, defaultGst: +e.target.value })} /></div>
        <div className="space-y-1"><Label>Profit Margin %</Label><Input type="number" value={company.defaultProfit} onChange={(e) => setCompany({ ...company, defaultProfit: +e.target.value })} /></div>
        <div className="space-y-1"><Label>Labour ₹/sqft</Label><Input type="number" value={company.defaultLabour} onChange={(e) => setCompany({ ...company, defaultLabour: +e.target.value })} /></div>
      </CardContent></Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2"><Ruler className="w-4 h-4" />Sheet Sizes</CardTitle>
          <CardDescription>Add custom sheet dimensions (e.g. 6×4 or 12×4). Used in the furniture editor & cutting layout picker.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="space-y-1">
            <Label className="text-xs uppercase tracking-wider text-muted-foreground">Default Sizes (built-in)</Label>
            <div className="text-xs">
              {Object.entries(SHEET_SIZES).map(([k, v]) => (
                <div key={k} className="flex justify-between py-1 border-b last:border-0">
                  <span className="font-mono">{k}</span>
                  <span>{v.name}</span>
                </div>
              ))}
            </div>
          </div>
          <div className="space-y-1">
            <Label className="text-xs uppercase tracking-wider text-muted-foreground">Custom Sizes ({Object.keys(customSizes).length})</Label>
            {Object.keys(customSizes).length === 0 && <div className="text-xs text-muted-foreground py-2">No custom sizes yet. Add one below.</div>}
            {Object.entries(customSizes).map(([k, v]) => (
              <div key={k} className="flex items-center justify-between py-1.5 border-b last:border-0 text-xs">
                <div><span className="font-mono">{k}</span> — {v.name} <span className="text-muted-foreground">({v.w}×{v.h}mm)</span></div>
                <Button size="icon" variant="ghost" onClick={() => removeSize(k)}><Trash2 className="w-3.5 h-3.5" /></Button>
              </div>
            ))}
          </div>
          <div className="grid grid-cols-12 gap-2 items-end pt-2 border-t">
            <div className="col-span-3 space-y-1"><Label className="text-xs">Key</Label><Input placeholder="6x4" value={newSize.key} onChange={(e) => setNewSize({ ...newSize, key: e.target.value })} /></div>
            <div className="col-span-4 space-y-1"><Label className="text-xs">Display Name</Label><Input placeholder="6x4 ft (1830×1220mm)" value={newSize.name} onChange={(e) => setNewSize({ ...newSize, name: e.target.value })} /></div>
            <div className="col-span-2 space-y-1"><Label className="text-xs">Width (mm)</Label><Input type="number" value={newSize.w} onChange={(e) => setNewSize({ ...newSize, w: +e.target.value })} /></div>
            <div className="col-span-2 space-y-1"><Label className="text-xs">Height (mm)</Label><Input type="number" value={newSize.h} onChange={(e) => setNewSize({ ...newSize, h: +e.target.value })} /></div>
            <div className="col-span-1"><Button size="icon" onClick={addSize}><Plus className="w-4 h-4" /></Button></div>
          </div>
        </CardContent>
      </Card>

      <Button onClick={save}>Save Settings</Button>
    </div>
  );
}

function CommandPalette({ open, setOpen, setView, setSelectedProject }) {
  const [q, setQ] = useState('');
  const [res, setRes] = useState({ clients: [], projects: [], materials: [] });
  useEffect(() => {
    if (!q) { setRes({ clients: [], projects: [], materials: [] }); return; }
    const t = setTimeout(() => api.search(q).then(setRes).catch(() => {}), 200);
    return () => clearTimeout(t);
  }, [q]);
  useEffect(() => {
    const h = (e) => { if ((e.metaKey || e.ctrlKey) && e.key === 'k') { e.preventDefault(); setOpen(true); } };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, []);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="p-0 max-w-2xl">
        <DialogHeader className="sr-only"><DialogTitle>Search</DialogTitle></DialogHeader>
        <div className="flex items-center gap-2 px-4 border-b">
          <Search className="w-4 h-4 text-muted-foreground" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search clients, projects, materials..." className="flex-1 h-12 bg-transparent outline-none text-sm" autoFocus />
          <kbd className="text-[10px] font-mono border rounded px-1.5 py-0.5">ESC</kbd>
        </div>
        <ScrollArea className="max-h-96">
          <div className="p-2">
            {res.projects.length > 0 && <div className="px-2 pt-2 text-[10px] uppercase tracking-wider text-muted-foreground font-semibold">Projects</div>}
            {res.projects.map((p) => (
              <button key={p.id} onClick={() => { setSelectedProject(p.id); setView('project-detail'); setOpen(false); }} className="w-full text-left p-2 hover:bg-muted rounded flex items-center gap-3">
                <FolderKanban className="w-4 h-4 text-muted-foreground" /><div className="flex-1"><div className="text-sm font-medium">{p.name}</div><div className="text-xs text-muted-foreground">{p.clientName}</div></div>
              </button>
            ))}
            {res.clients.length > 0 && <div className="px-2 pt-2 text-[10px] uppercase tracking-wider text-muted-foreground font-semibold">Clients</div>}
            {res.clients.map((c) => (
              <button key={c.id} onClick={() => { setView('clients'); setOpen(false); }} className="w-full text-left p-2 hover:bg-muted rounded flex items-center gap-3">
                <Users className="w-4 h-4 text-muted-foreground" /><div className="flex-1"><div className="text-sm font-medium">{c.name}</div><div className="text-xs text-muted-foreground">{c.email}</div></div>
              </button>
            ))}
            {res.materials.length > 0 && <div className="px-2 pt-2 text-[10px] uppercase tracking-wider text-muted-foreground font-semibold">Materials</div>}
            {res.materials.map((m) => (
              <div key={m.id} className="p-2 hover:bg-muted rounded flex items-center gap-3"><Package className="w-4 h-4 text-muted-foreground" /><div className="flex-1"><div className="text-sm font-medium">{m.name}</div><div className="text-xs text-muted-foreground">{m.brand} • {fmtINR(m.sellingRate)}</div></div></div>
            ))}
            {!q && <div className="text-center py-8 text-sm text-muted-foreground">Type to search across your studio</div>}
            {q && !res.projects.length && !res.clients.length && !res.materials.length && <div className="text-center py-8 text-sm text-muted-foreground">No results</div>}
          </div>
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
}

function MobileNav({ view, setView }) {
  return (
    <nav className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-background/95 backdrop-blur border-t flex justify-around">
      {NAV.slice(0, 5).map((n) => { const Icon = n.icon; const active = view.startsWith(n.id); return (
        <button key={n.id} onClick={() => setView(n.id)} className={`flex-1 py-2.5 flex flex-col items-center gap-0.5 text-[10px] ${active ? 'text-primary' : 'text-muted-foreground'}`}>
          <Icon className="w-5 h-5" />{n.label}
        </button>
      ); })}
    </nav>
  );
}

function App() {
  const { user, save, clear } = useLocalUser();
  const [view, setView] = useState('dashboard');
  const [selectedProject, setSelectedProject] = useState(null);
  const [paletteOpen, setPaletteOpen] = useState(false);

  useEffect(() => { if (user) api.seed().catch(() => {}); }, [user]);

  if (!user) return <Login onLogin={save} />;

  const renderView = () => {
    switch (view) {
      case 'dashboard': return <Dashboard setView={setView} setSelectedProject={setSelectedProject} />;
      case 'clients': return <Clients />;
      case 'projects': return <Projects setView={setView} setSelectedProject={setSelectedProject} />;
      case 'project-detail': return <ProjectDetail projectId={selectedProject} setView={setView} />;
      case 'materials': return <Materials />;
      case 'ai': return <AIAssistant setView={setView} setSelectedProject={setSelectedProject} />;
      case 'reports': return <Reports />;
      case 'settings': return <SettingsView />;
      default: return <Dashboard setView={setView} setSelectedProject={setSelectedProject} />;
    }
  };

  return (
    <div className="min-h-screen flex">
      <Sidebar view={view} setView={setView} user={user} onLogout={clear} />
      <div className="flex-1 flex flex-col min-w-0">
        <Header onSearchOpen={() => setPaletteOpen(true)} />
        <main className="flex-1 overflow-y-auto pb-16 md:pb-0">
          <AnimatePresence mode="wait">
            <motion.div key={view + (selectedProject || '')} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.2 }}>
              {renderView()}
            </motion.div>
          </AnimatePresence>
        </main>
        <MobileNav view={view} setView={setView} />
      </div>
      <CommandPalette open={paletteOpen} setOpen={setPaletteOpen} setView={setView} setSelectedProject={setSelectedProject} />
    </div>
  );
}

export default App;
