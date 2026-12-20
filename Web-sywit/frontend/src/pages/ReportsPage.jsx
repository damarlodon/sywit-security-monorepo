import React, { useCallback, useEffect, useState } from 'react'
import {
  TrendingUp,
  Banknote,
  ShoppingCart,
  FileText,
  Download,
  Cpu,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react'
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarController,
  LineController,
  DoughnutController,
  BarElement,
  LineElement,
  PointElement,
  ArcElement,
  Tooltip,
  Legend,
} from 'chart.js'
import { Chart, Doughnut } from 'react-chartjs-2'
import { apiRequest } from '../api'
import FileIcon from '../components/FileIcon'
import Avatar from '../components/Avatar'
import { formatFileSize, formatIDR, formatRelativeTime } from '../utils/format'

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarController,
  LineController,
  DoughnutController,
  BarElement,
  LineElement,
  PointElement,
  ArcElement,
  Tooltip,
  Legend
)

export default function ReportsPage({ onDataChanged }) {
  const [data, setData] = useState(null)
  const [reportType, setReportType] = useState('Laporan Penjualan Bulanan (Bulanan)')
  const [period, setPeriod] = useState('Desember 2026 (01 - 15 Des)')
  const [format, setFormat] = useState('xlsx')
  const [includeBreakdown, setIncludeBreakdown] = useState(true)
  const [generating, setGenerating] = useState(false)
  const [genResult, setGenResult] = useState(null)
  const [genError, setGenError] = useState('')

  const loadSummary = useCallback(async () => {
    const res = await apiRequest('/api/reports/summary')
    setData(res)
  }, [])

  useEffect(() => {
    loadSummary().catch(() => {})
  }, [loadSummary])

  const handleGenerate = async (e) => {
    e.preventDefault()
    setGenerating(true)
    setGenResult(null)
    setGenError('')
    try {
      const res = await apiRequest('/api/reports/generate', {
        method: 'POST',
        body: JSON.stringify({
          report_type: reportType,
          period,
          format,
          include_breakdown: includeBreakdown,
        }),
      })
      setGenResult(res)
      await loadSummary()
      if (onDataChanged) onDataChanged()
    } catch (err) {
      setGenError(err.message)
    } finally {
      setGenerating(false)
    }
  }

  const trend = data?.trend || []
  const maxVal = Math.max(...trend.map((t) => t.revenue_m), 1)

  const comboData = {
    labels: trend.map((t) => t.month),
    datasets: [
      {
        type: 'bar',
        label: 'Realisasi (Juta Rp)',
        data: trend.map((t) => t.revenue_m),
        backgroundColor: trend.map((t, idx) =>
          idx === trend.length - 1 ? '#2563EB' : '#93C5FD'
        ),
        borderRadius: 8,
        barThickness: 38,
        order: 2,
      },
      {
        type: 'line',
        label: 'Target (Juta Rp)',
        data: trend.map((t) => t.target_m),
        borderColor: '#1D4ED8',
        backgroundColor: '#FFFFFF',
        borderWidth: 2,
        pointRadius: 4,
        pointBorderColor: '#1D4ED8',
        pointBorderWidth: 2,
        tension: 0.25,
        order: 1,
      },
    ],
  }

  const comboOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'top',
        align: 'end',
        labels: { boxWidth: 10, usePointStyle: true, font: { size: 11 } },
      },
      tooltip: {
        callbacks: {
          label: (ctx) => `${ctx.dataset.label}: Rp ${ctx.parsed.y}M`,
        },
      },
    },
    scales: {
      x: { grid: { display: false }, ticks: { color: '#64748B', font: { size: 12 } } },
      y: {
        beginAtZero: true,
        suggestedMax: Math.ceil(maxVal * 1.15),
        grid: { color: '#F1F5F9' },
        ticks: {
          color: '#94A3B8',
          font: { size: 11 },
          callback: (val) => `${val}M`,
        },
      },
    },
  }

  const categories = data?.categories || []
  const donutData = {
    labels: categories.map((c) => c.name),
    datasets: [
      {
        data: categories.map((c) => c.value_m),
        backgroundColor: categories.map((c) => c.color),
        borderWidth: 0,
        cutout: '64%',
      },
    ],
  }

  const kpis = data?.kpis

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-[24px] font-bold tracking-tight text-slate-900">
          Laporan Penjualan
        </h1>
        <p className="text-sm text-slate-500 mt-0.5">
          Analisis kinerja penjualan, rekapitulasi omzet departemen, dan kompilasi laporan keuangan berkala.
        </p>
      </div>

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="sywit-card p-5">
          <div className="flex items-start justify-between">
            <span className="text-[13px] font-medium text-slate-500">Total Omzet Q4</span>
            <TrendingUp className="w-5 h-5 text-slate-400" />
          </div>
          <div className="mt-2 text-[22px] font-bold text-slate-900">
            {formatIDR(kpis?.total_omzet_q4 || 0)}
          </div>
          <span className="inline-block mt-2 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700">
            +12.4% vs Q3
          </span>
        </div>

        <div className="sywit-card p-5">
          <div className="flex items-start justify-between">
            <span className="text-[13px] font-medium text-slate-500">Penjualan Bulan Ini (Des)</span>
            <Banknote className="w-5 h-5 text-slate-400" />
          </div>
          <div className="mt-2 text-[22px] font-bold text-slate-900">
            {formatIDR(kpis?.sales_december || 0)}
          </div>
          <p className="text-xs text-slate-400 mt-1.5">
            {kpis?.december_tx_count || 0} transaksi berhasil
          </p>
        </div>

        <div className="sywit-card p-5">
          <div className="flex items-start justify-between">
            <span className="text-[13px] font-medium text-slate-500">Rata-rata Transaksi</span>
            <ShoppingCart className="w-5 h-5 text-slate-400" />
          </div>
          <div className="mt-2 text-[22px] font-bold text-slate-900">
            {formatIDR(kpis?.avg_transaction || 0)}
          </div>
          <p className="text-xs text-slate-400 mt-1.5">Dari {data?.total_records || 0} baris data</p>
        </div>

        <div className="sywit-card p-5">
          <div className="flex items-start justify-between">
            <span className="text-[13px] font-medium text-slate-500">Laporan Tersedia</span>
            <FileText className="w-5 h-5 text-slate-400" />
          </div>
          <div className="mt-2 text-[22px] font-bold text-slate-900">
            {kpis?.reports_available || 0} Berkas
          </div>
          <p className="text-xs text-slate-400 mt-1.5">Terakhir diperbarui hari ini</p>
        </div>
      </div>

      {/* Charts & Heavy Generator */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* Left: Trend Chart */}
        <div className="xl:col-span-8 sywit-card p-5 flex flex-col">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <div>
              <h2 className="text-[16px] font-bold text-slate-900">
                Tren Penjualan &amp; Realisasi Target
              </h2>
              <p className="text-xs text-slate-500">Tren Penjualan (6 Bulan Terakhir)</p>
            </div>
            <span className="text-xs font-medium px-3 py-1.5 rounded-lg border border-slate-200 text-slate-600 bg-slate-50">
              Juli – Desember 2026
            </span>
          </div>

          <div className="h-[260px] w-full">
            <Chart type="bar" data={comboData} options={comboOptions} />
          </div>

          <div className="grid grid-cols-3 gap-3 mt-4 pt-3 border-t border-slate-100">
            <div className="p-3 rounded-xl bg-[#F8FAFE] border border-[#E5ECF6]">
              <p className="text-[11px] text-slate-500">Pencapaian</p>
              <p className="text-sm font-bold text-slate-900 mt-0.5">
                {kpis?.target_achievement_pct ?? 107.1}% dari Target
              </p>
            </div>
            <div className="p-3 rounded-xl bg-[#F8FAFE] border border-[#E5ECF6]">
              <p className="text-[11px] text-slate-500">Puncak Penjualan</p>
              <p className="text-sm font-bold text-slate-900 mt-0.5">
                {kpis?.peak_month === 'Sep' ? 'September' : kpis?.peak_month || 'Desember'}
              </p>
            </div>
            <div className="p-3 rounded-xl bg-[#F8FAFE] border border-[#E5ECF6]">
              <p className="text-[11px] text-slate-500">Total Baris DB</p>
              <p className="text-sm font-bold text-slate-900 mt-0.5">
                {(data?.total_records || 0).toLocaleString('id-ID')} Records
              </p>
            </div>
          </div>
        </div>

        {/* Right: Generate Laporan Lengkap (DDoS Target) */}
        <form onSubmit={handleGenerate} className="xl:col-span-4 sywit-card p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-start justify-between gap-2 mb-1">
              <h2 className="text-[15.5px] font-bold text-slate-900">
                Kompilasi &amp; Pembuatan Laporan Baru
              </h2>
              <Cpu className="w-4.5 h-4.5 text-sywit-600 shrink-0 mt-0.5" />
            </div>
            <p className="text-xs text-slate-500 mb-4">
              Agregasi berat seluruh {data?.total_records || 2000}+ baris <code className="text-[11px] bg-slate-100 px-1 rounded">sales_records</code> (target uji beban DDoS).
            </p>

            <div className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">Jenis Laporan</label>
                <select
                  value={reportType}
                  onChange={(e) => setReportType(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl border border-slate-200 text-xs bg-white"
                >
                  <option>Laporan Penjualan Bulanan (Bulanan)</option>
                  <option>Rekapitulasi Kuartalan (Q4 2026)</option>
                  <option>Audit Revenue per Departemen</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">Periode Data</label>
                <select
                  value={period}
                  onChange={(e) => setPeriod(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl border border-slate-200 text-xs bg-white"
                >
                  <option>Desember 2026 (01 - 15 Des)</option>
                  <option>Kuartal IV (Okt - Des 2026)</option>
                  <option>Semester II (Jul - Des 2026)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-2">Format</label>
                <div className="flex items-center gap-4 text-xs text-slate-700">
                  {[
                    { id: 'xlsx', label: 'Excel (.xlsx)' },
                    { id: 'pdf', label: 'PDF (.pdf)' },
                    { id: 'csv', label: 'CSV (.csv)' },
                  ].map((f) => (
                    <label key={f.id} className="inline-flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="radio"
                        name="reportFormat"
                        checked={format === f.id}
                        onChange={() => setFormat(f.id)}
                        className="text-sywit-600 focus:ring-sywit-600"
                      />
                      <span>{f.label}</span>
                    </label>
                  ))}
                </div>
              </div>

              <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={includeBreakdown}
                  onChange={(e) => setIncludeBreakdown(e.target.checked)}
                  className="rounded text-sywit-600 focus:ring-sywit-600"
                />
                <span>Sertakan rincian statistik per departemen</span>
              </label>
            </div>

            {genError && (
              <div className="mt-3 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{genError}</span>
              </div>
            )}

            {genResult && (
              <div className="mt-3 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs space-y-1">
                <div className="font-semibold flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4" />
                  Laporan selesai dikompilasi
                </div>
                <p>
                  {genResult.rows_processed} baris diproses dalam{' '}
                  <span className="font-bold">{genResult.processing_time_ms} ms</span>
                </p>
                <p className="font-mono text-[10.5px] text-emerald-700">
                  Digest: {genResult.integrity_digest}
                </p>
              </div>
            )}
          </div>

          <button
            type="submit"
            disabled={generating}
            className="w-full mt-5 py-3 rounded-xl bg-sywit-600 hover:bg-sywit-700 disabled:opacity-60 text-white text-[13px] font-semibold shadow-blueBtn transition-colors"
          >
            {generating ? 'Memproses 2.000+ baris...' : 'Generate Laporan Lengkap'}
          </button>
        </form>
      </div>

      {/* Bottom Row: Documents Table + Category Donut + Activity */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <div className="xl:col-span-8 sywit-card p-5">
          <h2 className="text-[16px] font-bold text-slate-900 mb-3">
            Dokumen &amp; Berkas Laporan Penjualan
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-100 text-[11.5px] font-semibold text-slate-400">
                  <th className="py-2 pr-3">Nama Laporan</th>
                  <th className="py-2 px-3">Departemen</th>
                  <th className="py-2 px-3">Ukuran</th>
                  <th className="py-2 px-3">Pembuat</th>
                  <th className="py-2 px-3">Status</th>
                  <th className="py-2 pl-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {(data?.report_files || []).map((f) => (
                  <tr key={f.id} className="hover:bg-slate-50/70">
                    <td className="py-2.5 pr-3">
                      <div className="flex items-center gap-2.5">
                        <FileIcon filename={f.original_name} mimeType={f.mime_type} size="sm" />
                        <span className="text-[13px] font-medium text-slate-800">{f.original_name}</span>
                      </div>
                    </td>
                    <td className="py-2.5 px-3 text-xs text-slate-600">{f.department}</td>
                    <td className="py-2.5 px-3 text-xs text-slate-600">{formatFileSize(f.file_size_kb)}</td>
                    <td className="py-2.5 px-3 text-xs text-slate-600">{f.uploaded_by_name}</td>
                    <td className="py-2.5 px-3">
                      <span
                        className={`inline-flex px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                          f.status === 'Terverifikasi'
                            ? 'bg-sky-50 text-sky-700'
                            : 'bg-emerald-50 text-emerald-700'
                        }`}
                      >
                        {f.status}
                      </span>
                    </td>
                    <td className="py-2.5 pl-3 text-right">
                      <a
                        href={`/api/files/${f.id}/download`}
                        className="inline-flex w-8 h-8 rounded-lg hover:bg-slate-100 items-center justify-center text-slate-500 hover:text-sywit-600"
                      >
                        <Download className="w-4 h-4" />
                      </a>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="xl:col-span-4 space-y-5">
          <div className="sywit-card p-5">
            <h3 className="text-[15px] font-bold text-slate-900 mb-3">
              Kontribusi Penjualan per Kategori
            </h3>
            <div className="flex items-center gap-4">
              <div className="w-28 h-28 shrink-0">
                <Doughnut
                  data={donutData}
                  options={{ plugins: { legend: { display: false } }, responsive: true, maintainAspectRatio: true }}
                />
              </div>
              <div className="flex-1 space-y-2 text-xs">
                {categories.map((c) => (
                  <div key={c.name} className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-2 text-slate-600 truncate">
                      <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: c.color }} />
                      <span className="truncate">{c.name}</span>
                    </span>
                    <span className="font-semibold text-slate-800 whitespace-nowrap">{c.percent}%</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="sywit-card p-5">
            <h3 className="text-[14px] font-bold text-slate-900 mb-3">Aktivitas Pembuatan Laporan</h3>
            <div className="space-y-3">
              {(data?.activities || []).slice(0, 3).map((a) => (
                <div key={a.id} className="flex items-start gap-2.5">
                  <Avatar name={a.user_name} size="sm" />
                  <div className="min-w-0 flex-1">
                    <p className="text-xs text-slate-700">
                      <span className="font-semibold text-slate-900">{a.user_name}</span>{' '}
                      {a.action_text}
                    </p>
                    <p className="text-[10.5px] text-slate-400">{formatRelativeTime(a.created_at)}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
