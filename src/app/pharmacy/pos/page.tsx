"use client";

import { useEffect, useState, useRef } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useBranch } from "@/context/BranchContext";
import { QRCodeSVG } from "qrcode.react";
import Link from "next/link";
import { useInventorySync } from "@/hooks/useInventorySync";
import { submitPosSale } from "@/lib/offline/sale-submit";
import VoiceInputButton from "@/components/pharmacy/VoiceInputButton";
import SubstituteModal from "@/components/pharmacy/SubstituteModal";
import InteractionWarning from "@/components/pharmacy/InteractionWarning";
import SplitPaymentModal from "@/components/pharmacy/SplitPaymentModal";
import OfflineIndicator from "@/components/pharmacy/OfflineIndicator";
import BarcodeScannerListener from "@/components/pharmacy/BarcodeScannerListener";
import { 
  ArrowLeft, Search, Plus, Minus, Trash2, ShoppingCart, X, Printer, 
  Wallet, CheckCircle, Barcode, CreditCard, UserPlus, AlertTriangle
} from "lucide-react";
import { useLanguage } from "@/i18n/LanguageProvider";

interface CartItem {
  medicineId: string;
  name: string;
  brand?: string;
  unitPrice: number;
  purchasePrice: number;
  quantity: number;
  stock: number;
  discount: number;
}

export default function POSPage() {
  const { t: tr } = useLanguage();
  const { user } = useAuth();
  const { activeBranch } = useBranch();
  const { tick: stockSyncTick } = useInventorySync();
  
  const [search, setSearch] = useState("");
  const [results, setResults] = useState<any[]>([]);
  const [searching, setSearching] = useState(false);
  const [cart, setCart] = useState<CartItem[]>([]);
  
  const [shift, setShift] = useState<any>(null);
  const [pharmacy, setPharmacy] = useState<any>(null);
  const [showShiftModal, setShowShiftModal] = useState(false);
  const [openingCash, setOpeningCash] = useState(0);
  const [closingCash, setClosingCash] = useState(0);
  
  const [showPayment, setShowPayment] = useState(false);
  const [showReceipt, setShowReceipt] = useState<any>(null);
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [discountAmount, setDiscountAmount] = useState(0);
  const [paymentMethod, setPaymentMethod] = useState<string>("CASH");
  const [paidAmount, setPaidAmount] = useState(0);
  const [heldSale, setHeldSale] = useState<any>(null);
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);
  
  const [showSplitModal, setShowSplitModal] = useState(false);
  const [showSubstitutes, setShowSubstitutes] = useState<{id: string; name: string} | null>(null);
  const [interactionWarnings, setInteractionWarnings] = useState<any[]>([]);
  const [showInteractionWarning, setShowInteractionWarning] = useState(false);
  
  const [loyaltyInfo, setLoyaltyInfo] = useState<any>(null);
  const [loyaltyPoints, setLoyaltyPoints] = useState(0);
  const [loyaltyChecked, setLoyaltyChecked] = useState(false);
  
  const searchTimer = useRef<any>(null);
  const [barcodeInput, setBarcodeInput] = useState("");
  const [showBarcode, setShowBarcode] = useState(false);

  const loadShift = async () => {
    try {
      const res = await fetch("/api/pharmacy/pos/shift/current", { credentials: "include" });
      if (!res.ok) { setShift(null); return; }
      const text = await res.text();
      if (!text) { setShift(null); return; }
      const data = JSON.parse(text);
      setShift(data.shift || null);
    } catch (e) {
      console.error("Shift load error", e);
      setShift(null);
    }
  };

  useEffect(() => { 
    if (user) {
      loadShift(); 
      // Fetch pharmacy profile for receipt header
      fetch("/api/pharmacy/profile", { credentials: "include" })
        .then(res => res.json())
        .then(data => { if (data.pharmacy) setPharmacy(data.pharmacy); })
        .catch(console.error);
    }
  }, [user, stockSyncTick]);

  useEffect(() => {
    const onScan = (e: Event) => {
      const code = (e as CustomEvent).detail?.code;
      if (!code) return;
      fetch(`/api/pharmacy/pos/scan?barcode=${encodeURIComponent(code)}&branchId=${activeBranch?.id}`, { credentials: 'include' })
        .then((r) => r.json())
        .then((d) => { if (d.success && d.medicine) addToCart(d.medicine); })
        .catch((err) => console.error('[SCAN]', err));
    };
    window.addEventListener('tshastho:barcode-scanned', onScan);
    return () => window.removeEventListener('tshastho:barcode-scanned', onScan);
  }, []);

  useEffect(() => {
    if (searchTimer.current) clearTimeout(searchTimer.current);
    if (search.length < 2) { setResults([]); return; }
    setSearching(true);
    searchTimer.current = setTimeout(async () => {
      const res = await fetch(`/api/pharmacy/pos/medicine-search?q=${encodeURIComponent(search)}&branchId=${activeBranch?.id}`, { credentials: "include" });
      const data = await res.json();
      setResults(data.medicines || []);
      setSearching(false);
    }, 300);
    return () => { if (searchTimer.current) clearTimeout(searchTimer.current); };
  }, [search]);

  const addToCart = (med: any) => {
    const existing = cart.find(c => c.medicineId === med.id);
    if (existing) {
      if (existing.quantity >= med.stock) { setShowSubstitutes({ id: med.id, name: med.name }); return; }
      setCart(cart.map(c => c.medicineId === med.id ? { ...c, quantity: c.quantity + 1 } : c));
    } else {
      setCart([...cart, {
        medicineId: med.id, name: med.name, brand: med.brand,
        unitPrice: Number(med.sellingPrice), purchasePrice: Number(med.purchasePrice),
        quantity: 1, stock: med.stock, discount: 0,
      }]);
    }
    setSearch(""); setResults([]);
  };

  const handleBarcodeScan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!barcodeInput.trim()) return;
    const res = await fetch(`/api/pharmacy/pos/scan?barcode=${encodeURIComponent(barcodeInput.trim())}&branchId=${activeBranch?.id}`, { credentials: "include" });
    if (res.ok) {
      const data = await res.json();
      addToCart(data.medicine);
      setBarcodeInput(""); setShowBarcode(false);
    } else {
      alert(tr("px.62682d60", "Barcode not found")); setBarcodeInput("");
    }
  };

  const updateQty = (id: string, delta: number) => {
    setCart(cart.map(c => {
      if (c.medicineId !== id) return c;
      const nq = c.quantity + delta;
      if (nq <= 0) return c;
      if (nq > c.stock) return { ...c, quantity: c.stock };
      return { ...c, quantity: nq };
    }));
  };

  const removeItem = (id: string) => setCart(cart.filter(c => c.medicineId !== id));

  const subtotal = cart.reduce((s, i) => s + (i.unitPrice * i.quantity - i.discount), 0);
  const loyaltyDiscountAmount = Math.min(loyaltyPoints, loyaltyInfo?.points || 0);
  const total = Math.max(0, subtotal - discountAmount - loyaltyDiscountAmount);
  const change = Math.max(0, paidAmount - total);
  const due = Math.max(0, total - paidAmount);

  const checkLoyalty = async (phone: string) => {
    setLoyaltyChecked(false); setLoyaltyInfo(null); setLoyaltyPoints(0);
    if (!phone || phone.length < 6) return;
    try {
      const res = await fetch(`/api/pharmacy/pos/customer-loyalty?phone=${encodeURIComponent(phone)}`, { credentials: "include" });
      const data = await res.json();
      if (data.loyalty) setLoyaltyInfo(data.loyalty);
    } catch {}
    setLoyaltyChecked(true);
  };

  const handleVoiceResult = (result: { medicineName: string; quantity: number; unit?: string }) => {
    setSearch(result.medicineName);
    setTimeout(() => {
      if (results.length > 0) {
        const med = results[0];
        addToCart(med);
        for (let i = 1; i < result.quantity; i++) { setTimeout(() => addToCart(med), 50 * i); }
      } else { alert(tr("px.c5854ff1", "No medicine found for:") + " " + result.medicineName); }
    }, 500);
  };

  const handleSubstituteSelect = (sub: any) => {
    addToCart({ id: sub.id, name: sub.name, brand: sub.brand, sellingPrice: sub.sellingPrice, purchasePrice: 0, stock: sub.stock });
    setShowSubstitutes(null);
  };

  const checkInteractions = async () => {
    const names = cart.map(c => c.name);
    if (names.length < 2) return [];
    try {
      const res = await fetch("/api/pharmacy/interactions/check", {
        method: "POST", headers: { "Content-Type": "application/json" }, credentials: "include",
        body: JSON.stringify({ medicineNames: names }),
      });
      const data = await res.json();
      return data.warnings || [];
    } catch { return []; }
  };

  const completeSale = async () => {
    if (cart.length === 0) return;
    setSaving(true);
    const warnings = await checkInteractions();
    if (warnings.length > 0) { setInteractionWarnings(warnings); setShowInteractionWarning(true); setSaving(false); return; }
    
    const res = await submitPosSale({
      branchId: activeBranch?.id || undefined,
      items: cart.map(c => ({ medicineId: c.medicineId, quantity: c.quantity, unitPrice: c.unitPrice, discount: c.discount })),
      customerName: customerName || undefined, customerPhone: customerPhone || undefined,
      discountAmount, paymentMethod, paidAmount: paymentMethod === "DUE" ? 0 : (paidAmount || total),
      notes: notes || undefined, loyaltyPointsToRedeem: loyaltyPoints,
    });
    const data: any = await res.json();
    setSaving(false);
    if (res.ok) {
      setShowReceipt({ ...data.receipt, customerName, customerPhone }); setCart([]); setCustomerName(""); setCustomerPhone("");
      setDiscountAmount(0); setPaidAmount(0); setNotes(""); setPaymentMethod("CASH");
      setLoyaltyInfo(null); setLoyaltyPoints(0); setShowPayment(false); loadShift();
    } else { alert(data.message || tr("px.e99582d5", "Sale failed")); }
  };

  const handleSplitConfirm = async (splits: any[], notes: string) => {
    if (cart.length === 0) return;
    setSaving(true);
    const res = await submitPosSale({
      branchId: activeBranch?.id || undefined,
      items: cart.map(c => ({ medicineId: c.medicineId, quantity: c.quantity, unitPrice: c.unitPrice, discount: c.discount })),
      customerName: customerName || undefined, customerPhone: customerPhone || undefined,
      discountAmount, paymentMethod: "MIXED", paidAmount: splits.filter(s => s.method !== "CREDIT" && s.method !== "DUE").reduce((a, b) => a + b.amount, 0),
      notes: notes || undefined, loyaltyPointsToRedeem: loyaltyPoints, splits,
    });
    const data: any = await res.json();
    setSaving(false);
    if (res.ok) {
      setShowReceipt({ ...data.receipt, customerName, customerPhone }); setCart([]); setCustomerName(""); setCustomerPhone("");
      setDiscountAmount(0); setPaidAmount(0); setNotes(""); setShowSplitModal(false); setShowPayment(false); loadShift();
    } else { alert(data.message || tr("px.e99582d5", "Sale failed")); }
  };

  const handleOpenShift = async () => {
    const res = await fetch("/api/pharmacy/pos/shift/open", {
      method: "POST", headers: { "Content-Type": "application/json" }, credentials: "include",
      body: JSON.stringify({ openingCash }),
    });
    const data = await res.json();
    if (res.ok) { setShift(data.shift); setShowShiftModal(false); setOpeningCash(0); }
  };

  const handleCloseShift = async () => {
    const res = await fetch("/api/pharmacy/pos/shift/close", {
      method: "POST", headers: { "Content-Type": "application/json" }, credentials: "include",
      body: JSON.stringify({ closingCash }),
    });
    const data = await res.json();
    if (res.ok) {
      alert(`${tr("px.3f5965c4", "Shift closed.\nExpected: ৳")}${data.shift.expectedCash}\n${tr("px.6ee21841", "Counted: ৳")}${data.shift.closingCash}\n${tr("px.d13fddf4", "Difference: ৳")}${data.shift.difference}`);
      setShift(null); setShowShiftModal(false); setClosingCash(0);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] pb-24 print:bg-white print:pb-0">
      <style jsx global>{`
        @media print {
          @page { margin: 0; }
          html, body { 
            margin: 0 !important; 
            padding: 0 !important; 
            background: white !important; 
            overflow: hidden !important; 
            height: 100% !important; 
          }
          
          /* Hide everything by default */
          body * { visibility: hidden; }
          
          /* Collapse the main page layout so it doesn't create extra pages */
          .min-h-screen { 
            min-height: 0 !important; 
            height: 0 !important; 
            padding: 0 !important; 
            margin: 0 !important; 
            overflow: hidden !important;
          }
          
          /* Make the modal wrapper visible and position it at the top */
          .fixed.inset-0 {
            visibility: visible !important;
            position: absolute !important; /* Fixed এর বদলে absolute ব্যবহার করা হলো */
            left: 0 !important;
            top: 0 !important;
            width: 100% !important;
            height: auto !important;
            margin: 0 !important;
            padding: 0 !important;
            background: white !important;
            display: block !important;
            z-index: 9999 !important;
          }
          
          /* Reset the inner modal card */
          .fixed.inset-0 > div {
            visibility: visible !important;
            margin: 0 !important;
            padding: 0 !important;
            background: white !important;
            box-shadow: none !important;
            border: none !important;
            width: 100% !important;
            max-width: 100% !important;
            height: auto !important;
          }
          
          /* Show the receipt */
          #print-receipt, #print-receipt * { visibility: visible !important; }
          
          /* Format the receipt for printing */
          #print-receipt {
            position: static !important; /* fixed বা absolute নয়, একদম নরমাল ফ্লো-তে থাকবে */
            margin: 0 auto !important;
            width: 100% !important;
            max-width: 80mm !important;
            padding: 10px !important;
            background: white !important;
            box-shadow: none !important;
            border: none !important;
          }
          
          /* Hide print buttons */
          .no-print, .print\:hidden {
            display: none !important;
          }
        }
      `}</style>

      {/* Top Bar */}
      <div className="print:hidden bg-white/80 backdrop-blur-md border-b border-slate-200 sticky top-0 z-30 px-4 py-3 shadow-sm">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Link href="/pharmacy" className="w-10 h-10 bg-slate-100 hover:bg-slate-200 rounded-xl flex items-center justify-center transition-colors">
              <ArrowLeft className="text-slate-600" size={20} />
            </Link>
            <div>
              <h1 className="font-bold text-slate-800 text-lg">{tr("px.2b0e13ee", "POS Terminal")}</h1>
              <p className="text-[10px] text-slate-500 uppercase tracking-wider">{tr("px.0bebea9f", "Point of Sale")}</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            {shift ? (
              <>
                <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-3 py-1.5 rounded-full flex items-center gap-1.5 border border-emerald-200">
                  <span className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse"></span>{" "}{tr("px.43cdc62b", "Shift Open")}
                </span>
                <button onClick={() => setShowShiftModal(true)} className="text-xs px-4 py-2 bg-slate-100 hover:bg-slate-200 rounded-xl font-bold text-slate-700 transition-colors">
                  {tr("px.37f8e9f8", "Close Shift")}
                </button>
              </>
            ) : (
              <button onClick={() => setShowShiftModal(true)} className="text-xs px-4 py-2 bg-amber-500 hover:bg-amber-600 text-white rounded-xl font-bold shadow-md shadow-amber-500/20 transition-colors">
                {tr("px.09509cdf", "Open Shift")}
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="print:hidden max-w-7xl mx-auto p-4 grid lg:grid-cols-12 gap-6">
        
        {/* Left: Search & Cart */}
        <div className="lg:col-span-7 xl:col-span-8 space-y-5">
          
          {/* Premium Search Bar */}
          <div className="relative z-20">
            <div className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400">
              <Search size={22} />
            </div>
            <input 
              value={search} 
              onChange={(e) => setSearch(e.target.value)}
              placeholder={tr("px.c41e5598", "Search medicine by name, brand, generic...")} 
              className="w-full pl-12 pr-24 py-4 bg-white border-2 border-slate-200 focus:border-indigo-500 rounded-2xl text-base font-medium shadow-sm outline-none transition-all placeholder:text-slate-400 text-slate-800" 
            />
            <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1">
              <button type="button" onClick={() => setShowBarcode(true)} className="p-2.5 bg-indigo-50 text-indigo-600 hover:bg-indigo-100 rounded-xl transition-colors" title={tr("px.0335022f", "Scan Barcode")}>
                <Barcode size={20} />
              </button>
              <VoiceInputButton onParsed={handleVoiceResult} />
            </div>

            {/* Search Results Dropdown */}
            {search.length >= 2 && (
              <div className="absolute top-full left-0 right-0 mt-2 bg-white rounded-2xl shadow-xl border border-slate-100 overflow-hidden">
                {searching ? (
                  <div className="p-6 text-center text-slate-500 text-sm animate-pulse">{tr("px.ba2b5a5f", "Searching...")}</div>
                ) : results.length === 0 ? (
                  <div className="p-6 text-center text-slate-500 text-sm">{tr("px.dc2a61b1", "No medicines found for \"")}{search}"</div>
                ) : (
                  <div className="max-h-80 overflow-y-auto divide-y divide-slate-50">
                    {results.map((m) => (
                      <button key={m.id} onClick={() => { addToCart(m); setSearch(""); }} className="w-full p-4 text-left hover:bg-slate-50 flex justify-between items-center group transition-colors">
                        <div>
                          <div className="font-bold text-slate-800 group-hover:text-indigo-600 transition-colors">{m.name}</div>
                          <div className="text-xs text-slate-500 mt-0.5">{m.brand || m.genericName}{" "}{tr("px.1cc76313", "• Stock:")}{" "}<span className={m.stock < 10 ? "text-red-500 font-bold" : "text-emerald-600 font-bold"}>{m.stock}</span></div>
                        </div>
                        <div className="text-right">
                          <div className="font-bold text-sm text-slate-800">৳{Number(m.sellingPrice).toFixed(2)}</div>
                          <div className="text-[10px] text-indigo-500 font-semibold mt-1 flex items-center justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity"><Plus size={12}/>{" "}{tr("px.61cc55aa", "Add")}</div>
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Cart Section */}
          <div className="bg-white rounded-3xl shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-slate-100 overflow-hidden">
            <div className="p-5 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
              <h2 className="font-bold text-slate-800 flex items-center gap-2">
                {tr("px.42ac3ae2", "Cart Items")}{" "}<span className="bg-indigo-100 text-indigo-700 text-xs px-2 py-0.5 rounded-full">{cart.length}</span>
              </h2>
              
              <div className="flex items-center gap-2">
                {heldSale && (
                  <button onClick={() => { setCart(heldSale.cart); setCustomerName(heldSale.customerName); setCustomerPhone(heldSale.customerPhone); setHeldSale(null); }} className="text-xs text-emerald-600 font-bold bg-emerald-50 hover:bg-emerald-100 px-3 py-1.5 rounded-lg transition-colors border border-emerald-200 shadow-sm animate-pulse">
                    {tr("px.f4898ba9", "Resume Sale")}
                  </button>
                )}
                {cart.length > 0 && (
                  <button onClick={() => { setHeldSale({ cart, customerName, customerPhone }); setCart([]); setCustomerName(""); setCustomerPhone(""); }} className="text-xs text-amber-600 font-bold bg-amber-50 hover:bg-amber-100 px-3 py-1.5 rounded-lg transition-colors border border-amber-200">
                    {tr("px.3bd32832", "Hold")}
                  </button>
                )}
                {cart.length > 0 && (
                  <button onClick={() => { if(window.confirm(tr("px.19ae9db9", "Are you sure you want to clear the cart?"))) setCart([]) }} className="text-xs text-red-500 font-bold hover:bg-red-50 px-3 py-1.5 rounded-lg transition-colors">{tr("px.3a88a6d1", "Clear All")}</button>
                )}
              </div>

              </div>
      {cart.length === 0 ? (
              <div className="p-12 text-center flex flex-col items-center justify-center">
                <div className="w-20 h-20 bg-slate-50 rounded-full flex items-center justify-center mb-4">
                  <ShoppingCart size={32} className="text-slate-300" />
                </div>
                <h3 className="font-bold text-slate-700 mb-1">{tr("px.f07ca04b", "Cart is empty")}</h3>
                <p className="text-sm text-slate-500">{tr("px.6099df6e", "Search or scan a medicine to start billing.")}</p>
              </div>
            ) : (
              <div className="divide-y divide-slate-100 max-h-[500px] overflow-y-auto">
                {cart.map((item) => (
                  <div key={item.medicineId} className="p-4 flex items-center gap-4 hover:bg-slate-50/50 transition-colors">
                    <div className="flex-1 min-w-0">
                      <div className="font-bold text-slate-800 text-sm truncate">{item.name}</div>
                      <div className="text-xs text-slate-500 mt-0.5">৳{item.unitPrice.toFixed(2)}{" "}{tr("px.fee441d5", "/ unit")}</div>
                    </div>
                    
                    <div className="flex items-center bg-slate-100 rounded-xl p-1 shrink-0">
                      <button onClick={() => updateQty(item.medicineId, -1)} className="w-8 h-8 bg-white rounded-lg shadow-sm flex items-center justify-center text-slate-600 hover:text-red-500 transition-colors">
                        <Minus size={14} />
                      </button>
                      <input 
                        type="number" 
                        className="w-12 text-center text-sm font-bold text-slate-800 bg-transparent outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                        value={item.quantity}
                        onChange={(e) => {
                          const val = parseInt(e.target.value);
                          if (!isNaN(val) && val > 0) {
                            setCart(prev => prev.map(c => c.medicineId === item.medicineId ? { ...c, quantity: val > c.stock ? c.stock : val } : c));
                          } else if (e.target.value === "") {
                            setCart(prev => prev.map(c => c.medicineId === item.medicineId ? { ...c, quantity: 0 } : c));
                          }
                        }}
                        onBlur={() => {
                          if (item.quantity === 0) {
                            setCart(prev => prev.map(c => c.medicineId === item.medicineId ? { ...c, quantity: 1 } : c));
                          }
                        }}
                      />
                      <button onClick={() => updateQty(item.medicineId, 1)} disabled={item.quantity >= item.stock} className="w-8 h-8 bg-white rounded-lg shadow-sm flex items-center justify-center text-slate-600 hover:text-emerald-500 disabled:opacity-50 transition-colors">
                        <Plus size={14} />
                      </button>
                    </div>

                    <div className="text-right w-20 shrink-0">
                      <div className="font-bold text-slate-800 text-sm">৳{(item.unitPrice * item.quantity).toFixed(2)}</div>
                    </div>

                    <button onClick={() => removeItem(item.medicineId)} className="w-8 h-8 text-slate-300 hover:text-red-500 hover:bg-red-50 rounded-lg flex items-center justify-center shrink-0 transition-colors">
                      <Trash2 size={16} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right: Summary & Checkout */}
        <div className="lg:col-span-5 xl:col-span-4">
          <div className="bg-white rounded-3xl shadow-[0_8px_30px_rgb(0,0,0,0.06)] border border-slate-100 p-4 sm:p-5 sticky top-24">
            <h2 className="font-bold text-slate-800 text-lg mb-5 flex items-center gap-2">
              <Wallet size={18} className="text-indigo-600"/>{" "}{tr("px.dad7cf7f", "Payment Summary")}
            </h2>
            
            <div className="space-y-3 mb-6 bg-slate-50/50 p-4 rounded-2xl border border-slate-100">
              <div className="flex justify-between text-sm text-slate-600">
                <span>{tr("px.97f7359e", "Subtotal")}</span>
                <span className="font-semibold text-slate-800">৳{subtotal.toFixed(2)}</span>
              </div>
              
              <div className="flex justify-between items-center text-sm text-slate-600">
                <span>{tr("px.cf25e9e5", "Discount (৳)")}</span>
                <div className="relative">
                  <span className="absolute left-2 top-1/2 -translate-y-1/2 text-slate-400 text-xs font-bold">৳</span>
                  <input type="number" min={0} value={discountAmount} onChange={(e) => setDiscountAmount(Number(e.target.value) || 0)} className="w-24 pl-6 pr-2 py-1.5 border border-slate-200 rounded-lg text-right font-bold text-red-500 outline-none focus:border-indigo-400 bg-white" />
                </div>
              </div>

              <div className="border-t border-slate-200 pt-3 flex justify-between items-end">
                <span className="font-bold text-slate-800">{tr("px.b25928c6", "Total")}</span>
                <span className="font-black text-2xl text-indigo-600">৳{total.toFixed(2)}</span>
              </div>
            </div>

            <div className="mb-6 space-y-3">
              <div className="flex items-center gap-2 text-xs font-bold text-slate-800 uppercase tracking-wider mb-3">
                <UserPlus size={16} className="text-indigo-600"/>{" "}{tr("px.671313cf", "Customer Info (Optional)")}
              </div>
              <div>
                <label className="text-xs font-bold text-slate-700 mb-1.5 block">{tr("px.ab25d61b", "Phone Number")}</label>
                <input value={customerPhone} onChange={(e) => { setCustomerPhone(e.target.value); if(e.target.value.length===11) checkLoyalty(e.target.value); }} placeholder={tr("px.f82116e5", "01XXXXXXXXX")} className="w-full px-4 py-3 bg-white border-2 border-slate-300 rounded-xl text-base text-slate-900 font-semibold placeholder:text-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 outline-none transition-all shadow-sm" />
              </div>
              <div>
                <label className="text-xs font-bold text-slate-700 mb-1.5 block">{tr("px.75636316", "Customer Name")}</label>
                <input value={customerName} onChange={(e) => setCustomerName(e.target.value)} placeholder={tr("px.9ff3bbce", "e.g. John Doe")} className="w-full px-4 py-3 bg-white border-2 border-slate-300 rounded-xl text-base text-slate-900 font-semibold placeholder:text-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 outline-none transition-all shadow-sm" />
              </div>
            </div>

            <button onClick={() => setShowPayment(true)} disabled={cart.length === 0} className="w-full bg-slate-900 text-white py-4 rounded-2xl font-bold text-lg hover:bg-slate-800 disabled:opacity-50 transition-all shadow-xl shadow-slate-900/20 flex items-center justify-center gap-2 group">
              <CreditCard size={20} className="group-hover:scale-110 transition-transform"/>{" "}{tr("px.3ac8e9e5", "Checkout")}
            </button>
          </div>
        </div>
      </div>

      {/* --- MODALS --- */}

      {/* Shift Modal */}
      {showShiftModal && (
        <div className="print:static print:bg-white print:inset-auto print:p-0 print:z-auto fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="print:shadow-none print:w-full print:max-w-full bg-white rounded-3xl w-full max-w-sm p-6 shadow-2xl animate-in zoom-in-95 duration-200">
            <h2 className="font-bold text-xl text-slate-800 mb-5 text-center">{shift ? tr("px.37f8e9f8", "Close Shift") : tr("px.09509cdf", "Open Shift")}</h2>
            {shift ? (
              <div className="space-y-4">
                <div className="bg-slate-50 p-4 rounded-2xl space-y-2 text-sm border border-slate-100">
                  <div className="flex justify-between text-slate-600"><span>{tr("px.6f9d99c8", "Total Sales")}</span><span className="font-bold text-slate-800">৳{Number(shift.totalSales).toFixed(2)}</span></div>
                  <div className="flex justify-between text-slate-600"><span>{tr("px.68b06689", "Cash Sales")}</span><span className="font-bold text-slate-800">৳{Number(shift.totalCash).toFixed(2)}</span></div>
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2 block">{tr("px.fc6b5a6f", "Closing Cash Amount")}</label>
                  <input type="number" value={closingCash} onChange={(e) => setClosingCash(Number(e.target.value) || 0)} className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-lg font-bold focus:bg-white outline-none" />
                </div>
                <div className="flex gap-3 pt-2">
                  <button onClick={() => setShowShiftModal(false)} className="flex-1 py-3 rounded-xl bg-slate-100 hover:bg-slate-200 font-bold text-slate-700 transition-colors">{tr("px.77dfd213", "Cancel")}</button>
                  <button onClick={handleCloseShift} className="flex-1 py-3 rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold transition-colors">{tr("px.37f8e9f8", "Close Shift")}</button>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <div>
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2 block">{tr("px.92b813c6", "Opening Cash Amount")}</label>
                  <input type="number" value={openingCash} onChange={(e) => setOpeningCash(Number(e.target.value) || 0)} className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-lg font-bold focus:bg-white outline-none" />
                </div>
                <div className="flex gap-3 pt-2">
                  <button onClick={() => setShowShiftModal(false)} className="flex-1 py-3 rounded-xl bg-slate-100 hover:bg-slate-200 font-bold text-slate-700 transition-colors">{tr("px.77dfd213", "Cancel")}</button>
                  <button onClick={handleOpenShift} className="flex-1 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold transition-colors">{tr("px.09509cdf", "Open Shift")}</button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Payment Modal */}
      {showPayment && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="bg-white rounded-t-3xl sm:rounded-3xl w-full max-w-md max-h-[90vh] overflow-y-auto shadow-2xl animate-in slide-in-from-bottom sm:zoom-in-95 duration-200">
            <div className="flex justify-between items-center p-5 border-b border-slate-100 sticky top-0 bg-white/90 backdrop-blur-md z-10">
              <h2 className="font-bold text-lg text-slate-800">{tr("px.1e5e3b2f", "Complete Payment")}</h2>
              <button onClick={() => setShowPayment(false)} className="p-2 bg-slate-100 text-slate-500 rounded-full hover:bg-slate-200"><X size={18} /></button>
            </div>
            
            <div className="p-5 space-y-6">
              <div>
                <label className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-3 block">{tr("px.f383f6a2", "Payment Method")}</label>
                <div className="grid grid-cols-3 gap-2">
                  {["CASH", "CARD", "BKASH", "NAGAD", "DUE", "WALLET"].map((m) => (
                    <button key={m} type="button" onClick={() => setPaymentMethod(m)}
                      className={`py-2.5 rounded-xl text-xs font-bold border-2 transition-all ${paymentMethod === m ? "bg-indigo-600 text-white border-indigo-600 shadow-md" : "bg-white text-slate-600 border-slate-200 hover:border-indigo-300"}`}>
                      {m}
                    </button>
                  ))}
                </div>
              </div>

              {paymentMethod !== "DUE" && (
                <div>
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2 block">{tr("px.2a6590d4", "Amount Received")}</label>
                  <div className="relative">
                  <input type="number" value={paidAmount} onChange={(e) => setPaidAmount(Number(e.target.value) || 0)}
                    className="w-full px-4 py-4 bg-slate-50 border-2 border-slate-200 rounded-2xl text-2xl font-black text-slate-800 focus:bg-white focus:border-indigo-500 outline-none transition-all" placeholder="0.00" />
                </div>
                {/* Quick Cash Buttons */}
                <div className="flex gap-2 mt-2">
                  {[100, 200, 500, 1000].map(amt => (
                    <button key={amt} type="button" onClick={() => setPaidAmount(amt)} className="flex-1 py-2 bg-indigo-50 text-indigo-700 font-bold rounded-xl text-sm hover:bg-indigo-100 transition-colors border border-indigo-100">
                      {amt}
                    </button>
                  ))}
                </div>
                </div>
              )}

              <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100 space-y-2">
                {discountAmount > 0 && (
                  <div className="flex justify-between text-sm text-slate-600"><span>{tr("px.b524936d", "Discount")}</span><span className="font-bold text-red-500">-৳{discountAmount.toFixed(2)}</span></div>
                )}
                <div className="flex justify-between text-sm text-slate-600"><span>{tr("px.1821d61c", "Total Payable")}</span><span className="font-bold text-slate-800">৳{total.toFixed(2)}</span></div>
                {paymentMethod !== "DUE" && (
                  <>
                    <div className="flex justify-between text-sm text-slate-600"><span>{tr("px.30cbf1f3", "Change Return")}</span><span className="font-bold text-emerald-600">৳{change.toFixed(2)}</span></div>
                    {due > 0 && <div className="flex justify-between text-sm text-red-600"><span>{tr("px.00c45e0a", "Due Amount")}</span><span className="font-bold">৳{due.toFixed(2)}</span></div>}
                  </>
                )}
              </div>

              <textarea value={notes} onChange={(e) => setNotes(e.target.value)} placeholder={tr("px.d4f3c93b", "Add note (optional)")} rows={2} className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white outline-none" />

              <div className="space-y-3 pt-2">
                <button onClick={() => { setShowPayment(false); setShowSplitModal(true); }} className="w-full py-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold transition-colors">{tr("px.50c65d0c", "Split Payment")}</button>
                <button onClick={completeSale} disabled={saving} className="w-full py-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-lg shadow-lg shadow-emerald-600/20 transition-colors flex items-center justify-center gap-2">
                  <CheckCircle size={20} /> {saving ? tr("px.272bc02e", "Processing...") : tr("px.ebdd2780", "Complete Sale")}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Receipt Modal */}
      {showReceipt && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 print:bg-white print:p-0 print:static print:z-auto print:block print:items-start print:justify-start">
          <div id="print-receipt" className="bg-white rounded-3xl w-full max-w-[340px] shadow-2xl animate-in zoom-in-95 duration-200 overflow-hidden print:shadow-none print:rounded-none print:w-full print:max-w-none">
            
            {/* Receipt Body */}
            <div className="p-6 font-mono text-slate-800">
              
              {/* Close Button (Hidden on Print) */}
              <div className="flex justify-end mb-2 no-print">
                <button onClick={() => setShowReceipt(null)} className="p-1.5 bg-slate-100 text-slate-500 rounded-full hover:bg-slate-200 transition-colors no-print">
                  <X size={16} />
                </button>
              </div>

              {/* Pharmacy Header */}
              <div className="text-center mb-4 flex flex-col items-center justify-center">
                {pharmacy?.logo && (
                  <img src={pharmacy.logo} alt={tr("px.83fce832", "Logo")} className="w-12 h-12 object-contain mb-1 rounded-full border border-slate-100" />
                )}
                <h2 className="font-bold text-lg uppercase tracking-wider">{pharmacy?.shopName || ""}</h2>
                <p className="text-[11px] leading-tight mt-1">{pharmacy?.address || ""}</p>
                <p className="text-[11px] leading-tight">{pharmacy?.area}, {pharmacy?.city}</p>
                {pharmacy?.drugLicense && <p className="text-[11px] mt-1 font-semibold">{tr("px.fcff9cb1", "Drug Lic:")}{" "}{pharmacy.drugLicense}</p>}
              </div>

              <div className="border-t border-dashed border-slate-300 my-3"></div>

              {/* Meta Info */}
              <div className="text-[11px] space-y-1 mb-3">
                <div className="flex justify-between"><span>{tr("px.2706e3ea", "Invoice:")}</span><span>{showReceipt.saleNumber}</span></div>
                <div className="flex justify-between"><span>{tr("px.81b7d2ea", "Date:")}</span><span>{new Date(showReceipt.createdAt || Date.now()).toLocaleString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}</span></div>
                {showReceipt.customerName && <div className="flex justify-between"><span>{tr("px.5e0d7363", "Customer:")}</span><span>{showReceipt.customerName}</span></div>}
                {showReceipt.customerPhone && <div className="flex justify-between"><span>{tr("px.daeea4d0", "Phone:")}</span><span>{showReceipt.customerPhone}</span></div>}
              </div>

              <div className="border-t border-dashed border-slate-300 my-3"></div>

              {/* Items List */}
              <div className="mb-3">
                <div className="flex justify-between text-[10px] font-bold mb-1">
                  <span className="w-1/2">{tr("px.ecdda59a", "Item")}</span>
                  <span className="w-1/4 text-center">{tr("px.1e5ff9e5", "Qty")}</span>
                  <span className="w-1/4 text-right">{tr("px.43dc8532", "Amount")}</span>
                </div>
                <div className="space-y-2">
                  {showReceipt.items?.map((i: any, idx: number) => (
                    <div key={idx} className="text-[11px]">
                      <div className="flex justify-between items-start w-full">
                        <span className="w-1/2 truncate pr-2">{i.name}</span>
                        <span className="w-1/4 text-center">{i.qty} × {Number(i.price).toFixed(2)}</span>
                        <span className="w-1/4 text-right">{Number(i.subtotal).toFixed(2)}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="border-t border-dashed border-slate-300 my-3"></div>

              {/* Totals */}
              <div className="text-[11px] space-y-1.5 mb-4">
                <div className="flex justify-between"><span>{tr("px.0db16380", "Subtotal:")}</span><span>{Number(showReceipt.subtotal).toFixed(2)}</span></div>
                {showReceipt.discount > 0 && (
                  <div className="flex justify-between text-slate-600"><span>{tr("px.811474dc", "Discount:")}</span><span>-{Number(showReceipt.discount).toFixed(2)}</span></div>
                )}
                <div className="flex justify-between font-bold text-sm mt-1 pt-1 border-t border-slate-200"><span>{tr("px.d8e7170f", "Total:")}</span><span>৳{Number(showReceipt.total).toFixed(2)}</span></div>
                <div className="flex justify-between"><span>{tr("px.06c57e4a", "Paid:")}</span><span>{Number(showReceipt.paid).toFixed(2)}</span></div>
                <div className="flex justify-between"><span>{tr("px.c5b548c4", "Change:")}</span><span>{Number(showReceipt.change).toFixed(2)}</span></div>
              </div>

              <div className="border-t border-dashed border-slate-300 my-3"></div>

              {/* Footer */}
              <div className="text-center text-[10px] text-slate-500 space-y-1">
                
              <div className="flex flex-col items-center justify-center mb-3 mt-2">
                <QRCodeSVG 
                  value={`https://tshastho.com/verify/receipt/${showReceipt.saleNumber}`} 
                  size={50} 
                  level={"M"} 
                />
                <p className="text-[8px] text-slate-400 mt-1 uppercase tracking-wider">{tr("px.71ea7d28", "Scan to Verify")}</p>
              </div>
              <p className="font-bold text-slate-700">{tr("px.9e667404", "Thank you for your purchase!")}</p>
                <p className="text-[9px] leading-tight">{tr("px.436c409b", "Return Policy: Returns accepted within 7 days with original receipt. Medicines must be unopened.")}</p>
                <div className="flex items-center justify-center gap-1 mt-3 pt-2 border-t border-slate-200">
                  <span className="text-[8px] uppercase tracking-wider">{tr("px.68976b9f", "Powered by")}</span>
                  <img src="/logo.png" alt={tr("px.0050a65c", "Tshastho")} className="h-3 object-contain" />
                </div>
              </div>

            </div>

            {/* Action Buttons (Hidden on Print) */}
            <div className="bg-slate-50 p-4 border-t border-slate-200 flex gap-3 no-print">
              <button onClick={() => window.print()} className="flex-1 py-2.5 bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 rounded-xl font-bold text-sm flex items-center justify-center gap-2 transition-colors shadow-sm">
                <Printer size={16}/>{" "}{tr("px.5b221e9c", "Print")}
              </button>
              <button onClick={() => setShowReceipt(null)} className="flex-1 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold text-sm shadow-md shadow-indigo-600/20 transition-colors">
                {tr("px.66d89d8f", "New Sale")}
              </button>
            </div>
            
          </div>
        </div>
      )}

      {/* Barcode Modal */}
      {showBarcode && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[60] flex items-center justify-center p-4">
          <div id="print-receipt" className="bg-white rounded-3xl w-full max-w-sm p-6 shadow-2xl animate-in zoom-in-95 duration-200">
            <div className="text-center mb-6">
              <div className="w-14 h-14 bg-indigo-100 rounded-full flex items-center justify-center mx-auto mb-3">
                <Barcode className="text-indigo-600" size={28} />
              </div>
              <h2 className="font-bold text-lg text-slate-800">{tr("px.0335022f", "Scan Barcode")}</h2>
              <p className="text-sm text-slate-500 mt-1">{tr("px.1ef4ffbc", "Use scanner or type barcode number")}</p>
            </div>
            
            <form onSubmit={handleBarcodeScan} className="space-y-4">
              <input autoFocus value={barcodeInput} onChange={(e) => setBarcodeInput(e.target.value)} placeholder={tr("px.308add8f", "Scan or type barcode...")} className="w-full px-4 py-4 bg-slate-50 border-2 border-slate-200 rounded-xl text-center font-mono text-lg focus:bg-white outline-none" />
              <div className="flex gap-3">
                <button type="button" onClick={() => setShowBarcode(false)} className="flex-1 py-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold transition-colors">{tr("px.77dfd213", "Cancel")}</button>
                <button type="submit" className="flex-1 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold transition-colors">{tr("px.4dba3be5", "Add Item")}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Additional Modals (from your old code) */}
      {showInteractionWarning && <InteractionWarning warnings={interactionWarnings} onClose={() => setShowInteractionWarning(false)} onAcknowledge={() => { setShowInteractionWarning(false); setInteractionWarnings([]); }} />}
      {showSubstitutes && <SubstituteModal medicineId={showSubstitutes.id} medicineName={showSubstitutes.name} onSelect={handleSubstituteSelect} onClose={() => setShowSubstitutes(null)} />}
      {showSplitModal && <SplitPaymentModal total={total} customerName={customerName || undefined} customerPhone={customerPhone || undefined} onConfirm={handleSplitConfirm} onClose={() => setShowSplitModal(false)} processing={saving} />}

    </div>
  );
}
