"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/hooks/useAuth";
import { useBranch } from "@/context/BranchContext";
import { Plus, Trash2, Save, ArrowLeft, Building2 } from "lucide-react";
import { useLanguage } from "@/i18n/LanguageProvider";

interface PurchaseItem {
  medicineId: string;
  batchNumber: string;
  mfgDate: string;
  expiryDate: string;
  quantity: number;
  unitCost: number;
}

export default function NewPurchasePage() {
  const { t: tr } = useLanguage();
  const router = useRouter();
  const { user } = useAuth();
  const { branches, activeBranch } = useBranch();
  
  const [suppliers, setSuppliers] = useState<any[]>([]);
  const [medicines, setMedicines] = useState<any[]>([]);
  const [supplierId, setSupplierId] = useState("");
  const [receivingBranchId, setReceivingBranchId] = useState("");
  const [invoiceNumber, setInvoiceNumber] = useState("");
  const [notes, setNotes] = useState("");
  const [items, setItems] = useState<PurchaseItem[]>([
    { medicineId: "", batchNumber: "", mfgDate: "", expiryDate: "", quantity: 1, unitCost: 0 },
  ]);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  // Set default branch when activeBranch loads
  useEffect(() => {
    if (activeBranch && activeBranch.id !== "ALL") {
      setReceivingBranchId(activeBranch.id);
    } else if (branches.length > 0 && !receivingBranchId) {
      // If Global is selected, default to Main branch (usually the first one)
      setReceivingBranchId(branches.find(b => !b.isGlobal)?.id || "");
    }
  }, [activeBranch, branches]);

  useEffect(() => {
    if (!user) return;
    Promise.all([
      fetch('/api/pharmacy/suppliers', { credentials: "include" }).then(r => r.json()),
      fetch('/api/pharmacy/medicines', { credentials: "include" }).then(r => r.json()),
    ]).then(([s, m]) => {
      setSuppliers(s.suppliers || []);
      setMedicines(m.medicines || []);
    });
  }, [user]);

  const addItem = () => {
    setItems([...items, { medicineId: "", batchNumber: "", mfgDate: "", expiryDate: "", quantity: 1, unitCost: 0 }]);
  };

  const removeItem = (idx: number) => {
    if (items.length === 1) return;
    setItems(items.filter((_, i) => i !== idx));
  };

  const updateItem = (idx: number, field: keyof PurchaseItem, value: any) => {
    const next = [...items];
    (next[idx] as any)[field] = value;
    setItems(next);
  };

  const total = items.reduce((sum, i) => sum + (Number(i.quantity) || 0) * (Number(i.unitCost) || 0), 0);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage("");

    if (!supplierId) { setMessage(tr("px.73ff2623", "Please select a supplier")); return; }
    if (!receivingBranchId) { setMessage(tr("px.96d10445", "Please select a receiving branch")); return; }
    if (items.some(i => !i.medicineId || !i.batchNumber || !i.expiryDate)) {
      setMessage(tr("px.d68011cb", "Please fill all item fields (medicine, batch number, expiry)"));
      return;
    }

    setSaving(true);
    const res = await fetch("/api/pharmacy/purchases", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({
        supplierId,
        branchId: receivingBranchId, // <-- Hybrid PO Integration
        invoiceNumber: invoiceNumber || undefined,
        notes: notes || undefined,
        items,
      }),
    });

    const data = await res.json();
    setSaving(false);

    if (res.ok) {
      router.push("/pharmacy/purchases");
    } else {
      setMessage(data.message || tr("px.7d69c76e", "Failed to create purchase"));
    }
  };

  return (
    <div className="p-4 max-w-5xl mx-auto pb-32">
      <div className="flex items-center gap-3 mb-4">
        <button onClick={() => router.back()} className="p-2 hover:bg-slate-100 rounded-lg">
          <ArrowLeft size={20} />
        </button>
        <h1 className="text-xl font-bold text-slate-800">{tr("px.ab431d5b", "New Purchase Order")}</h1>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Supplier & Branch */}
        <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-100 space-y-4">
          <div>
            <label className="text-xs font-medium text-slate-600 mb-1 block">{tr("px.396c65e6", "Supplier *")}</label>
            <select required value={supplierId} onChange={(e) => setSupplierId(e.target.value)} className="w-full px-4 py-3 border border-slate-200 rounded-xl text-sm bg-white">
              <option value="">{tr("px.cfce5268", "Select supplier")}</option>
              {suppliers.map((s) => (
                <option key={s.id} value={s.id}>{s.name}{s.companyName ? ` (${s.companyName})` : ""}</option>
              ))}
            </select>
          </div>

          {/* Branch Selector */}
          <div>
            <label className="text-xs font-medium text-slate-600 mb-1 flex items-center gap-1">
              <Building2 size={14} className="text-indigo-500" />{" "}{tr("px.3a80b096", "Receive To Branch *")}
            </label>
            <select required value={receivingBranchId} onChange={(e) => setReceivingBranchId(e.target.value)} className="w-full px-4 py-3 border border-indigo-200 rounded-xl text-sm bg-indigo-50/30 font-medium text-indigo-900">
              <option value="" disabled>{tr("px.fcf716ea", "Select branch")}</option>
              {branches.filter(b => !b.isGlobal).map((b) => (
                <option key={b.id} value={b.id}>{b.name} {b.isMain ? tr("px.e62e838d", "(Main)") : ""}</option>
              ))}
            </select>
            <p className="text-[10px] text-slate-400 mt-1">{tr("px.9fd5d4af", "Stock will be added to this branch's inventory upon receiving.")}</p>
          </div>

          <div>
            <label className="text-xs font-medium text-slate-600 mb-1 block">{tr("px.7754684c", "Invoice Number")}</label>
            <input value={invoiceNumber} onChange={(e) => setInvoiceNumber(e.target.value)} placeholder={tr("px.0c6c4102", "Optional")} className="w-full px-4 py-3 border border-slate-200 rounded-xl text-sm" />
          </div>
        </div>

        {/* Items */}
        <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-100">
          <div className="flex justify-between items-center mb-3">
            <h2 className="font-bold text-slate-800">{tr("px.44d25b5d", "Items")}</h2>
            <button type="button" onClick={addItem} className="flex items-center gap-1 text-sm text-blue-600 font-medium">
              <Plus size={14} />{" "}{tr("px.4dba3be5", "Add Item")}
            </button>
          </div>

          <div className="space-y-4">
            {items.map((item, idx) => (
              <div key={idx} className="border border-slate-200 rounded-xl p-3">
                <div className="flex justify-between items-center mb-2">
                  <span className="text-xs font-medium text-slate-500">{tr("px.f870922d", "Item #")}{idx + 1}</span>
                  {items.length > 1 && (
                    <button type="button" onClick={() => removeItem(idx)} className="p-1 text-red-500 hover:bg-red-50 rounded">
                      <Trash2 size={14} />
                    </button>
                  )}
                </div>

                <select required value={item.medicineId} onChange={(e) => updateItem(idx, "medicineId", e.target.value)} className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm mb-2 bg-white">
                  <option value="">{tr("px.d81884dd", "Select medicine")}</option>
                  {medicines.map((m) => (
                    <option key={m.id} value={m.id}>{m.name}{m.brand ? ` - ${m.brand}` : ""}</option>
                  ))}
                </select>

                <input required value={item.batchNumber} onChange={(e) => updateItem(idx, "batchNumber", e.target.value)} placeholder={tr("px.a6f0e738", "Batch number *")} className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm mb-2" />

                <div className="grid grid-cols-2 gap-2 mb-2">
                  <div>
                    <label className="text-xs text-slate-500 mb-1 block">{tr("px.da24ed95", "Mfg Date")}</label>
                    <input type="date" value={item.mfgDate} onChange={(e) => updateItem(idx, "mfgDate", e.target.value)} className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm" />
                  </div>
                  <div>
                    <label className="text-xs text-slate-500 mb-1 block">{tr("px.76b6869d", "Expiry Date *")}</label>
                    <input required type="date" value={item.expiryDate} onChange={(e) => updateItem(idx, "expiryDate", e.target.value)} className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm" />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-xs text-slate-500 mb-1 block">{tr("px.fc5722ac", "Quantity *")}</label>
                    <input required type="number" min={1} value={item.quantity} onChange={(e) => updateItem(idx, "quantity", Number(e.target.value))} className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm" />
                  </div>
                  <div>
                    <label className="text-xs text-slate-500 mb-1 block">{tr("px.ef6b74ce", "Unit Cost (৳) *")}</label>
                    <input required type="number" min={0} step="0.01" value={item.unitCost} onChange={(e) => updateItem(idx, "unitCost", Number(e.target.value))} className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm" />
                  </div>
                </div>

                <div className="mt-2 text-right text-xs text-slate-500">
                  {tr("px.0db16380", "Subtotal:")}{" "}<span className="font-bold text-slate-800">৳{((Number(item.quantity) || 0) * (Number(item.unitCost) || 0)).toFixed(2)}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Notes */}
        <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-100">
          <label className="text-xs font-medium text-slate-600 mb-1 block">{tr("px.70440046", "Notes")}</label>
          <textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={2} placeholder={tr("px.0c6c4102", "Optional")} className="w-full px-4 py-3 border border-slate-200 rounded-xl text-sm" />
        </div>

        {message && (
          <div className="bg-red-50 border border-red-200 text-red-700 p-3 rounded-xl text-sm">
            {message}
          </div>
        )}
      </form>

      {/* Sticky Bottom */}
      <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-slate-200 p-4 shadow-lg z-40">
        <div className="max-w-5xl mx-auto flex items-center justify-between gap-3">
          <div>
            <p className="text-xs text-slate-500">{tr("px.490aaabf", "Total Amount")}</p>
            <p className="text-xl font-bold text-slate-800">৳{total.toFixed(2)}</p>
          </div>
          <button onClick={handleSubmit} disabled={saving} className="flex items-center justify-center gap-2 bg-blue-600 text-white px-6 py-3 rounded-xl font-medium disabled:opacity-50 shadow-md">
            <Save size={16} /> {saving ? tr("px.28ea7667", "Creating...") : tr("px.4e10c1b7", "Create Purchase")}
          </button>
        </div>
      </div>
    </div>
  );
}
