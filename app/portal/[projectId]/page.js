'use client';
import React, { useEffect, useState, use } from 'react';
import { toast } from 'sonner';
import { Loader2, CheckCircle2, FileText, FileSpreadsheet, IndianRupee, Building2, Layers, Wallet, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { motion } from 'framer-motion';
import { api } from '@/lib/api';
import { computeProject, fmtINR } from '@/lib/calc';
import { generateQuotationPDF, generateBOQExcel, downloadPDF, downloadXLSX } from '@/lib/export';

export default function ClientPortalPage({ params }) {
  const { projectId } = use(params);
  const [project, setProject] = useState(null);
  const [loading, setLoading] = useState(true);
  const [approving, setApproving] = useState(false);
  const [showPay, setShowPay] = useState(false);

  useEffect(() => {
    api.portal.get(projectId).then(setProject).catch(() => toast.error('Project not found')).finally(() => setLoading(false));
  }, [projectId]);

  const approve = async () => {
    setApproving(true);
    try {
      await api.portal.approve(projectId, { clientName: project.clientName });
      const p = await api.portal.get(projectId);
      setProject(p);
      toast.success('Quotation approved! We’ll be in touch shortly.');
    } catch (e) { toast.error(e.message); } finally { setApproving(false); }
  };

  const exportPDF = () => {
    const doc = generateQuotationPDF(project, { name: 'Interia Studio', tagline: 'Premium Interior Design & Estimation', address: 'Mumbai • Bengaluru • Delhi' });
    downloadPDF(doc, `Quotation-${project.name}.pdf`);
  };
  const exportXLSX = () => {
    const wb = generateBOQExcel(project);
    downloadXLSX(wb, `BOQ-${project.name}.xlsx`);
  };

  if (loading) return <div className="min-h-screen flex items-center justify-center"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>;
  if (!project) return <div className="min-h-screen flex items-center justify-center text-muted-foreground">Project not found. Please contact your designer.</div>;

  const c = computeProject(project);
  const advance = Math.round(c.totals.final * 0.5);
  const isApproved = project.status === 'Approved';

  return (
    <div className="min-h-screen bg-gradient-to-b from-background via-background to-primary/5">
      {/* Hero */}
      <div className="bg-gradient-to-br from-primary via-primary to-accent text-primary-foreground">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10">
          <div className="flex items-center gap-2 mb-2 opacity-90">
            <Layers className="w-4 h-4" /><span className="text-xs uppercase tracking-widest">Interia Studio</span>
          </div>
          <h1 className="text-3xl md:text-4xl font-bold">Quotation for {project.clientName}</h1>
          <p className="opacity-90 mt-1">{project.name}</p>
          <div className="flex flex-wrap gap-2 mt-4">
            <Badge variant="secondary" className="bg-white/20 text-white border-white/30">Designer: {project.designer || 'Interia Team'}</Badge>
            <Badge variant="secondary" className="bg-white/20 text-white border-white/30">Timeline: {project.timeline || '60-90 days'}</Badge>
            <Badge variant="secondary" className="bg-white/20 text-white border-white/30">Status: {project.status}</Badge>
          </div>
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-6">
        {isApproved && (
          <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }}>
            <Card className="border-emerald-500/40 bg-emerald-500/5">
              <CardContent className="p-4 flex items-center gap-3">
                <CheckCircle2 className="w-6 h-6 text-emerald-600" />
                <div>
                  <div className="font-semibold text-emerald-700">Thank you! Your quotation has been approved.</div>
                  <div className="text-sm text-muted-foreground">Our team will reach out to you within 24 hours to confirm next steps.</div>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        )}

        {/* Summary stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <Card><CardContent className="p-4"><div className="text-xs uppercase text-muted-foreground">Rooms</div><div className="text-2xl font-bold mt-1 flex items-center gap-1.5"><Building2 className="w-5 h-5 text-primary" />{project.rooms?.length || 0}</div></CardContent></Card>
          <Card><CardContent className="p-4"><div className="text-xs uppercase text-muted-foreground">Items</div><div className="text-2xl font-bold mt-1 flex items-center gap-1.5"><Layers className="w-5 h-5 text-primary" />{c.itemsBreakdown.length}</div></CardContent></Card>
          <Card><CardContent className="p-4"><div className="text-xs uppercase text-muted-foreground">Advance (50%)</div><div className="text-xl font-bold mt-1 text-emerald-600">{fmtINR(advance)}</div></CardContent></Card>
          <Card><CardContent className="p-4"><div className="text-xs uppercase text-muted-foreground">Grand Total</div><div className="text-xl font-bold mt-1 text-primary">{fmtINR(c.totals.final)}</div></CardContent></Card>
        </div>

        {/* Rooms breakdown */}
        {(project.rooms || []).map((r) => {
          const items = (r.furniture || []).map((f) => c.itemsBreakdown.find((b) => b.furniture.id === f.id)).filter(Boolean);
          const rTotal = items.reduce((s, it) => s + it.calc.costs.final, 0);
          return (
            <Card key={r.id}>
              <CardHeader className="flex flex-row items-start justify-between">
                <div>
                  <CardTitle className="text-base">{r.name}</CardTitle>
                  <div className="text-xs text-muted-foreground">{r.width}×{r.length}×{r.height} mm</div>
                </div>
                <div className="text-lg font-bold text-primary">{fmtINR(rTotal)}</div>
              </CardHeader>
              <CardContent className="space-y-2">
                {items.map((it) => (
                  <div key={it.furniture.id} className="flex items-start justify-between py-2 border-b last:border-0">
                    <div className="flex-1 min-w-0 pr-3">
                      <div className="text-xs uppercase tracking-wider text-muted-foreground">{it.furniture.type}</div>
                      <div className="font-medium">{it.furniture.name}</div>
                      <div className="text-xs text-muted-foreground">{it.furniture.width}×{it.furniture.height}×{it.furniture.depth} mm • {it.furniture.material} • {it.furniture.finish}</div>
                    </div>
                    <div className="text-right">
                      <div className="font-semibold">{fmtINR(it.calc.costs.final)}</div>
                      <div className="text-xs text-muted-foreground">incl. GST</div>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          );
        })}

        {/* Cost summary */}
        <Card>
          <CardHeader><CardTitle className="text-base">Cost Summary</CardTitle></CardHeader>
          <CardContent className="max-w-md ml-auto space-y-1.5 text-sm">
            <div className="flex justify-between"><span className="text-muted-foreground">Material Cost</span><span>{fmtINR(c.totals.material)}</span></div>
            <div className="flex justify-between"><span className="text-muted-foreground">Manufacturing & Labour</span><span>{fmtINR(c.totals.manufacturing)}</span></div>
            <div className="flex justify-between"><span className="text-muted-foreground">Design & Profit</span><span>{fmtINR(c.totals.profit)}</span></div>
            {c.totals.discount > 0 && <div className="flex justify-between text-emerald-600"><span>Discount</span><span>-{fmtINR(c.totals.discount)}</span></div>}
            <div className="flex justify-between"><span className="text-muted-foreground">GST (18%)</span><span>{fmtINR(c.totals.gst)}</span></div>
            <Separator />
            <div className="flex justify-between text-xl font-bold text-primary"><span>Grand Total</span><span>{fmtINR(c.totals.final)}</span></div>
          </CardContent>
        </Card>

        {/* Terms */}
        <Card>
          <CardHeader><CardTitle className="text-base">Terms & Conditions</CardTitle></CardHeader>
          <CardContent className="text-sm text-muted-foreground space-y-1">
            <div>1. Payment: 50% advance on approval, 30% on material delivery, 20% on installation.</div>
            <div>2. Timeline: {project.timeline || '60-90 days'} from advance receipt.</div>
            <div>3. Warranty: 1 year against manufacturing defects. Hardware warranty as per brand.</div>
            <div>4. Site should be ready free of any construction/plumbing work before installation.</div>
            <div>5. Quotation valid for 15 days. Prices subject to material availability.</div>
          </CardContent>
        </Card>

        {/* CTA */}
        <div className="sticky bottom-0 -mx-4 sm:-mx-6 px-4 sm:px-6 py-4 bg-background/95 backdrop-blur border-t">
          <div className="max-w-5xl mx-auto flex flex-wrap items-center gap-3">
            <Button variant="outline" onClick={exportPDF}><FileText className="w-4 h-4 mr-2" />Download PDF</Button>
            <Button variant="outline" onClick={exportXLSX}><FileSpreadsheet className="w-4 h-4 mr-2" />Download BOQ</Button>
            <div className="flex-1" />
            {!isApproved && (
              <Button size="lg" onClick={approve} disabled={approving}>
                {approving && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                <CheckCircle2 className="w-4 h-4 mr-2" />Approve Quotation
              </Button>
            )}
            <Button size="lg" variant={isApproved ? 'default' : 'secondary'} onClick={() => setShowPay(true)}>
              <Wallet className="w-4 h-4 mr-2" />Pay Advance {fmtINR(advance)}
            </Button>
          </div>
        </div>

        <div className="text-center text-xs text-muted-foreground pt-2 pb-6">
          Powered by <span className="font-semibold text-primary">Interia</span> — AI Interior Estimation Platform
        </div>

        {showPay && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50" onClick={() => setShowPay(false)}>
            <Card className="max-w-md w-full" onClick={(e) => e.stopPropagation()}>
              <CardHeader><CardTitle className="flex items-center gap-2"><Sparkles className="w-5 h-5 text-primary" />Online Payment</CardTitle></CardHeader>
              <CardContent className="space-y-3">
                <div className="p-3 rounded-lg bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900 text-sm text-amber-900 dark:text-amber-200">
                  <div className="font-semibold mb-1">Payment gateway connection pending</div>
                  Online payment (Razorpay / Stripe) is not connected yet. Please contact your designer for bank transfer / UPI details, or ask the studio admin to enable an online payment gateway.
                </div>
                <div className="text-sm"><span className="text-muted-foreground">Amount to pay: </span><span className="font-bold text-primary text-lg">{fmtINR(advance)}</span></div>
                <Button className="w-full" onClick={() => setShowPay(false)}>Got it</Button>
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </div>
  );
}
