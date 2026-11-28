"use client";

import { useState, useEffect } from "react";
import DashboardLayout from "@/components/DashboardLayout";
import { useSession } from "@/components/AuthProvider";
import { Plus, X, Info, CheckCircle2, AlertTriangle, Ban, History, Pencil, Trash2 } from "lucide-react";

const STATUS_BADGES = {
  disetujui_dpl: { label: "Disetujui DPL", cls: "bg-teal-50 text-teal-700 border-teal-200 dark:bg-teal-900/30 dark:text-teal-300 dark:border-teal-800" },
  revisi: { label: "Revisi DPL", cls: "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-900/30 dark:text-amber-300 dark:border-amber-800" },
  usulan: { label: "Menunggu DPL", cls: "bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-900/30 dark:text-blue-300 dark:border-blue-800" },
  pengajuan_batal: { label: "Pengajuan Batal (Menunggu DPL)", cls: "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-900/30 dark:text-rose-300 dark:border-rose-800" },
  dibatalkan: { label: "Dibatalkan", cls: "bg-slate-100 text-slate-600 border-slate-300 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700" },
  selesai: { label: "Selesai", cls: "bg-teal-100 text-teal-800 border-teal-300 dark:bg-teal-900/40 dark:text-teal-300 dark:border-teal-700" },
};

const AKSI_LABELS = {
  disetujui: "Disetujui DPL",
  revisi: "Diminta Revisi",
  diedit: "Diedit Mahasiswa",
  pengajuan_batal: "Ajukan Pembatalan",
  dibatalkan: "Pembatalan Disetujui",
  batal_ditolak: "Pembatalan Ditolak",
};

export default function DaftarProker() {
  const { data: session } = useSession();
  const [pokja, setPokja] = useState(null);
  const [prokers, setProkers] = useState([]);
  const [loading, setLoading] = useState(true);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formData, setFormData] = useState({
    judul_proker: "",
    deskripsi: "",
    target_dampak: "",
    jenis_proker: "Utama",
    pic_id: [],
    tanggal_mulai: "",
    tanggal_selesai: "",
    catatan_perubahan: ""
  });
  const [submitting, setSubmitting] = useState(false);
  const [editingId, setEditingId] = useState(null);

  // Modal Pembatalan Proker
  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelReason, setCancelReason] = useState("");
  const [cancelling, setCancelling] = useState(false);

  // Toggle Histori per Proker
  const [expandedHistoryId, setExpandedHistoryId] = useState(null);

  const refreshProkers = async (pokjaId) => {
    const resProker = await fetch(`/api/proker?pokjaId=${pokjaId}`);
    const dataProker = await resProker.json();
    setProkers(Array.isArray(dataProker) ? dataProker : []);
  };

  useEffect(() => {
    const fetchInit = async () => {
      try {
        const resPokja = await fetch(`/api/pokja?mhsId=${session.user.id}`);
        const dataPokja = await resPokja.json();
        setPokja(dataPokja);

        if (dataPokja && !dataPokja.error) {
          await refreshProkers(dataPokja._id);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    if (session?.user?.id) fetchInit();
  }, [session]);

  const editingProker = prokers.find(p => p._id === editingId);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!pokja || !pokja._id) return;
    setSubmitting(true);
    try {
      let res;
      if (editingId) {
        res = await fetch('/api/proker', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            id: editingId,
            ...formData
          })
        });
      } else {
        res = await fetch('/api/proker', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            pokja_id: pokja._id,
            ...formData
          })
        });
      }

      if (res.ok) {
        const wasRevision = editingProker?.status === 'revisi';
        const wasApproved = editingProker?.status === 'disetujui_dpl';
        setFormData({
          judul_proker: "", deskripsi: "", target_dampak: "",
          jenis_proker: "Utama", pic_id: [], tanggal_mulai: "", tanggal_selesai: "", catatan_perubahan: ""
        });
        setEditingId(null);
        setIsModalOpen(false);
        await refreshProkers(pokja._id);

        if (wasRevision) {
          alert("Revisi Program Kerja berhasil disimpan dan diajukan ulang ke DPL!");
        } else if (wasApproved) {
          alert("Perubahan Program Kerja disimpan ke histori dan diajukan ulang ke DPL untuk persetujuan!");
        }
      } else {
        const errorData = await res.json();
        alert(`Gagal menyimpan: ${errorData.error || 'Unknown error'}`);
      }
    } catch (err) {
      console.error(err);
      alert(`Terjadi kesalahan: ${err.message}`);
    } finally {
      setSubmitting(false);
    }
  };

  const handleAjukanBatal = async (e) => {
    e.preventDefault();
    if (!cancelTarget) return;
    if (cancelReason.trim().length < 5) {
      alert("Mohon isi alasan pembatalan minimal 5 karakter.");
      return;
    }
    setCancelling(true);
    try {
      const res = await fetch('/api/proker', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: cancelTarget._id,
          aksi: 'ajukan_batal',
          alasan_pembatalan: cancelReason.trim()
        })
      });
      if (res.ok) {
        setCancelTarget(null);
        setCancelReason("");
        await refreshProkers(pokja._id);
        alert("Pengajuan pembatalan berhasil dikirim ke DPL untuk ditinjau.");
      } else {
        const err = await res.json();
        alert(err.error || "Gagal mengajukan pembatalan.");
      }
    } catch (err) {
      console.error(err);
      alert("Terjadi kesalahan koneksi.");
    } finally {
      setCancelling(false);
    }
  };

  if (loading) return <DashboardLayout title="Daftar Proker"><div className="p-10 text-center animate-pulse">Memuat...</div></DashboardLayout>;

  const isKetua = pokja && (
    (pokja.ketua_id?._id && String(pokja.ketua_id._id) === String(session?.user?.id)) ||
    (typeof pokja.ketua_id === 'string' && pokja.ketua_id === session?.user?.id)
  );

  const hasApprovedProker = prokers.some(p => p.status === 'disetujui_dpl');

  return (
    <DashboardLayout title="Daftar Program Kerja POKJA">
      {!pokja || pokja.status_pokja === 'draft' || pokja.status_pokja === 'menunggu_persetujuan_admin' ? (
        <div className="max-w-2xl mx-auto mt-10">
          <div className="bg-white/40 dark:bg-slate-800/40 backdrop-blur-xl p-10 rounded-3xl border border-white/60 dark:border-slate-700 shadow-sm text-center">
            <div className="w-20 h-20 bg-amber-50 text-amber-600 rounded-full flex items-center justify-center text-4xl mx-auto mb-6">🔒</div>
            <h2 className="text-2xl font-black mb-2 text-slate-800 dark:text-white">Akses Terkunci</h2>
            <p className="text-slate-600 dark:text-slate-400">
              Pengisian Program Kerja (Proker) baru bisa dilakukan **setelah** POKJA Anda disetujui oleh Admin dan mendapatkan Dosen Pembimbing Lapangan (DPL).
            </p>
            <p className="text-sm font-bold text-slate-500 mt-6 bg-slate-100 dark:bg-slate-900/50 py-3 rounded-xl border border-slate-200 dark:border-slate-700 inline-block px-6">
              Status POKJA saat ini: <span className="text-amber-600 dark:text-amber-400 uppercase tracking-wider">{pokja?.status_pokja?.replace(/_/g, ' ')}</span>
            </p>
          </div>
        </div>
      ) : (
        <div className="bg-white/40 dark:bg-slate-800/40 backdrop-blur-xl rounded-3xl p-6 md:p-8 shadow-sm border border-white/60 dark:border-slate-700 w-full">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
            <div>
              <h2 className="text-2xl font-bold text-slate-800 dark:text-white">Daftar Proker</h2>
              <p className="text-slate-500 dark:text-slate-400 text-sm mt-1">Kelola usulan, penyesuaian, dan histori program kerja POKJA Anda di sini.</p>
            </div>

            {isKetua ? (
              <button
                onClick={() => {
                  setEditingId(null);
                  setFormData({
                    judul_proker: "", deskripsi: "", target_dampak: "",
                    jenis_proker: "Utama", pic_id: [], tanggal_mulai: "", tanggal_selesai: "", catatan_perubahan: ""
                  });
                  setIsModalOpen(true);
                }}
                className="px-6 py-2.5 bg-teal-600 hover:bg-teal-700 text-white font-bold rounded-xl shadow-md transition-all flex items-center gap-2"
              >
                <Plus className="w-5 h-5" /> Tambah Proker Baru
              </button>
            ) : (
              <span className="px-4 py-2 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 font-bold text-xs rounded-xl border border-slate-200 dark:border-slate-700 flex items-center gap-2">
                <Info className="w-4 h-4" /> Mode Anggota (Lihat Saja)
              </span>
            )}
          </div>

          {/* Info Banners */}
          {hasApprovedProker && isKetua && (
            <div className="mb-6 p-4 bg-teal-50/80 dark:bg-teal-950/30 border border-teal-200 dark:border-teal-800/50 rounded-2xl flex items-start gap-3 text-teal-800 dark:text-teal-300 text-xs sm:text-sm">
              <CheckCircle2 className="w-5 h-5 text-teal-600 shrink-0 mt-0.5" />
              <span>
                <strong>Penyesuaian Proker Tetap Terbuka:</strong> Anda tetap dapat menambah proker baru, mengedit proker berjalan (butuh ACC ulang DPL), atau mengajukan pembatalan dengan alasan jika terdapat kendala di lapangan. Proker yang pernah disetujui DPL tidak dapat dihapus permanen demi menjaga histori dan logbook.
              </span>
            </div>
          )}

          {!isKetua && (
            <div className="mb-6 p-4 bg-amber-50/80 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/50 rounded-2xl flex items-center gap-3 text-amber-800 dark:text-amber-300 text-xs sm:text-sm">
              <Info className="w-5 h-5 text-amber-600 shrink-0" />
              <span>
                Anda mengakses halaman ini sebagai <strong>Anggota Pokja</strong>. Perancangan, perubahan, dan pembatalan Program Kerja dikelola oleh <strong>Ketua Pokja</strong>.
              </span>
            </div>
          )}

          {prokers.length === 0 ? (
            <div className="text-center p-12 text-slate-500 bg-white/20 dark:bg-slate-900/20 rounded-2xl border border-dashed border-slate-300 dark:border-slate-700">
              <div className="text-4xl mb-4">📂</div>
              <p className="font-bold text-lg">Belum ada program kerja</p>
              <p className="text-sm">
                {isKetua ? 'Klik tombol "Tambah Proker Baru" untuk mulai merancang kegiatan.' : 'Ketua Pokja belum merancang Program Kerja.'}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
              {prokers.map((p, idx) => {
                const isEverApproved = Boolean(p.pernah_disetujui) || ['disetujui_dpl', 'selesai', 'pengajuan_batal', 'dibatalkan'].includes(p.status);
                const isCancelled = p.status === 'dibatalkan';
                const badge = STATUS_BADGES[p.status] || STATUS_BADGES.usulan;
                const currentExecution = p.status_pelaksanaan === 'Sedang Berjalan' ? 'Berjalan' : (p.status_pelaksanaan || 'Belum Dimulai');
                const canDelete = isKetua && !isEverApproved && ['usulan', 'revisi'].includes(p.status);
                const canEdit = isKetua && ['usulan', 'revisi', 'disetujui_dpl'].includes(p.status);
                const canCancel = isKetua && p.status === 'disetujui_dpl';

                return (
                  <div
                    key={p._id}
                    className={`p-6 rounded-2xl border shadow-sm transition-all flex flex-col ${
                      isCancelled
                        ? 'bg-slate-100/70 dark:bg-slate-900/40 border-slate-200 dark:border-slate-800 opacity-80'
                        : 'bg-white/60 dark:bg-slate-800/60 border-white/80 dark:border-slate-600 hover:shadow-md'
                    }`}
                  >
                    <div className="flex items-start justify-between mb-4 gap-4">
                      <div className="flex items-center gap-4">
                        <span className={`w-10 h-10 rounded-full flex items-center justify-center font-black text-lg shrink-0 ${
                          isCancelled
                            ? 'bg-slate-200 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
                            : 'bg-teal-100 dark:bg-teal-900/50 text-teal-700 dark:text-teal-400'
                        }`}>
                          {idx + 1}
                        </span>
                        <div>
                          <h3 className={`font-bold text-lg leading-tight ${isCancelled ? 'line-through text-slate-500 dark:text-slate-400' : 'text-slate-800 dark:text-white'}`}>
                            {p.judul_proker}
                          </h3>
                          <div className="flex items-center gap-2 mt-1.5 flex-wrap">
                            <span className={`text-[10px] px-2 py-0.5 rounded-md font-bold uppercase tracking-wider ${p.jenis_proker === 'Utama' ? 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400' : 'bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-300'}`}>
                              {p.jenis_proker}
                            </span>
                            <span className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">
                              PIC: <span className="font-bold">{(Array.isArray(p.pic_id) ? p.pic_id.map(pic => pic.nama_lengkap).join(', ') : p.pic_id?.nama_lengkap) || '-'}</span>
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="ml-14 flex-1 flex flex-col">
                      <div className="flex flex-wrap gap-4 text-xs text-slate-600 dark:text-slate-400 mb-4 bg-slate-50 dark:bg-slate-900/50 p-2.5 rounded-lg w-fit border border-slate-100 dark:border-slate-800">
                        <div><span className="font-bold">Mulai:</span> {new Date(p.tanggal_mulai).toLocaleDateString('id-ID')}</div>
                        <div><span className="font-bold">Selesai:</span> {new Date(p.tanggal_selesai).toLocaleDateString('id-ID')}</div>
                      </div>

                      <p className="text-sm text-slate-600 dark:text-slate-300 mb-4 leading-relaxed flex-1">{p.deskripsi}</p>

                      <div className="bg-teal-50 dark:bg-teal-900/10 p-3 rounded-xl border border-teal-100 dark:border-teal-800/30 mb-4">
                        <p className="text-[11px] font-bold text-teal-800 dark:text-teal-500 mb-1 uppercase tracking-wider">Target Capaian</p>
                        <p className="text-sm text-teal-700 dark:text-teal-300 font-medium">{p.target_dampak}</p>
                      </div>

                      {p.status === 'revisi' && p.catatan_revisi && (
                        <div className="bg-amber-50 dark:bg-amber-900/10 p-3.5 rounded-xl border border-amber-200 dark:border-amber-800/30 mb-4">
                          <p className="text-[11px] font-bold text-amber-800 dark:text-amber-500 mb-1 uppercase tracking-wider flex items-center gap-1.5">
                            <AlertTriangle className="w-3.5 h-3.5 text-amber-600" /> Catatan Revisi DPL
                          </p>
                          <p className="text-sm text-amber-700 dark:text-amber-300 font-medium">{p.catatan_revisi}</p>
                          <p className="text-[11px] text-amber-600/80 dark:text-amber-400/80 mt-1.5 italic">
                            💡 Klik tombol &quot;Perbaiki Proker&quot; di bawah untuk mengubah rincian atau klik &quot;Ajukan Ulang&quot; jika sudah disepakati dengan DPL.
                          </p>
                        </div>
                      )}

                      {p.status === 'disetujui_dpl' && p.catatan_revisi && (
                        <div className="bg-slate-50 dark:bg-slate-900/40 p-3 rounded-xl border border-slate-200 dark:border-slate-700 mb-4">
                          <p className="text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-0.5 uppercase tracking-wider">Catatan DPL</p>
                          <p className="text-xs text-slate-600 dark:text-slate-300">{p.catatan_revisi}</p>
                        </div>
                      )}

                      {(p.status === 'pengajuan_batal' || p.status === 'dibatalkan') && p.alasan_pembatalan && (
                        <div className="bg-rose-50 dark:bg-rose-950/20 p-3.5 rounded-xl border border-rose-200 dark:border-rose-900/40 mb-4">
                          <p className="text-[11px] font-bold text-rose-800 dark:text-rose-400 mb-1 uppercase tracking-wider flex items-center gap-1.5">
                            <Ban className="w-3.5 h-3.5" /> {p.status === 'pengajuan_batal' ? 'Alasan Pengajuan Pembatalan' : 'Alasan Pembatalan Proker'}
                          </p>
                          <p className="text-sm text-rose-700 dark:text-rose-300 font-medium">{p.alasan_pembatalan}</p>
                        </div>
                      )}

                      {/* Riwayat Perubahan Collapsible */}
                      {Array.isArray(p.riwayat_perubahan) && p.riwayat_perubahan.length > 0 && (
                        <div className="mb-4">
                          <button
                            type="button"
                            onClick={() => setExpandedHistoryId(expandedHistoryId === p._id ? null : p._id)}
                            className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-teal-600 dark:text-slate-400 dark:hover:text-teal-400 transition-colors"
                          >
                            <History className="w-3.5 h-3.5" />
                            {expandedHistoryId === p._id ? 'Sembunyikan Histori' : `Lihat Histori Perubahan (${p.riwayat_perubahan.length})`}
                          </button>

                          {expandedHistoryId === p._id && (
                            <div className="mt-2.5 space-y-2 p-3 bg-slate-50 dark:bg-slate-900/50 rounded-xl border border-slate-200 dark:border-slate-700 max-h-48 overflow-y-auto">
                              {[...p.riwayat_perubahan].reverse().map((hist, hIdx) => (
                                <div key={hIdx} className="text-xs border-b last:border-b-0 border-slate-200/70 dark:border-slate-800 pb-2 last:pb-0">
                                  <div className="flex items-center justify-between gap-2">
                                    <span className="font-bold text-slate-700 dark:text-slate-200">
                                      {AKSI_LABELS[hist.aksi] || hist.aksi}
                                    </span>
                                    <span className="text-[10px] text-slate-400 tabular-nums">
                                      {hist.tanggal ? new Date(hist.tanggal).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }) : ''}
                                    </span>
                                  </div>
                                  {hist.oleh?.nama_lengkap && (
                                    <p className="text-[11px] text-slate-500">Oleh: {hist.oleh.nama_lengkap}</p>
                                  )}
                                  {hist.catatan && (
                                    <p className="text-[11px] text-slate-600 dark:text-slate-300 mt-0.5 italic">&ldquo;{hist.catatan}&rdquo;</p>
                                  )}
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      )}

                      <div className="flex flex-wrap items-center justify-between gap-3 mt-auto pt-4 border-t border-slate-100 dark:border-slate-700">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className={`text-[10px] px-2.5 py-1.5 rounded-lg font-bold border uppercase tracking-wider ${badge.cls}`}>
                            {badge.label}
                          </span>

                          {!isCancelled && (
                            <select
                              value={currentExecution}
                              disabled={p.status !== 'disetujui_dpl'}
                              onChange={async (e) => {
                                const newStatus = e.target.value;
                                await fetch('/api/proker', {
                                  method: 'PATCH',
                                  headers: { 'Content-Type': 'application/json' },
                                  body: JSON.stringify({ id: p._id, status_pelaksanaan: newStatus })
                                });
                                await refreshProkers(pokja._id);
                              }}
                              className={`text-xs rounded-lg border px-3 py-1.5 font-bold focus:ring-2 focus:outline-none ${
                                p.status !== 'disetujui_dpl'
                                  ? 'bg-slate-50 text-slate-400 border-slate-200 cursor-not-allowed dark:bg-slate-800/50 dark:border-slate-700 dark:text-slate-500'
                                  : (currentExecution === 'Selesai' || currentExecution === 'Berjalan'
                                    ? 'bg-teal-100 text-teal-700 border-teal-200 dark:bg-teal-900/40 dark:text-teal-400'
                                    : 'bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-300')
                              }`}
                            >
                              <option value="Belum Dimulai">Belum Dimulai</option>
                              <option value="Berjalan">Sedang Berjalan</option>
                              <option value="Selesai">Selesai</option>
                            </select>
                          )}
                        </div>

                        {isKetua && (canEdit || canDelete || canCancel || p.status === 'revisi') && (
                          <div className="flex flex-wrap items-center gap-2">
                            {p.status === 'revisi' && (
                              <button
                                type="button"
                                onClick={async () => {
                                  if (confirm('Kirim usulan proker ini kembali ke DPL untuk diperiksa ulang?')) {
                                    try {
                                      const res = await fetch('/api/proker', {
                                        method: 'PATCH',
                                        headers: { 'Content-Type': 'application/json' },
                                        body: JSON.stringify({ id: p._id, status: 'usulan' })
                                      });
                                      if (res.ok) {
                                        alert('Program kerja berhasil diajukan ulang ke DPL!');
                                        await refreshProkers(pokja._id);
                                      } else {
                                        const err = await res.json();
                                        alert(err.error || 'Gagal mengajukan ulang');
                                      }
                                    } catch (e) {
                                      alert('Terjadi kesalahan koneksi');
                                    }
                                  }
                                }}
                                className="px-3 py-1.5 text-xs font-bold text-teal-700 bg-teal-50 border border-teal-200 rounded-lg hover:bg-teal-100 transition-colors dark:bg-teal-900/30 dark:text-teal-400 dark:border-teal-800 flex items-center gap-1"
                              >
                                <CheckCircle2 className="w-3.5 h-3.5" /> Ajukan Ulang
                              </button>
                            )}

                            {canEdit && (
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingId(p._id);
                                  setFormData({
                                    judul_proker: p.judul_proker,
                                    deskripsi: p.deskripsi,
                                    target_dampak: p.target_dampak,
                                    jenis_proker: p.jenis_proker || 'Utama',
                                    pic_id: Array.isArray(p.pic_id) ? p.pic_id.map(pic => pic._id || pic) : (p.pic_id?._id ? [p.pic_id._id] : []),
                                    tanggal_mulai: p.tanggal_mulai ? p.tanggal_mulai.substring(0, 10) : '',
                                    tanggal_selesai: p.tanggal_selesai ? p.tanggal_selesai.substring(0, 10) : '',
                                    catatan_perubahan: ''
                                  });
                                  setIsModalOpen(true);
                                }}
                                className={`px-3.5 py-1.5 text-xs font-bold rounded-lg transition-colors flex items-center gap-1.5 ${
                                  p.status === 'revisi'
                                    ? 'text-white bg-amber-600 hover:bg-amber-700 shadow-xs'
                                    : 'text-teal-700 bg-teal-50 border border-teal-200 hover:bg-teal-100 dark:bg-teal-900/30 dark:text-teal-400 dark:border-teal-800'
                                }`}
                              >
                                <Pencil className="w-3.5 h-3.5" />
                                {p.status === 'revisi' ? 'Perbaiki Proker' : 'Edit'}
                              </button>
                            )}

                            {canDelete && (
                              <button
                                type="button"
                                onClick={async () => {
                                  if (confirm('Yakin ingin menghapus permanen proker ini?')) {
                                    const res = await fetch(`/api/proker?id=${p._id}`, { method: 'DELETE' });
                                    if (res.ok) {
                                      await refreshProkers(pokja._id);
                                    } else {
                                      const err = await res.json();
                                      alert(err.error || 'Gagal menghapus proker');
                                    }
                                  }
                                }}
                                className="px-3.5 py-1.5 text-xs font-bold text-rose-700 bg-rose-50 border border-rose-200 rounded-lg hover:bg-rose-100 transition-colors dark:bg-rose-900/30 dark:text-rose-400 dark:border-rose-800 flex items-center gap-1"
                              >
                                <Trash2 className="w-3.5 h-3.5" /> Hapus
                              </button>
                            )}

                            {canCancel && (
                              <button
                                type="button"
                                onClick={() => {
                                  setCancelTarget(p);
                                  setCancelReason("");
                                }}
                                className="px-3.5 py-1.5 text-xs font-bold text-rose-700 bg-rose-50 border border-rose-200 rounded-lg hover:bg-rose-100 transition-colors dark:bg-rose-900/30 dark:text-rose-400 dark:border-rose-800 flex items-center gap-1"
                              >
                                <Ban className="w-3.5 h-3.5" /> Batalkan
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* MODAL FORM PROKER */}
      {isModalOpen && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm">
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 md:p-8 shadow-2xl w-full max-w-2xl border border-slate-200 dark:border-slate-700 relative max-h-[90vh] overflow-y-auto">
            <button
              onClick={() => setIsModalOpen(false)}
              className="absolute top-6 right-6 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 bg-slate-100 dark:bg-slate-800 p-2 rounded-full transition-colors"
            >
              <X className="w-5 h-5" />
            </button>

            <h2 className="text-xl font-bold mb-4 text-slate-800 dark:text-white pr-10">
              {editingId ? (editingProker?.status === 'revisi' ? 'Perbaiki & Ajukan Ulang Program Kerja' : 'Edit Program Kerja') : 'Buat Program Kerja Baru'}
            </h2>

            {editingProker?.status === 'disetujui_dpl' && (
              <div className="mb-5 p-4 bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800/60 rounded-2xl">
                <div className="flex items-center gap-2 text-xs font-bold text-blue-800 dark:text-blue-400 mb-1">
                  <Info className="w-4 h-4 text-blue-600" /> Perubahan Proker Sudah Disetujui:
                </div>
                <p className="text-xs text-blue-700 dark:text-blue-300 leading-relaxed font-medium">
                  Menyimpan perubahan pada proker ini akan mencatat versi lama ke dalam histori dan mengembalikan status proker ke <strong>Menunggu Persetujuan DPL</strong> agar ditinjau ulang.
                </p>
              </div>
            )}

            {editingProker?.status === 'revisi' && editingProker?.catatan_revisi && (
              <div className="mb-5 p-4 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60 rounded-2xl">
                <div className="flex items-center gap-2 text-xs font-bold text-amber-800 dark:text-amber-400 mb-1">
                  <AlertTriangle className="w-4 h-4 text-amber-600" /> Catatan Revisi dari DPL:
                </div>
                <p className="text-xs text-amber-700 dark:text-amber-300 leading-relaxed font-medium">
                  {editingProker.catatan_revisi}
                </p>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-5">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div>
                  <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-2">Jenis Program Kerja</label>
                  <select
                    required
                    value={formData.jenis_proker}
                    onChange={(e) => setFormData({ ...formData, jenis_proker: e.target.value })}
                    className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-teal-500 outline-none transition-all"
                  >
                    <option value="Utama">Utama (Core Project)</option>
                    <option value="Pendukung">Pendukung (Opsional)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-2">Penanggung Jawab (PIC)</label>
                  {formData.jenis_proker === 'Utama' ? (
                    <select
                      required
                      value={formData.pic_id[0] || ''}
                      onChange={(e) => setFormData({ ...formData, pic_id: [e.target.value] })}
                      className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-teal-500 outline-none transition-all"
                    >
                      <option value="" disabled>Pilih PIC (Maks. 1 orang)</option>
                      {pokja?.ketua_id && <option value={pokja.ketua_id._id}>{pokja.ketua_id.nama_lengkap} (Ketua)</option>}
                      {pokja?.anggota?.map(a => (
                        a.status_undangan === 'bergabung' && (
                          <option key={a.user_id._id} value={a.user_id._id}>{a.user_id.nama_lengkap} (Anggota)</option>
                        )
                      ))}
                    </select>
                  ) : (
                    <div className="bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-3 max-h-48 overflow-y-auto space-y-2">
                      <p className="text-xs text-slate-500 mb-2 font-medium">Pilih PIC (Maks. 2 orang)</p>
                      {pokja?.ketua_id && (
                        <label className="flex items-center gap-3 p-2 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg cursor-pointer">
                          <input
                            type="checkbox"
                            checked={formData.pic_id.includes(pokja.ketua_id._id)}
                            disabled={!formData.pic_id.includes(pokja.ketua_id._id) && formData.pic_id.length >= 2}
                            onChange={(e) => {
                              if (e.target.checked) setFormData({ ...formData, pic_id: [...formData.pic_id, pokja.ketua_id._id] });
                              else setFormData({ ...formData, pic_id: formData.pic_id.filter(id => id !== pokja.ketua_id._id) });
                            }}
                            className="w-4 h-4 text-teal-600 rounded focus:ring-teal-500 dark:bg-slate-900 border-slate-300 dark:border-slate-600"
                          />
                          <span className="text-sm font-medium text-slate-700 dark:text-slate-300">{pokja.ketua_id.nama_lengkap} (Ketua)</span>
                        </label>
                      )}
                      {pokja?.anggota?.map(a => (
                        a.status_undangan === 'bergabung' && (
                          <label key={a.user_id._id} className="flex items-center gap-3 p-2 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg cursor-pointer">
                            <input
                              type="checkbox"
                              checked={formData.pic_id.includes(a.user_id._id)}
                              disabled={!formData.pic_id.includes(a.user_id._id) && formData.pic_id.length >= 2}
                              onChange={(e) => {
                                if (e.target.checked) setFormData({ ...formData, pic_id: [...formData.pic_id, a.user_id._id] });
                                else setFormData({ ...formData, pic_id: formData.pic_id.filter(id => id !== a.user_id._id) });
                              }}
                              className="w-4 h-4 text-teal-600 rounded focus:ring-teal-500 dark:bg-slate-900 border-slate-300 dark:border-slate-600"
                            />
                            <span className="text-sm font-medium text-slate-700 dark:text-slate-300">{a.user_id.nama_lengkap} (Anggota)</span>
                          </label>
                        )
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <div>
                <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-2">Nama Program Kerja</label>
                <input
                  required
                  type="text"
                  value={formData.judul_proker}
                  onChange={(e) => setFormData({ ...formData, judul_proker: e.target.value })}
                  placeholder="Misal: Revitalisasi Tata Kelola BUMDes"
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white placeholder:text-slate-400 focus:ring-2 focus:ring-teal-500 outline-none transition-all"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div>
                  <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-2">Tanggal Mulai</label>
                  <input
                    required
                    type="date"
                    value={formData.tanggal_mulai}
                    onChange={(e) => setFormData({ ...formData, tanggal_mulai: e.target.value })}
                    className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-teal-500 outline-none transition-all"
                  />
                </div>
                <div>
                  <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-2">Target Selesai</label>
                  <input
                    required
                    type="date"
                    value={formData.tanggal_selesai}
                    onChange={(e) => setFormData({ ...formData, tanggal_selesai: e.target.value })}
                    className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-teal-500 outline-none transition-all"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-2">Deskripsi Kegiatan</label>
                <textarea
                  required
                  rows={3}
                  value={formData.deskripsi}
                  onChange={(e) => setFormData({ ...formData, deskripsi: e.target.value })}
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-teal-500 outline-none transition-all text-sm"
                />
              </div>

              <div>
                <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-2">Target Capaian / Dampak</label>
                <textarea
                  required
                  rows={2}
                  value={formData.target_dampak}
                  onChange={(e) => setFormData({ ...formData, target_dampak: e.target.value })}
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-teal-500 outline-none transition-all text-sm"
                />
              </div>

              {editingProker?.status === 'disetujui_dpl' && (
                <div>
                  <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-2">Alasan / Catatan Perubahan (Untuk DPL)</label>
                  <input
                    type="text"
                    value={formData.catatan_perubahan}
                    onChange={(e) => setFormData({ ...formData, catatan_perubahan: e.target.value })}
                    placeholder="Contoh: Jadwal diundur karena penyesuaian agenda mitra"
                    className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white placeholder:text-slate-400 focus:ring-2 focus:ring-teal-500 outline-none transition-all text-sm"
                  />
                </div>
              )}

              <div className="flex gap-3 pt-4 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-6 py-3 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-bold rounded-xl transition-colors"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className={`flex-1 py-3 text-white font-bold rounded-xl disabled:opacity-50 transition-colors shadow-md ${
                    editingProker?.status === 'revisi'
                      ? 'bg-amber-600 hover:bg-amber-700'
                      : 'bg-teal-600 hover:bg-teal-700'
                  }`}
                >
                  {submitting
                    ? 'Menyimpan...'
                    : (editingId
                        ? (editingProker?.status === 'revisi'
                          ? 'Simpan & Ajukan Ulang ke DPL'
                          : editingProker?.status === 'disetujui_dpl'
                          ? 'Simpan & Ajukan Perubahan ke DPL'
                          : 'Simpan Perubahan')
                        : 'Tambahkan Proker')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL AJUKAN PEMBATALAN PROKER */}
      {cancelTarget && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 md:p-8 shadow-2xl w-full max-w-lg border border-slate-200 dark:border-slate-700 relative">
            <button
              onClick={() => setCancelTarget(null)}
              className="absolute top-6 right-6 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 bg-slate-100 dark:bg-slate-800 p-2 rounded-full transition-colors"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-xl bg-rose-100 dark:bg-rose-900/40 text-rose-600 flex items-center justify-center shrink-0">
                <Ban className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-slate-800 dark:text-white">Ajukan Pembatalan Proker</h2>
                <p className="text-xs text-slate-500">{cancelTarget.judul_proker}</p>
              </div>
            </div>

            <div className="p-3.5 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/40 rounded-xl text-xs text-amber-800 dark:text-amber-300 mb-4 leading-relaxed">
              Proker yang sudah disetujui tidak akan dihapus permanen agar riwayat logbook dan laporan tetap terjaga. Pengajuan pembatalan ini akan dikirim ke DPL untuk disetujui.
            </div>

            <form onSubmit={handleAjukanBatal} className="space-y-4">
              <div>
                <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-2">
                  Alasan Pembatalan / Kendala Lapangan <span className="text-rose-500">*</span>
                </label>
                <textarea
                  required
                  minLength={5}
                  rows={3}
                  value={cancelReason}
                  onChange={(e) => setCancelReason(e.target.value)}
                  placeholder="Jelaskan kendala di lapangan atau proker pengganti (minimal 5 karakter)..."
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white placeholder:text-slate-400 focus:ring-2 focus:ring-rose-500 outline-none text-sm"
                />
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setCancelTarget(null)}
                  className="px-5 py-2.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-300 font-bold rounded-xl text-sm"
                >
                  Tutup
                </button>
                <button
                  type="submit"
                  disabled={cancelling || cancelReason.trim().length < 5}
                  className="flex-1 py-2.5 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-xl text-sm disabled:opacity-50 transition-colors"
                >
                  {cancelling ? 'Mengirim...' : 'Kirim Pengajuan Batal ke DPL'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
