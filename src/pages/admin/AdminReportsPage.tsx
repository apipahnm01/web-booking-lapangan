import { useMemo, useState } from 'react';
import { useAdminData } from '@/lib/useAdminData';
import { formatRupiah, exportToCSV } from '@/lib/store';
import { FileBarChart, Download, TrendingUp, ClipboardList, Users, CheckSquare, Circle, RefreshCw, FileText } from 'lucide-react';

type ReportType = 'bookings'|'payments'|'checkins'|'customers';
type PeriodType = 'day'|'month'|'year';

function printReport(title: string, headers: string[], rows: (string|number)[][], summary: string[]) {
  const popup = window.open('', '_blank', 'width=1000,height=750');
  if (!popup) {
    alert('Izinkan pop-up browser untuk membuat PDF. Setelah halaman cetak terbuka, pilih Save as PDF.');
    return;
  }
  const safe = (value: string|number) => String(value).replace(/[&<>"]/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[char] || char));
  popup.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>${safe(title)}</title>
  <style>body{font-family:Arial,sans-serif;color:#172033;padding:28px}h1{font-size:22px;margin-bottom:5px}p{color:#555;font-size:12px}.summary{display:flex;gap:24px;margin:20px 0}.summary div{padding:12px;border:1px solid #ddd;border-radius:8px}table{width:100%;border-collapse:collapse;font-size:11px;margin-top:18px}th,td{border:1px solid #ddd;padding:8px;text-align:left}th{background:#f1f4f8}footer{margin-top:24px;font-size:10px;color:#777}@media print{body{padding:0}}</style></head><body>
  <h1>SportBooking — ${safe(title)}</h1><p>Dicetak: ${safe(new Date().toLocaleString('id-ID'))}</p>
  <div class="summary">${summary.map(s=>'<div>'+safe(s)+'</div>').join('')}</div>
  <table><thead><tr>${headers.map(h=>'<th>'+safe(h)+'</th>').join('')}</tr></thead><tbody>
  ${rows.map(row=>'<tr>'+row.map(cell=>'<td>'+safe(cell)+'</td>').join('')+'</tr>').join('')}
  </tbody></table><footer>Laporan dibuat dari data aplikasi SportBooking.</footer>
  <script>window.onload=()=>window.print();</script></body></html>`);
  popup.document.close();
}

export default function AdminReportsPage() {
  const { bookings, payments, checkIns, customers, courts, loading, error, reload } = useAdminData();
  const [reportType,setReportType] = useState<ReportType>('bookings');
  const [periodType,setPeriodType] = useState<PeriodType>('month');
  const [selectedYear,setSelectedYear] = useState(new Date().getFullYear());
  const [selectedMonth,setSelectedMonth] = useState(new Date().getMonth()+1);
  const [selectedDate,setSelectedDate] = useState(new Date().toISOString().slice(0,10));

  const successfulPayments=payments.filter(p=>p.status==='success');
  const paidBookings=bookings.filter(b=>b.status==='paid'||b.status==='checked_in');
  const allDates=bookings.map(b=>b.date).filter(Boolean);
  const availableYears=Array.from(new Set([new Date().getFullYear(),...allDates.map(d=>Number(d.slice(0,4))).filter(y=>Number.isFinite(y))])).sort((a,b)=>b-a);
  const matchesPeriod=(dateValue:string) => {
    if(!dateValue) return false;
    const date=dateValue.slice(0,10);
    if(periodType==='day') return date===selectedDate;
    if(periodType==='month') return date.slice(0,7)===`${selectedYear}-${String(selectedMonth).padStart(2,'0')}`;
    return date.slice(0,4)===String(selectedYear);
  };
  const filteredBookings=useMemo(()=>bookings.filter(b=>matchesPeriod(b.date)),[bookings,periodType,selectedDate,selectedMonth,selectedYear]);
  const filteredPaid=filteredBookings.filter(b=>b.status==='paid'||b.status==='checked_in');
  const filteredPayments=payments.filter(p=>matchesPeriod(p.createdAt));
  const filteredCheckIns=checkIns.filter(c=>matchesPeriod(c.date));
  const periodLabel=periodType==='day'?selectedDate:periodType==='month'?new Date(selectedYear,selectedMonth-1,1).toLocaleDateString('id-ID',{month:'long',year:'numeric'}):String(selectedYear);
  const totalRevenue=filteredPaid.reduce((sum,b)=>sum+b.totalPrice,0);
  const monthlyRevenue=Array.from({length:12},(_,month)=>{const rows=paidBookings.filter(b=>{const d=b.date||'';return d.slice(0,4)===String(selectedYear)&&Number(d.slice(5,7))===month+1;});return {month:new Date(selectedYear,month,1).toLocaleDateString('id-ID',{month:'long'}),count:rows.length,total:rows.reduce((sum,b)=>sum+b.totalPrice,0)};});
  const revenueByCourt=courts.map(c=>{const rows=paidBookings.filter(b=>b.courtId===c.id);return {name:c.name,count:rows.length,revenue:rows.reduce((s,b)=>s+b.totalPrice,0)};});
  const types:{key:ReportType;label:string;icon:typeof ClipboardList}[]=[{key:'bookings',label:'Booking',icon:ClipboardList},{key:'payments',label:'Pembayaran',icon:TrendingUp},{key:'checkins',label:'Check-in',icon:CheckSquare},{key:'customers',label:'Customer',icon:Users}];
  const reportRows: (string|number)[][] = reportType==='bookings'
    ? filteredBookings.map(b=>[b.token,b.customerName,b.customerPhone,b.courtName,b.date,`${b.startTime}-${b.endTime}`,b.duration+' jam',formatRupiah(b.totalPrice),b.status,b.paymentMethod])
    : reportType==='payments'
    ? filteredPayments.map(p=>[p.bookingToken,formatRupiah(p.amount),p.method,p.status,new Date(p.createdAt).toLocaleString('id-ID')])
    : reportType==='checkins'
    ? filteredCheckIns.map(c=>[c.bookingToken,c.customerName,c.courtName,c.date,`${c.startTime}-${c.endTime}`,new Date(c.checkedInAt).toLocaleString('id-ID')])
    : customers.map(c=>[c.name,c.phone,c.email,c.bookings,formatRupiah(c.totalSpent)]);
  const reportHeaders=reportType==='bookings'?['Kode','Customer','HP','Lapangan','Tanggal','Jam','Durasi','Total','Status','Metode']
    :reportType==='payments'?['Kode Booking','Jumlah','Metode','Status','Tanggal']
    :reportType==='checkins'?['Kode Booking','Customer','Lapangan','Tanggal','Jam','Check-in Pada']
    :['Nama','HP','Email','Total Booking','Total Belanja'];
  function handleExport(){exportToCSV(`laporan-${reportType}-${periodLabel.replace(/[^a-z0-9]/gi,'-')}.csv`,reportHeaders,reportRows);}
  function handleExportPDF(){printReport(`Laporan ${types.find(t=>t.key===reportType)?.label} — ${periodLabel}`,reportHeaders,reportRows,[`Periode: ${periodLabel}`,`Total booking: ${filteredBookings.length}`,`Booking lunas: ${filteredPaid.length}`,`Pendapatan: ${formatRupiah(totalRevenue)}`]);}
  function handleExportAll(){exportToCSV('laporan-ringkasan.csv',['Metrik','Nilai'],[['Total Pendapatan',totalRevenue],['Total Booking',filteredBookings.length],['Booking Lunas',filteredPaid.length],['Total Check-in',filteredCheckIns.length],['Total Customer',customers.length],...revenueByCourt.map(r=>[`Pendapatan ${r.name}`,r.revenue])]);}
  function handleExportMonthly(){exportToCSV(`rekap-pendapatan-${selectedYear}.csv`,['Bulan','Tahun','Jumlah Booking Lunas','Total Pendapatan'],monthlyRevenue.map(m=>[m.month,selectedYear,m.count,m.total]));}
  return <div className="p-6 lg:p-8">
    <div className="flex items-center justify-between mb-8 flex-wrap gap-4"><div><h1 className="text-2xl font-display font-bold text-white mb-1">Laporan</h1><p className="text-white/50">Laporan booking, transaksi, dan pendapatan dari database Supabase.</p></div><div className="flex gap-2 flex-wrap"><button onClick={()=>void reload()} className="btn-secondary" disabled={loading}><RefreshCw className={`w-5 h-5 ${loading?'animate-spin':''}`}/> Muat ulang</button><button onClick={handleExportPDF} className="btn-primary"><FileText className="w-5 h-5"/> Export PDF</button><button onClick={handleExportAll} className="btn-secondary"><Download className="w-5 h-5"/> Ringkasan CSV</button><button onClick={handleExportMonthly} className="btn-secondary"><Download className="w-5 h-5"/> Rekap CSV</button><button onClick={handleExport} className="btn-secondary"><Download className="w-5 h-5"/> Export {types.find(t=>t.key===reportType)?.label}</button></div></div>
    {error&&<div className="card mb-4 border border-red-500/30 text-red-300 text-sm">{error}</div>}
    {loading?<div className="card text-center py-12 text-white/50">Memuat laporan...</div>:<>
      <div className="card mb-6"><h2 className="font-display font-bold text-white mb-4">Filter Periode Laporan</h2><div className="flex flex-wrap gap-3 items-center"><select value={periodType} onChange={e=>setPeriodType(e.target.value as PeriodType)} className="input-field sm:w-44"><option value="day">Harian</option><option value="month">Bulanan</option><option value="year">Tahunan</option></select>{periodType==='day'?<input type="date" value={selectedDate} onChange={e=>setSelectedDate(e.target.value)} className="input-field sm:w-52"/>:<><select value={selectedYear} onChange={e=>setSelectedYear(Number(e.target.value))} className="input-field sm:w-36">{availableYears.map(year=><option key={year} value={year}>{year}</option>)}</select>{periodType==='month'&&<select value={selectedMonth} onChange={e=>setSelectedMonth(Number(e.target.value))} className="input-field sm:w-44">{Array.from({length:12},(_,i)=><option key={i+1} value={i+1}>{new Date(2000,i,1).toLocaleDateString('id-ID',{month:'long'})}</option>)}</select>}</>}</div><p className="text-white/40 text-sm mt-3">Periode aktif: {periodLabel}</p></div>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">{[{label:'Pendapatan Periode',value:formatRupiah(totalRevenue),icon:TrendingUp},{label:'Total Booking',value:filteredBookings.length,icon:ClipboardList},{label:'Booking Lunas',value:filteredPaid.length,icon:CheckSquare},{label:'Check-in',value:filteredCheckIns.length,icon:Users}].map((s,i)=>{const Icon=s.icon;return <div key={i} className="card"><div className="w-10 h-10 rounded-xl bg-brand-500/10 flex items-center justify-center mb-3"><Icon className="w-5 h-5 text-brand-400"/></div><p className="text-xs text-white/40 mb-1">{s.label}</p><p className="text-lg font-display font-bold text-white">{s.value}</p></div>})}</div>
      <div className="card mb-8"><h2 className="font-display font-bold text-white mb-4">Tabel Laporan {types.find(t=>t.key===reportType)?.label} — {periodLabel}</h2><div className="flex flex-wrap gap-3 mb-4">{types.map(t=>{const Icon=t.icon;return <button key={t.key} onClick={()=>setReportType(t.key)} className={`px-4 py-2 rounded-xl text-sm font-medium border flex items-center gap-2 ${reportType===t.key?'bg-brand-500 text-white border-brand-500':'bg-navy-700 text-white/60 border-white/10'}`}><Icon className="w-4 h-4"/>{t.label}</button>})}</div><div className="overflow-x-auto"><table className="w-full min-w-[700px]"><thead><tr className="border-b border-white/10">{reportHeaders.map(h=><th key={h} className="text-left text-xs text-white/40 uppercase px-4 py-3">{h}</th>)}</tr></thead><tbody>{reportRows.map((row,i)=><tr key={i} className="border-b border-white/5 hover:bg-white/5">{row.map((cell,j)=><td key={j} className="px-4 py-3 text-white/75 text-sm">{cell}</td>)}</tr>)}</tbody>{reportType==='bookings'&&<tfoot><tr><td colSpan={7} className="px-4 py-3 text-white font-bold text-sm">Total periode</td><td className="px-4 py-3 text-brand-400 font-bold text-sm">{formatRupiah(totalRevenue)}</td><td colSpan={2} className="px-4 py-3 text-white/60 text-sm">{filteredBookings.length} booking</td></tr></tfoot>}</table>{reportRows.length===0&&<p className="text-center text-white/40 py-8">Belum ada data pada periode ini.</p>}</div></div>
      <div className="card mb-8"><div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4"><div><h2 className="font-display font-bold text-white">Rekap Pendapatan per Bulan</h2><p className="text-xs text-white/40 mt-1">Berdasarkan booking berstatus lunas atau check-in.</p></div><select value={selectedYear} onChange={e=>setSelectedYear(Number(e.target.value))} className="input-field sm:w-36">{availableYears.map(year=><option key={year} value={year}>{year}</option>)}</select></div><div className="overflow-x-auto"><table className="w-full min-w-[520px]"><thead><tr className="border-b border-white/10"><th className="text-left text-xs text-white/40 uppercase px-4 py-3">Bulan</th><th className="text-right text-xs text-white/40 uppercase px-4 py-3">Booking Lunas</th><th className="text-right text-xs text-white/40 uppercase px-4 py-3">Total Pendapatan</th></tr></thead><tbody>{monthlyRevenue.map(m=><tr key={m.month} className="border-b border-white/5"><td className="px-4 py-3 text-white/80 text-sm capitalize">{m.month}</td><td className="px-4 py-3 text-right text-white/70 text-sm">{m.count}</td><td className="px-4 py-3 text-right text-brand-400 font-semibold text-sm">{formatRupiah(m.total)}</td></tr>)}</tbody><tfoot><tr><td className="px-4 py-3 text-white font-bold text-sm">Total Tahun {selectedYear}</td><td className="px-4 py-3 text-right text-white font-bold text-sm">{monthlyRevenue.reduce((sum,m)=>sum+m.count,0)}</td><td className="px-4 py-3 text-right text-brand-400 font-bold text-sm">{formatRupiah(monthlyRevenue.reduce((sum,m)=>sum+m.total,0))}</td></tr></tfoot></table></div></div>
      <div className="card"><h2 className="font-display font-bold text-white mb-4">Pendapatan per Lapangan</h2><div className="space-y-3">{revenueByCourt.map(r=>{const max=Math.max(...revenueByCourt.map(x=>x.revenue),1);return <div key={r.name}><div className="flex items-center justify-between mb-1"><div className="flex items-center gap-2"><Circle className="w-4 h-4 text-brand-400"/><span className="text-white text-sm font-medium">{r.name}</span><span className="text-white/30 text-xs">({r.count} booking)</span></div><span className="text-brand-400 font-medium text-sm">{formatRupiah(r.revenue)}</span></div><div className="h-2 bg-navy-700 rounded-full overflow-hidden"><div className="h-full bg-brand-500 rounded-full" style={{width:`${r.revenue/max*100}%`}}/></div></div>})}</div></div>
    </>}
  </div>;
}
