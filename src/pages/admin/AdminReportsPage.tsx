import { useMemo, useState } from 'react';
import { useAdminData } from '@/lib/useAdminData';
import { formatRupiah, exportToCSV } from '@/lib/store';
import { FileBarChart, Download, TrendingUp, ClipboardList, Users, CheckSquare, Circle, RefreshCw, FileText } from 'lucide-react';

type ReportType = 'bookings'|'payments'|'checkins'|'customers';
type PeriodType = 'day'|'month'|'year';
type ReportSection = 'reports'|'personal';
function formatDateDMY(value:string) {
  if(!value) return '—';
  const date=value.slice(0,10);
  const parts=date.split('-');
  if(parts.length===3 && parts[0].length===4) return `${parts[2]}/${parts[1]}/${parts[0]}`;
  const parsed=new Date(value);
  return Number.isNaN(parsed.getTime()) ? value : parsed.toLocaleDateString('id-ID');
}
function formatDateTimeDMY(value:string) {
  if(!value) return '—';
  const parsed=new Date(value);
  if(Number.isNaN(parsed.getTime())) return value;
  return `${formatDateDMY(parsed.toISOString())} ${parsed.toLocaleTimeString('id-ID',{hour:'2-digit',minute:'2-digit'})}`;
}


function printReport(title: string, headers: string[], rows: (string|number)[][], summary: string[]) {
  const popup = window.open('', '_blank', 'width=1100,height=800');
  if (!popup) {
    alert('Izinkan pop-up browser untuk mencetak laporan. Pada dialog cetak, pilih Save as PDF.');
    return;
  }
  const safe = (value: string|number) => String(value).replace(/[&<>"]/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[char] || char));
  const printedAt = formatDateTimeDMY(new Date().toISOString());
  popup.document.write(`<!doctype html><html lang="id"><head><meta charset="utf-8"><title>${safe(title)}</title>
  <style>
    @page{size:A4 ${/Data Customer/i.test(title)?'portrait':'landscape'};margin:12mm}
    *{box-sizing:border-box}body{font-family:Arial,Helvetica,sans-serif;color:#1f2937;margin:0;font-size:10px}
    .masthead{display:flex;justify-content:space-between;align-items:flex-start;border-bottom:3px solid #173b63;padding:0 0 13px;margin-bottom:16px}
    .brand{font-size:22px;font-weight:800;letter-spacing:.6px;color:#173b63}.subtitle{font-size:10px;color:#64748b;margin-top:4px}
    .docmeta{text-align:right;color:#475569;line-height:1.6}.heading{font-size:17px;font-weight:700;margin:0 0 5px;color:#172033}
    .period{font-size:11px;color:#475569;margin-bottom:14px}
    .summary{display:grid;grid-template-columns:repeat(4,1fr);gap:9px;margin:12px 0 18px}
    .metric{border:1px solid #d8e0e8;border-radius:4px;padding:9px 11px}.metric-label{font-size:9px;color:#64748b;text-transform:uppercase;letter-spacing:.4px}.metric-value{font-size:13px;font-weight:700;color:#173b63;margin-top:5px}
    table{width:100%;border-collapse:collapse;font-size:10px;margin-top:8px;table-layout:fixed;overflow-wrap:anywhere}
    thead{display:table-header-group}th{background:#173b63;color:white;font-weight:700;text-align:left;padding:8px 7px;border:1px solid #173b63;overflow-wrap:anywhere}
    td{padding:8px 7px;border:1px solid #d9e0e7;vertical-align:top;overflow-wrap:anywhere;word-break:break-word}tbody tr:nth-child(even){background:#f5f8fb}tbody:empty:after{content:'Tidak ada data untuk periode yang dipilih';display:table-cell;padding:16px;text-align:center;color:#64748b}
    .sign-page{margin-top:24px;break-inside:avoid;page-break-inside:avoid;padding-bottom:4mm}.signatures{display:grid;grid-template-columns:1fr 1fr;gap:60px;margin:0 24px 0;break-inside:avoid;page-break-inside:avoid}
    .sign{text-align:center;color:#374151}.sign-title{font-weight:700;font-size:10px}.sign-space{height:62px}.sign-line{border-top:1px solid #64748b;padding-top:5px;max-width:220px;margin:0 auto}
    .foot{border-top:1px solid #d9e0e7;margin-top:20px;padding-top:7px;display:flex;justify-content:space-between;color:#64748b;font-size:8px}
    @media print{body{print-color-adjust:exact;-webkit-print-color-adjust:exact}.no-break{break-inside:avoid}}
  </style></head><body>
  <header class="masthead"><div><div class="brand">SportFutsal</div><div class="subtitle">Sistem Manajemen Booking & Lapangan</div></div><div class="docmeta"><strong>DOKUMEN LAPORAN RESMI</strong><br>Dicetak: ${safe(printedAt)}<br>Status: Rekap data aplikasi</div></header>
  <h1 class="heading">${safe(title)}</h1><div class="period">Periode laporan: ${safe(summary[0]?.replace('Periode: ','') || '-')} • Data disusun berdasarkan catatan transaksi dan booking pada sistem.</div>
  <section class="summary">${summary.slice(1).map(s=>{const parts=s.split(':');return '<div class="metric"><div class="metric-label">'+safe(parts[0]||'Ringkasan')+'</div><div class="metric-value">'+safe(parts.slice(1).join(':').trim())+'</div></div>';}).join('')}</section>
  <table><thead><tr>${headers.map(h=>'<th>'+safe(h)+'</th>').join('')}</tr></thead><tbody>
  ${rows.map(row=>'<tr>'+row.map(cell=>'<td>'+safe(cell)+'</td>').join('')+'</tr>').join('')}
  </tbody></table>
  <section class="sign-page"><div class="signatures no-break"><div class="sign"><div class="sign-title">Petugas</div><div class="sign-space"></div><div class="sign-line">( __________________________ )</div></div><div class="sign"><div class="sign-title">Owner / Pemilik</div><div class="sign-space"></div><div class="sign-line">( __________________________ )</div></div></div></section>
  <div class="foot"><span>SportFutsal • Laporan internal untuk administrasi</span><span>Dokumen dicetak dari sistem • Mohon verifikasi sebelum disahkan</span></div>
  <script>window.onload=()=>{setTimeout(()=>window.print(),250)};</script></body></html>`);
  popup.document.close();
}

function printCompleteReport(period:string, bookingRows:(string|number)[][], paymentRows:(string|number)[][], checkinRows:(string|number)[][], revenueRows:(string|number)[][], metrics:string[], dailyRows:(string|number)[][]) {
 const popup=window.open('','_blank','width=1100,height=800'); if(!popup){alert('Izinkan pop-up browser untuk mencetak laporan.');return;}
 const safe=(v:string|number)=>String(v).replace(/[&<>"]/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[ch]||ch));
 const printed=formatDateTimeDMY(new Date().toISOString());
 const table=(title:string,heads:string[],rows:(string|number)[][])=>'<h2>'+safe(title)+'</h2><table><thead><tr>'+heads.map(h=>'<th>'+safe(h)+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr>'+r.map(v=>'<td>'+safe(v)+'</td>').join('')+'</tr>').join('')+'</tbody></table>';
 popup.document.write(`<!doctype html><html lang="id"><head><meta charset="utf-8"><title>SportFutsal Laporan ${safe(period)}</title><style>
 @page{size:A4 portrait;margin:12mm}*{box-sizing:border-box}body{font:11px Arial,sans-serif;color:#1f2937;margin:0}.masthead{display:flex;justify-content:space-between;border-bottom:3px solid #173b63;padding-bottom:12px;margin-bottom:16px}.brand{font-size:22px;font-weight:800;color:#173b63}.meta,.subtitle{font-size:10px;color:#64748b;margin-top:4px}.meta{text-align:right;line-height:1.6}h1{font-size:19px;margin:0 0 8px}h2{font-size:15px;color:#173b63;margin:20px 0 9px;break-after:avoid}.metrics{display:flex;gap:10px;flex-wrap:wrap;margin:14px 0}.metric{border:1px solid #d8e0e8;padding:9px 12px;font-size:11px;font-weight:bold}table{width:100%;border-collapse:collapse;table-layout:auto;font-size:10.5px;margin:8px 0 18px}thead{display:table-header-group}tr{break-inside:avoid;page-break-inside:avoid}th{background:#173b63;color:#fff;padding:8px 6px;border:1px solid #173b63;text-align:left;font-size:10.5px}td{padding:8px 6px;border:1px solid #d9e0e7;vertical-align:top;overflow-wrap:anywhere;word-break:break-word}tbody tr:nth-child(even){background:#f5f8fb}.conclusion{margin-top:24px;border:1px solid #d8e0e8;padding:14px;line-height:1.6}.sign-page{margin-top:30px;padding-top:8px;break-inside:avoid;page-break-inside:avoid}.signatures{display:grid;grid-template-columns:1fr 1fr;gap:60px;margin:0 25px}.sign{text-align:center}.role{font-weight:bold}.space{height:58px}.line{border-top:1px solid #555;padding-top:6px;max-width:230px;margin:auto}.foot{font-size:8px;color:#64748b;border-top:1px solid #ddd;padding-top:7px;margin-top:18px}@media print{body{-webkit-print-color-adjust:exact;print-color-adjust:exact}}</style></head><body>
 <header class="masthead"><div><div class="brand">SportFutsal</div><div class="subtitle">Sistem Manajemen Booking & Lapangan</div></div><div class="meta"><b>LAPORAN ADMINISTRASI RESMI</b><br>Periode: ${safe(period)}<br>Dicetak: ${safe(printed)}</div></header><h1>Laporan Booking, Pembayaran, Check-in & Pendapatan</h1><div class="metrics">${metrics.map(m=>'<div class="metric">'+safe(m)+'</div>').join('')}</div>
 ${table('1. Rincian Booking',['Kode','Customer','Lapangan','Tanggal','Jam','Durasi','Total','Status','Metode'],bookingRows)}
 ${table('2. Rincian Pembayaran',['Kode Booking','Customer','Jumlah','Metode','Status','Tanggal'],paymentRows)}
 ${table('3. Rincian Check-in',['Kode Booking','Customer','Lapangan','Tanggal','Jam','Check-in Pada'],checkinRows)}
 ${table('4. Rekap Harian',['Tanggal','Total Booking','Booking Lunas','Pendapatan Harian'],dailyRows)}
 ${table('5. Rekap Pendapatan Bulanan',['Bulan','Tahun','Booking Lunas','Total Pendapatan'],revenueRows)}
 <section class="conclusion"><b>Kesimpulan Laporan</b><br>Untuk periode ${safe(period)}, tercatat ${safe(metrics[1]||'0 total booking')} dan ${safe(metrics[2]||'0 booking lunas')}, dengan total pendapatan ${safe(metrics[0]||'Rp0')}. Laporan ini merangkum data booking, pembayaran, check-in, serta pendapatan dari sistem SportFutsal sebagai bahan administrasi dan evaluasi. Data perlu diperiksa kembali sebelum disahkan.</section>
 <p>Demikian laporan ini dibuat dengan sebenar-benarnya untuk digunakan sebagaimana mestinya. Atas perhatian dan kerja samanya, kami ucapkan terima kasih.</p><section class="sign-page"><div class="signatures"><div class="sign"><div class="role">Petugas</div><div class="space"></div><div class="line">( __________________________ )</div></div><div class="sign"><div class="role">Owner / Pemilik</div><div class="space"></div><div class="line">( __________________________ )</div></div></div></section><div class="foot">SportFutsal • Laporan internal administrasi • Data diverifikasi sebelum disahkan</div><script>window.onload=()=>setTimeout(()=>window.print(),250);</script></body></html>`); popup.document.close();
}
export default function AdminReportsPage() {
  const { bookings, payments, checkIns, customers, courts, loading, error, reload } = useAdminData();
  const [reportType,setReportType] = useState<ReportType>('bookings');
  const [reportSection,setReportSection] = useState<ReportSection>('reports');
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
  const periodLabel=periodType==='day'?formatDateDMY(selectedDate):periodType==='month'?new Date(selectedYear,selectedMonth-1,1).toLocaleDateString('id-ID',{month:'long',year:'numeric'}):String(selectedYear);
  const totalRevenue=filteredPaid.reduce((sum,b)=>sum+b.totalPrice,0);
  const monthlyRevenue=Array.from({length:12},(_,month)=>{const rows=paidBookings.filter(b=>{const d=b.date||'';return d.slice(0,4)===String(selectedYear)&&Number(d.slice(5,7))===month+1;});return {month:new Date(selectedYear,month,1).toLocaleDateString('id-ID',{month:'long'}),count:rows.length,total:rows.reduce((sum,b)=>sum+b.totalPrice,0)};});
  const revenueByCourt=courts.map(c=>{const rows=paidBookings.filter(b=>b.courtId===c.id);return {name:c.name,count:rows.length,revenue:rows.reduce((s,b)=>s+b.totalPrice,0)};});
  const types:{key:ReportType;label:string;icon:typeof ClipboardList}[]=[{key:'bookings',label:'Booking',icon:ClipboardList},{key:'payments',label:'Pembayaran',icon:TrendingUp},{key:'checkins',label:'Check-in',icon:CheckSquare},{key:'customers',label:'Data Customer',icon:Users}];
  const visibleTypes=reportSection==='personal'?types.filter(t=>t.key==='customers'):types.filter(t=>t.key!=='customers');
  const reportRows: (string|number)[][] = reportType==='bookings'
    ? filteredBookings.map(b=>[b.token,b.customerName,b.courtName,formatDateDMY(b.date),`${b.startTime}-${b.endTime}`,b.duration+' jam',formatRupiah(b.totalPrice),b.status,b.paymentMethod])
    : reportType==='payments'
    ? filteredPayments.map(p=>[p.bookingToken,bookings.find(b=>b.token===p.bookingToken)?.customerName || '—',formatRupiah(p.amount),p.method,p.status,formatDateTimeDMY(p.createdAt)])
    : reportType==='checkins'
    ? filteredCheckIns.map(c=>[c.bookingToken,c.customerName,c.courtName,formatDateDMY(c.date),`${c.startTime}-${c.endTime}`,formatDateTimeDMY(c.checkedInAt)])
    : customers.map(c=>[c.name,c.phone,c.email,c.bookings,formatRupiah(c.totalSpent)]);
  const reportHeaders=reportType==='bookings'?['Kode','Customer','Lapangan','Tanggal','Jam','Durasi','Total','Status','Metode']
    :reportType==='payments'?['Kode Booking','Customer','Jumlah','Metode','Status','Tanggal']
    :reportType==='checkins'?['Kode Booking','Customer','Lapangan','Tanggal','Jam','Check-in Pada']
    :['Nama','HP','Email','Total Booking','Total Belanja'];
  function handleExport(){exportToCSV(`laporan-${reportType}-${periodLabel.replace(/[^a-z0-9]/gi,'-')}.csv`,reportHeaders,reportRows);}
  function handleExportPDF(){const dailyRows=Array.from(new Set(filteredBookings.map(b=>b.date))).sort().map(date=>{const dayRows=filteredBookings.filter(b=>b.date===date);const paid=dayRows.filter(b=>b.status==='paid'||b.status==='checked_in');return [formatDateDMY(date),dayRows.length,paid.length,formatRupiah(paid.reduce((sum,b)=>sum+b.totalPrice,0))];});printCompleteReport(periodLabel,filteredBookings.map(b=>[b.token,b.customerName,b.courtName,b.date,`${b.startTime}-${b.endTime}`,b.duration+' jam',formatRupiah(b.totalPrice),b.status,b.paymentMethod]),filteredPayments.map(p=>[p.bookingToken,bookings.find(b=>b.token===p.bookingToken)?.customerName||'—',formatRupiah(p.amount),p.method,p.status,new Date(p.createdAt).toLocaleString('id-ID')]),filteredCheckIns.map(c=>[c.bookingToken,c.customerName,c.courtName,c.date,`${c.startTime}-${c.endTime}`,new Date(c.checkedInAt).toLocaleString('id-ID')]),monthlyRevenue.map(m=>[m.month,selectedYear,m.count,formatRupiah(m.total)]),[formatRupiah(totalRevenue),`${filteredBookings.length} total booking`,`${filteredPaid.length} booking lunas`],dailyRows);}
  function handleExportAll(){exportToCSV('laporan-ringkasan.csv',['Metrik','Nilai'],[['Total Pendapatan',totalRevenue],['Total Booking',filteredBookings.length],['Booking Lunas',filteredPaid.length],['Total Check-in',filteredCheckIns.length],['Total Customer',customers.length],...revenueByCourt.map(r=>[`Pendapatan ${r.name}`,r.revenue])]);}
  function handleExportMonthly(){exportToCSV(`rekap-pendapatan-${selectedYear}.csv`,['Bulan','Tahun','Jumlah Booking Lunas','Total Pendapatan'],monthlyRevenue.map(m=>[m.month,selectedYear,m.count,m.total]));}
  function handleExportRevenuePDF(){printReport(`Rekap Pendapatan Tahunan ${selectedYear}`,['Bulan','Tahun','Booking Lunas','Total Pendapatan'],monthlyRevenue.map(m=>[m.month,selectedYear,m.count,formatRupiah(m.total)]),[`Periode: Tahun ${selectedYear}`,`Total Booking Lunas: ${monthlyRevenue.reduce((sum,m)=>sum+m.count,0)}`,`Total Pendapatan: ${formatRupiah(monthlyRevenue.reduce((sum,m)=>sum+m.total,0))}`,`12 bulan: Januari–Desember`]);}
  return <div className="p-6 lg:p-8">
    <div className="flex items-center justify-between mb-8 flex-wrap gap-4"><div><h1 className="text-2xl font-display font-bold text-white mb-1">Laporan</h1><p className="text-white/50">Laporan booking, transaksi, dan pendapatan dari database Supabase.</p></div><div className="flex gap-2 flex-wrap"><button onClick={()=>void reload()} className="btn-secondary" disabled={loading}><RefreshCw className={`w-5 h-5 ${loading?'animate-spin':''}`}/> Muat ulang</button><button onClick={handleExportPDF} className="btn-primary"><FileText className="w-5 h-5"/> Export Laporan Lengkap PDF</button><button onClick={handleExportAll} className="btn-secondary"><Download className="w-5 h-5"/> Ringkasan CSV</button><button onClick={handleExportMonthly} className="btn-secondary"><Download className="w-5 h-5"/> Rekap CSV</button><button onClick={handleExport} className="btn-secondary"><Download className="w-5 h-5"/> Export {types.find(t=>t.key===reportType)?.label}</button></div></div>
    {error&&<div className="card mb-4 border border-red-500/30 text-red-300 text-sm">{error}</div>}
    {loading?<div className="card text-center py-12 text-white/50">Memuat laporan...</div>:<>
      <div className="card mb-6"><h2 className="font-display font-bold text-white mb-4">Filter Periode Laporan</h2><div className="flex flex-wrap gap-3 items-center"><select value={periodType} onChange={e=>setPeriodType(e.target.value as PeriodType)} className="input-field sm:w-44 relative z-10 cursor-pointer pointer-events-auto" style={{position:'relative',zIndex:20,pointerEvents:'auto',colorScheme:'dark'}}><option value="day" style={{background:'#172b47',color:'#fff'}}>Harian</option><option value="month" style={{background:'#172b47',color:'#fff'}}>Bulanan</option><option value="year" style={{background:'#172b47',color:'#fff'}}>Tahunan</option></select>{periodType==='day'?<label className="flex items-center gap-2 text-white/70 text-sm">Pilih tanggal <input aria-label="Pilih tanggal laporan harian" type="date" value={selectedDate} onChange={e=>setSelectedDate(e.target.value)} className="input-field sm:w-52 relative z-10 cursor-pointer pointer-events-auto" style={{position:'relative',zIndex:20,pointerEvents:'auto',colorScheme:'dark'}}/></label>:<><select value={selectedYear} onChange={e=>setSelectedYear(Number(e.target.value))} className="input-field sm:w-36 relative z-10 cursor-pointer pointer-events-auto" style={{position:'relative',zIndex:20,pointerEvents:'auto',colorScheme:'dark'}}>{availableYears.map(year=><option key={year} value={year} style={{background:'#172b47',color:'#fff'}}>{year}</option>)}</select>{periodType==='month'&&<select value={selectedMonth} onChange={e=>setSelectedMonth(Number(e.target.value))} className="input-field sm:w-44 relative z-10 cursor-pointer pointer-events-auto" style={{position:'relative',zIndex:20,pointerEvents:'auto',colorScheme:'dark'}}>{Array.from({length:12},(_,i)=><option key={i+1} value={i+1} style={{background:'#172b47',color:'#fff'}}>{new Date(2000,i,1).toLocaleDateString('id-ID',{month:'long'})}</option>)}</select>}</>}</div><p className="text-white/40 text-sm mt-3">Periode aktif: {periodLabel}</p></div>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">{[{label:'Pendapatan Periode',value:formatRupiah(totalRevenue),icon:TrendingUp},{label:'Total Booking',value:filteredBookings.length,icon:ClipboardList},{label:'Booking Lunas',value:filteredPaid.length,icon:CheckSquare},{label:'Check-in',value:filteredCheckIns.length,icon:Users}].map((s,i)=>{const Icon=s.icon;return <div key={i} className="card"><div className="w-10 h-10 rounded-xl bg-brand-500/10 flex items-center justify-center mb-3"><Icon className="w-5 h-5 text-brand-400"/></div><p className="text-xs text-white/40 mb-1">{s.label}</p><p className="text-lg font-display font-bold text-white">{s.value}</p></div>})}</div>
      <div className="card mb-8"><div className="flex gap-3 mb-5 border-b border-white/10 pb-4"><button onClick={()=>{setReportSection('reports');setReportType('bookings');}} className={`px-4 py-2 rounded-lg font-semibold ${reportSection==='reports'?'bg-brand-500 text-white':'bg-white/10 text-white/60'}`}>Data Laporan</button><button onClick={()=>{setReportSection('personal');setReportType('customers');}} className={`px-4 py-2 rounded-lg font-semibold ${reportSection==='personal'?'bg-brand-500 text-white':'bg-white/10 text-white/60'}`}>Data Pribadi Customer</button></div><p className="text-xs text-white/40 mb-4">{reportSection==='personal'?'Bagian khusus berisi informasi customer. Akses dan cetak data ini terpisah dari laporan operasional.':'Laporan operasional booking, pembayaran, check-in, dan pendapatan tanpa daftar data pribadi customer.'}</p><h2 className="font-display font-bold text-white mb-4">Tabel Laporan {types.find(t=>t.key===reportType)?.label} — {periodLabel}</h2><div className="flex flex-wrap gap-3 mb-4">{visibleTypes.map(t=>{const Icon=t.icon;return <button key={t.key} onClick={()=>setReportType(t.key)} className={`px-4 py-2 rounded-xl text-sm font-medium border flex items-center gap-2 ${reportType===t.key?'bg-brand-500 text-white border-brand-500':'bg-navy-700 text-white/60 border-white/10'}`}><Icon className="w-4 h-4"/>{t.label}</button>})}</div><div className="overflow-x-auto"><table className="w-full min-w-[700px]"><thead><tr className="border-b border-white/10">{reportHeaders.map(h=><th key={h} className="text-left text-xs uppercase px-4 py-3" style={{color:'#64748b'}}>{h}</th>)}</tr></thead><tbody>{reportRows.map((row,i)=><tr key={i} className="border-b border-white/5 hover:bg-white/5">{row.map((cell,j)=><td key={j} className="px-4 py-3 text-sm" style={{color:'#334155'}}>{cell || '—'}</td>)}</tr>)}</tbody>{reportType==='bookings'&&<tfoot><tr><td colSpan={5} className="px-4 py-3 text-white font-bold text-sm">Total periode</td><td className="px-4 py-3 text-brand-400 font-bold text-sm">{formatRupiah(totalRevenue)}</td><td colSpan={2} className="px-4 py-3 text-white/60 text-sm">{filteredBookings.length} booking</td></tr></tfoot>}</table>{reportRows.length===0&&<p className="text-center text-white/40 py-8">Belum ada data pada periode ini.</p>}</div></div>
      <div className="card mb-8"><div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4"><div><h2 className="font-display font-bold text-white">Rekap Pendapatan per Bulan</h2><p className="text-xs text-white/40 mt-1">Berdasarkan booking berstatus lunas atau check-in.</p></div><select value={selectedYear} onChange={e=>setSelectedYear(Number(e.target.value))} className="input-field sm:w-36">{availableYears.map(year=><option key={year} value={year}>{year}</option>)}</select></div><div className="overflow-x-auto"><table className="w-full min-w-[520px]"><thead><tr className="border-b border-white/10"><th className="text-left text-xs text-white/40 uppercase px-4 py-3">Bulan</th><th className="text-right text-xs text-white/40 uppercase px-4 py-3">Booking Lunas</th><th className="text-right text-xs text-white/40 uppercase px-4 py-3">Total Pendapatan</th></tr></thead><tbody>{monthlyRevenue.map(m=><tr key={m.month} className="border-b border-white/5"><td className="px-4 py-3 text-white/80 text-sm capitalize">{m.month}</td><td className="px-4 py-3 text-right text-white/70 text-sm">{m.count}</td><td className="px-4 py-3 text-right text-brand-400 font-semibold text-sm">{formatRupiah(m.total)}</td></tr>)}</tbody><tfoot><tr><td className="px-4 py-3 text-white font-bold text-sm">Total Tahun {selectedYear}</td><td className="px-4 py-3 text-right text-white font-bold text-sm">{monthlyRevenue.reduce((sum,m)=>sum+m.count,0)}</td><td className="px-4 py-3 text-right text-brand-400 font-bold text-sm">{formatRupiah(monthlyRevenue.reduce((sum,m)=>sum+m.total,0))}</td></tr></tfoot></table></div></div>
      <div className="card"><h2 className="font-display font-bold text-white mb-4">Pendapatan per Lapangan</h2><div className="space-y-3">{revenueByCourt.map(r=>{const max=Math.max(...revenueByCourt.map(x=>x.revenue),1);return <div key={r.name}><div className="flex items-center justify-between mb-1"><div className="flex items-center gap-2"><Circle className="w-4 h-4 text-brand-400"/><span className="text-white text-sm font-medium">{r.name}</span><span className="text-white/30 text-xs">({r.count} booking)</span></div><span className="text-brand-400 font-medium text-sm">{formatRupiah(r.revenue)}</span></div><div className="h-2 bg-navy-700 rounded-full overflow-hidden"><div className="h-full bg-brand-500 rounded-full" style={{width:`${r.revenue/max*100}%`}}/></div></div>})}</div></div>
    </>}
  </div>;
}
