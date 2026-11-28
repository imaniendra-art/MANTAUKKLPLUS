"use client";

import { useState, useEffect } from "react";
import DashboardLayout, { MENU_CONFIG } from "@/components/DashboardLayout";
import { useSession } from "@/components/AuthProvider";
import { useRouter } from "next/navigation";
import { Users, Building, Plus, CheckCircle, Clock, Edit, MapPin, User, Handshake, CheckCircle2, ClipboardList, Trash2, AlertTriangle, LogOut, UserMinus, Crown, ArrowRightLeft } from "lucide-react";
import { Suspense } from "react";

function MahasiswaDashboardContent() {
  const { data: session } = useSession();
  const router = useRouter();
  
  const [pokja, setPokja] = useState(null);
  const [prokerList, setProkerList] = useState([]);
  const [loading, setLoading] = useState(true);
  
  // Modal states
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [namaPokja, setNamaPokja] = useState("");
  const [showMitraProfileModal, setShowMitraProfileModal] = useState(false);
  
  const [showEditNamaModal, setShowEditNamaModal] = useState(false);
  const [editNamaPokja, setEditNamaPokja] = useState("");
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  // States for Leave, Kick, & Transfer Ketua
  const [showLeaveModal, setShowLeaveModal] = useState(false);
  const [isLeaving, setIsLeaving] = useState(false);
  const [kickTarget, setKickTarget] = useState(null);
  const [isKicking, setIsKicking] = useState(false);
  const [showTransferModal, setShowTransferModal] = useState(false);
  const [selectedNewKetua, setSelectedNewKetua] = useState("");
  const [isTransferring, setIsTransferring] = useState(false);

  const [mitraProfileForm, setMitraProfileForm] = useState({
    alamat_lengkap: "", desa_kelurahan: "", kecamatan: "", kabupaten_kota: "", titik_koordinat: "", link_maps: "",
    nama_pimpinan: "", kontak_mitra: "", status_kerjasama: "Belum Ada", kuota_maksimal: 5, fasilitas_khusus: ""
  });
  
  const fetchProker = async (pokjaId) => {
    if (!pokjaId) return;
    try {
      const res = await fetch(`/api/proker?pokjaId=${pokjaId}`);
      if (res.ok) {
        const data = await res.json();
        setProkerList(Array.isArray(data) ? data : []);
      }
    } catch (e) {
      console.error(e);
      setProkerList([]);
    }
  };

  const fetchPokja = async () => {
    if (session?.user?.id) {
      try {
        const res = await fetch(`/api/pokja?mhsId=${session.user.id}`);
        const data = await res.json();
        setPokja(data);
        if (data && data._id && !data.error) {
          fetchProker(data._id);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
  };

  useEffect(() => {
    fetchPokja();
  }, [session]);

  useEffect(() => {
    if (pokja?._id) {
      fetchProker(pokja._id);
    }
  }, [pokja?._id]);

  const handleCreatePokja = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/pokja', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ketua_id: session.user.id,
          nama_pokja: namaPokja
        })
      });
      if (res.ok) {
        setShowCreateModal(false);
        fetchPokja();
      } else {
        alert("Gagal membuat kelompok");
      }
    } catch (e) {
      console.error(e);
      alert("Terjadi kesalahan sistem.");
    }
  };

  const handleEditNama = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/pokja', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: pokja._id, action: 'rename', nama_pokja: editNamaPokja })
      });
      if (res.ok) {
        setShowEditNamaModal(false);
        fetchPokja();
      } else {
        const data = await res.json();
        alert(data.error || "Gagal mengganti nama kelompok");
      }
    } catch (e) {
      console.error(e);
      alert("Terjadi kesalahan sistem.");
    }
  };

  const handleDeletePokja = async () => {
    if (!pokja?._id) return;
    setIsDeleting(true);
    try {
      const res = await fetch(`/api/pokja?id=${pokja._id}`, {
        method: 'DELETE'
      });
      const data = await res.json();
      if (res.ok) {
        setShowDeleteModal(false);
        setPokja(null);
        setProkerList([]);
        alert("Kelompok Pokja berhasil dibubarkan. Anda sekarang dapat mendaftar atau bergabung ke kelompok lain.");
        fetchPokja();
      } else {
        alert(data.error || "Gagal membubarkan kelompok");
      }
    } catch (err) {
      console.error(err);
      alert("Terjadi kesalahan sistem saat membubarkan kelompok.");
    } finally {
      setIsDeleting(false);
    }
  };

  const handleLeavePokja = async () => {
    if (!pokja?._id) return;
    setIsLeaving(true);
    try {
      const res = await fetch('/api/pokja', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: pokja._id,
          action: 'remove_member',
          member_id: session.user.id
        })
      });
      const data = await res.json();
      if (res.ok) {
        setShowLeaveModal(false);
        setPokja(null);
        setProkerList([]);
        alert("Anda telah berhasil keluar dari kelompok.");
        fetchPokja();
      } else {
        alert(data.error || "Gagal keluar dari kelompok");
      }
    } catch (err) {
      console.error(err);
      alert("Terjadi kesalahan sistem saat keluar dari kelompok.");
    } finally {
      setIsLeaving(false);
    }
  };

  const handleKickMember = async () => {
    if (!pokja?._id || !kickTarget) return;
    setIsKicking(true);
    try {
      const res = await fetch('/api/pokja', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: pokja._id,
          action: 'remove_member',
          member_id: kickTarget.user_id
        })
      });
      const data = await res.json();
      if (res.ok) {
        setKickTarget(null);
        alert(`Mahasiswa ${kickTarget.nama || ''} berhasil dikeluarkan dari kelompok.`);
        fetchPokja();
      } else {
        alert(data.error || "Gagal mengeluarkan anggota");
      }
    } catch (err) {
      console.error(err);
      alert("Terjadi kesalahan sistem saat mengeluarkan anggota.");
    } finally {
      setIsKicking(false);
    }
  };

  const handleTransferKetua = async () => {
    if (!pokja?._id || !selectedNewKetua) return;
    setIsTransferring(true);
    try {
      const res = await fetch('/api/pokja', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: pokja._id,
          action: 'transfer_ketua',
          new_ketua_id: selectedNewKetua
        })
      });
      const data = await res.json();
      if (res.ok) {
        setShowTransferModal(false);
        setSelectedNewKetua('');
        alert("Jabatan Ketua berhasil dialihkan!");
        fetchPokja();
      } else {
        alert(data.error || "Gagal mengalihkan jabatan ketua");
      }
    } catch (err) {
      console.error(err);
      alert("Terjadi kesalahan sistem saat mengalihkan jabatan ketua.");
    } finally {
      setIsTransferring(false);
    }
  };

  const handleRespondInvite = async (status) => {
    try {
      const res = await fetch('/api/pokja', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: pokja._id,
          mhs_id: session.user.id,
          action: 'respond_invite',
          status_pokja: status // ini akan di-map ke status_undangan di backend
        })
      });
      if (res.ok) fetchPokja();
    } catch (err) {
      console.error(err);
    }
  };

  const handleMitraProfileSubmit = async (e) => {
    e.preventDefault();
    if (!pokja?.mitra_id?._id) return;
    
    try {
      const res = await fetch('/api/mitra', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: pokja.mitra_id._id,
          ...mitraProfileForm,
          is_lengkap: true
        })
      });
      if (res.ok) {
        setShowMitraProfileModal(false);
        fetchPokja(); // Refresh data to get updated mitra info
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleFileUpload = async (e, documentType) => {
    const file = e.target.files[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      alert("Ukuran file maksimal 5MB");
      return;
    }

    const formData = new FormData();
    formData.append('file', file);
    formData.append('pokjaId', pokja._id);
    formData.append('documentType', documentType); // 'loa' atau 'sertifikat'

    try {
      const res = await fetch('/api/upload/surat', {
        method: 'POST',
        body: formData,
      });

      if (res.ok) {
        alert("Dokumen berhasil diunggah!");
        fetchPokja();
      } else {
        const err = await res.json();
        alert(err.error || "Gagal mengunggah dokumen");
      }
    } catch (err) {
      console.error("Upload error:", err);
      alert("Terjadi kesalahan saat mengunggah dokumen.");
    }
  };

  if (loading) {
    return (
      <DashboardLayout title="Ruang POKJA KKL Plus" notifications={<></>}>
        <div className="flex justify-center p-10"><div className="animate-spin text-4xl">⏳</div></div>
      </DashboardLayout>
    );
  }

  // JIKA BELUM ADA POKJA
  if (!pokja || pokja.error) {
    return (
      <DashboardLayout title="Ruang POKJA KKL Plus" notifications={<></>}>
        <div className="bg-white/40 dark:bg-slate-800/40 backdrop-blur-xl p-8 rounded-3xl shadow-sm text-center max-w-2xl mx-auto mt-10">
          <div className="w-20 h-20 bg-teal-100 dark:bg-teal-900/50 rounded-full flex items-center justify-center mx-auto mb-6 text-teal-600 text-3xl">
            🤝
          </div>
          <h2 className="text-2xl font-bold text-slate-800 dark:text-white mb-3">Anda Belum Tergabung di POKJA</h2>
          <p className="text-slate-500 dark:text-slate-400 mb-8 leading-relaxed">
            Kegiatan KKL Plus dilakukan secara berkelompok. Anda bisa membuat POKJA (Kelompok Kerja) baru dan menjadi ketua, atau menunggu undangan dari teman Anda.
          </p>
          <button 
            onClick={() => setShowCreateModal(true)}
            className="px-8 py-3 bg-teal-600 hover:bg-teal-700 text-white font-bold rounded-xl shadow-lg shadow-teal-200 transition-all"
          >
            Buat POKJA Baru
          </button>
        </div>

        {showCreateModal && (
          <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
            <div className="bg-white dark:bg-slate-800 backdrop-blur-xl p-6 rounded-2xl w-full max-w-md shadow-2xl max-h-[95vh] overflow-y-auto">
              <h3 className="text-xl font-bold mb-4">Buat Kelompok KKL Plus</h3>
              <form onSubmit={handleCreatePokja}>
                <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-2">Nama Kelompok (Opsional)</label>
                <input 
                  type="text" 
                  value={namaPokja}
                  onChange={(e) => setNamaPokja(e.target.value)}
                  placeholder="Misal: Kelompok 1, atau Tim Hebat"
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 mb-6 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-teal-500 text-sm"
                />
                <div className="flex gap-3 justify-end">
                  <button type="button" onClick={() => setShowCreateModal(false)} className="px-4 py-2 font-bold text-slate-500">Batal</button>
                  <button type="submit" className="px-6 py-2 bg-teal-600 text-white font-bold rounded-xl">Buat POKJA</button>
                </div>
              </form>
            </div>
          </div>
        )}
      </DashboardLayout>
    );
  }

  // JIKA SUDAH ADA POKJA
  const isKetua = pokja.ketua_id?._id === session?.user?.id;
  const myStatus = pokja.anggota.find(a => a.user_id?._id === session?.user?.id)?.status_undangan;

  const customMenus = [...MENU_CONFIG.mahasiswa.menus];
  if (pokja && ['disetujui_admin', 'berjalan', 'selesai'].includes(pokja.status_pokja)) {
    const pengajuanIdx = customMenus.findIndex(m => m.href === '/mahasiswa/pengajuan');
    if (pengajuanIdx >= 0) {
      customMenus[pengajuanIdx] = { ...customMenus[pengajuanIdx], name: "Berkas Dokumen KKL Plus", desc: "Kelola dokumen LOA, MOU, MOA, IA" };
    }
  }

  return (
    <DashboardLayout title="Ruang POKJA KKL Plus" notifications={<></>} customMenus={customMenus}>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Main Panel */}
        <div className="lg:col-span-2 space-y-6">
          {/* Header Card */}
          <div className="bg-white/40 dark:bg-slate-800/40 backdrop-blur-xl rounded-3xl p-6 shadow-sm border border-slate-100 dark:border-slate-700">
            <div className="flex flex-col sm:flex-row justify-between items-start gap-4">
              <div>
                <h2 className="text-2xl font-black text-blue-950 dark:text-white flex items-center gap-2 flex-wrap">
                  {pokja.nama_pokja} 
                  {isKetua && (
                    <button 
                      onClick={() => { setEditNamaPokja(pokja.nama_pokja); setShowEditNamaModal(true); }}
                      className="text-teal-600 hover:text-teal-700 bg-teal-50 hover:bg-teal-100 p-1.5 rounded-lg transition-colors shadow-sm ml-1"
                      title="Ganti Nama Kelompok"
                    >
                      <Edit className="w-4 h-4" />
                    </button>
                  )}
                  <span className="text-sm px-3 py-1 bg-teal-100 text-teal-700 rounded-full font-bold uppercase tracking-wider ml-2">
                    {pokja.status_pokja === 'disetujui_admin' ? 'Persiapan' : pokja.status_pokja.replace(/_/g, ' ')}
                  </span>
                </h2>
                <div className="mt-4 flex flex-col gap-2 text-sm">
                  <p className="text-slate-600 dark:text-slate-400">
                    <span className="font-bold">Dosen Pembimbing:</span> {pokja.dpl_id ? `${pokja.dpl_id.nama_lengkap} (${pokja.dpl_id.nomor_hp || 'Belum ada kontak'})` : 'Belum ditentukan'}
                  </p>
                  <p className="text-slate-600 dark:text-slate-400">
                    <span className="font-bold">Mentor Instansi:</span> {pokja.mentor_id ? `${pokja.mentor_id.nama_lengkap} (${pokja.mentor_id.nomor_hp || 'Belum ada kontak'})` : 'Belum ditentukan'}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {isKetua && ['draft', 'menunggu_persetujuan_admin'].includes(pokja.status_pokja) && (
                  <>
                    {pokja.anggota?.filter(a => a.status_undangan === 'bergabung' && a.user_id?._id !== pokja.ketua_id?._id).length > 0 && (
                      <button 
                        onClick={() => setShowTransferModal(true)}
                        className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-amber-700 hover:text-amber-800 bg-amber-50 hover:bg-amber-100 dark:bg-amber-950/40 dark:text-amber-300 dark:hover:bg-amber-900/60 rounded-xl transition-all border border-amber-200 dark:border-amber-800 shadow-sm"
                        title="Alihkan Jabatan Ketua ke Anggota Lain"
                      >
                        <Crown className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                        <span>Alihkan Ketua</span>
                      </button>
                    )}
                    <button 
                      onClick={() => setShowDeleteModal(true)}
                      className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-rose-600 hover:text-rose-700 bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/40 dark:text-rose-300 dark:hover:bg-rose-900/60 rounded-xl transition-all border border-rose-200 dark:border-rose-800 shadow-sm"
                      title="Batalkan / Bubarkan Kelompok"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Bubarkan Kelompok</span>
                    </button>
                  </>
                )}

                {!isKetua && ['draft', 'menunggu_persetujuan_admin'].includes(pokja.status_pokja) && (
                  <button 
                    onClick={() => setShowLeaveModal(true)}
                    className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-rose-600 hover:text-rose-700 bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/40 dark:text-rose-300 dark:hover:bg-rose-900/60 rounded-xl transition-all border border-rose-200 dark:border-rose-800 shadow-sm"
                    title="Keluar dari Kelompok Ini"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>Keluar dari Kelompok</span>
                  </button>
                )}
              </div>
            </div>
          </div>

          {myStatus === 'menunggu' && (
            <div className="bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60 p-4 rounded-2xl flex items-center justify-between">
              <div>
                <h4 className="font-bold text-amber-800 dark:text-amber-200">Undangan Bergabung</h4>
                <p className="text-sm text-amber-700 dark:text-amber-300">Anda diundang untuk bergabung di kelompok ini.</p>
              </div>
              <div className="flex gap-2">
                <button onClick={() => handleRespondInvite('ditolak')} className="px-4 py-2 text-amber-600 dark:text-amber-400 font-bold bg-white dark:bg-slate-800 border border-amber-200 dark:border-amber-800 rounded-lg hover:bg-amber-50 dark:hover:bg-slate-700">Tolak</button>
                <button onClick={() => handleRespondInvite('bergabung')} className="px-4 py-2 bg-amber-600 text-white font-bold rounded-lg shadow">Terima Undangan</button>
              </div>
            </div>
          )}

          {/* Proker Status Alert Banner */}
          {['disetujui_admin', 'berjalan'].includes(pokja.status_pokja) && (
            <>
              {/* 1. Belum Ada Proker Sama Sekali */}
              {prokerList.length === 0 && (
                <div className="p-5 bg-amber-50/90 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 rounded-3xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-sm animate-in fade-in duration-300">
                  <div className="flex items-start gap-3.5">
                    <div className="w-10 h-10 rounded-2xl bg-amber-100 dark:bg-amber-900/60 text-amber-700 dark:text-amber-400 flex items-center justify-center shrink-0 shadow-inner">
                      <AlertTriangle className="w-5 h-5" />
                    </div>
                    <div>
                      <h4 className="font-bold text-amber-900 dark:text-amber-200 text-sm sm:text-base flex items-center gap-2">
                        Perhatian: Program Kerja Belum Dirancang!
                        <span className="text-[10px] uppercase font-black px-2 py-0.5 rounded-full bg-amber-200/80 dark:bg-amber-900 text-amber-800 dark:text-amber-300">
                          Penting
                        </span>
                      </h4>
                      <p className="text-xs sm:text-sm text-amber-800/90 dark:text-amber-300/90 mt-1 leading-relaxed">
                        {isKetua 
                          ? "Status Pokja Anda sudah aktif/berjalan. Sebagai Ketua, Anda wajib segera merancang Program Kerja (minimal 1 Proker Utama dan Proker Pendukung) agar dapat direview dan disetujui DPL."
                          : "Status Pokja sudah aktif/berjalan, namun Ketua Pokja belum merancang Program Kerja. Koordinasikan segera bersama Ketua agar Proker dapat diajukan ke DPL."}
                      </p>
                    </div>
                  </div>
                  {isKetua && (
                    <button 
                      onClick={() => router.push('/mahasiswa/proker')}
                      className="px-5 py-2.5 bg-amber-500 hover:bg-amber-600 text-white font-bold rounded-2xl shadow-sm text-xs flex items-center gap-2 shrink-0 transition-all hover:scale-[1.02] whitespace-nowrap w-full sm:w-auto justify-center"
                    >
                      <Plus className="w-4 h-4" /> Rancang Proker Sekarang
                    </button>
                  )}
                </div>
              )}

              {/* 2. Ada Proker Revisi dari DPL */}
              {prokerList.length > 0 && prokerList.some(p => p.status === 'revisi') && (
                <div className="p-5 bg-rose-50/90 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 rounded-3xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-sm animate-in fade-in duration-300">
                  <div className="flex items-start gap-3.5">
                    <div className="w-10 h-10 rounded-2xl bg-rose-100 dark:bg-rose-900/60 text-rose-700 dark:text-rose-400 flex items-center justify-center shrink-0 shadow-inner">
                      <AlertTriangle className="w-5 h-5" />
                    </div>
                    <div>
                      <h4 className="font-bold text-rose-900 dark:text-rose-200 text-sm sm:text-base">
                        Catatan Revisi Program Kerja dari DPL
                      </h4>
                      <p className="text-xs sm:text-sm text-rose-800/90 dark:text-rose-300/90 mt-1 leading-relaxed">
                        Dosen Pembimbing Lapangan memberikan catatan revisi pada usulan Proker Anda. Silakan tinjau dan perbaiki di menu Program Kerja.
                      </p>
                    </div>
                  </div>
                  <button 
                    onClick={() => router.push('/mahasiswa/proker')}
                    className="px-5 py-2.5 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-2xl shadow-sm text-xs flex items-center gap-2 shrink-0 transition-all hover:scale-[1.02] whitespace-nowrap w-full sm:w-auto justify-center"
                  >
                    Periksa Revisi Proker
                  </button>
                </div>
              )}

              {/* 3. Proker Diajukan, Menunggu Approval DPL */}
              {prokerList.length > 0 && !prokerList.some(p => p.status === 'revisi') && prokerList.some(p => p.status === 'usulan') && (
                <div className="p-5 bg-blue-50/90 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800 rounded-3xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-sm animate-in fade-in duration-300">
                  <div className="flex items-start gap-3.5">
                    <div className="w-10 h-10 rounded-2xl bg-blue-100 dark:bg-blue-900/60 text-blue-700 dark:text-blue-400 flex items-center justify-center shrink-0 shadow-inner">
                      <Clock className="w-5 h-5" />
                    </div>
                    <div>
                      <h4 className="font-bold text-blue-900 dark:text-blue-200 text-sm sm:text-base flex items-center gap-2">
                        Program Kerja Sedang Direview DPL
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-200/80 dark:bg-blue-900 text-blue-800 dark:text-blue-300">
                          {prokerList.filter(p => p.status === 'usulan').length} Usulan
                        </span>
                      </h4>
                      <p className="text-xs sm:text-sm text-blue-800/90 dark:text-blue-300/90 mt-1 leading-relaxed">
                        Usulan Program Kerja kelompok sedang menunggu evaluasi dan persetujuan dari DPL ({pokja.dpl_id?.nama_lengkap || 'Dosen Pembimbing'}). Selama menunggu, Anda tetap dapat mencatat kegiatan koordinasi awal di menu Logbook Personal.
                      </p>
                    </div>
                  </div>
                  <button 
                    onClick={() => router.push('/mahasiswa/proker')}
                    className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-2xl shadow-sm text-xs flex items-center gap-2 shrink-0 transition-all hover:scale-[1.02] whitespace-nowrap w-full sm:w-auto justify-center"
                  >
                    Lihat Usulan Proker
                  </button>
                </div>
              )}

              {/* 4. Pengajuan Pembatalan Proker */}
              {prokerList.some(p => p.status === 'pengajuan_batal') && (
                <div className="p-5 bg-rose-50/90 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800 rounded-3xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-sm">
                  <div className="flex items-start gap-3.5">
                    <div className="w-10 h-10 rounded-2xl bg-rose-100 dark:bg-rose-900/60 text-rose-700 dark:text-rose-400 flex items-center justify-center shrink-0">
                      <Clock className="w-5 h-5" />
                    </div>
                    <div>
                      <h4 className="font-bold text-rose-900 dark:text-rose-200 text-sm sm:text-base">
                        Pengajuan Pembatalan Proker Menunggu Persetujuan DPL
                      </h4>
                      <p className="text-xs sm:text-sm text-rose-800/90 dark:text-rose-300/90 mt-1">
                        Terdapat {prokerList.filter(p => p.status === 'pengajuan_batal').length} pengajuan pembatalan proker yang sedang ditinjau oleh DPL.
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={() => router.push('/mahasiswa/proker')}
                    className="px-5 py-2.5 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-2xl shadow-sm text-xs shrink-0 whitespace-nowrap w-full sm:w-auto"
                  >
                    Pantau Proker
                  </button>
                </div>
              )}
            </>
          )}

          {/* 2-Column Split for Biodata & Proker */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            
            {/* Left Column: Biodata Lokasi Mitra */}
            <div className="space-y-4">
              <h3 className="font-bold text-slate-700 dark:text-slate-300">Lokasi Mitra KKL Plus</h3>
              
              {!pokja.mitra_id ? (
                <div className="p-6 bg-white/20 dark:bg-slate-900/20 rounded-2xl border border-slate-200 border-dashed text-center h-full flex flex-col justify-center">
                  <p className="text-slate-500 mb-4">Lokasi instansi belum dipilih.</p>
                  {isKetua && (
                    <div className="flex flex-col items-center gap-2">
                      <button 
                        onClick={() => router.push('/mahasiswa/pengajuan')} 
                        disabled={pokja.anggota?.filter(a => a.status_undangan === 'bergabung').length < 2}
                        className={`px-6 py-2 font-bold rounded-xl shadow-sm mx-auto transition-colors ${
                          pokja.anggota?.filter(a => a.status_undangan === 'bergabung').length >= 2 
                            ? "bg-teal-600 text-white hover:bg-teal-700" 
                            : "bg-slate-300 text-slate-500 cursor-not-allowed"
                        }`}
                      >
                        Pilih Lokasi Mitra
                      </button>
                      {pokja.anggota?.filter(a => a.status_undangan === 'bergabung').length < 2 && (
                        <p className="text-xs text-amber-600 font-medium max-w-[280px] mx-auto leading-tight mt-2">
                          * Kelompok harus memiliki minimal 2 anggota (selain ketua) untuk dapat mengajukan lokasi.
                        </p>
                      )}
                    </div>
                  )}
                </div>
              ) : (
                <div className="flex flex-col p-5 bg-white/40 dark:bg-slate-800/40 backdrop-blur-xl rounded-2xl border border-slate-100 dark:border-slate-700 h-full">
                  <div className="flex items-center gap-4 mb-4">
                    <div className="w-12 h-12 bg-white dark:bg-slate-800 rounded-xl shadow-sm flex items-center justify-center text-2xl shrink-0 text-blue-900 dark:text-blue-300"><Building className="w-5 h-5 inline-block -mt-0.5" /></div>
                    <div className="flex-1">
                      <h4 className="font-bold text-blue-950 dark:text-white flex items-center gap-2">
                        {pokja.mitra_id.nama_instansi}
                        {pokja.mitra_id.is_lengkap ? (
                          <span className="px-2 py-0.5 bg-teal-100 text-teal-700 text-[10px] uppercase font-black tracking-wider rounded-md">Profil Lengkap</span>
                        ) : (
                          <span className="px-2 py-0.5 bg-amber-100 text-amber-700 text-[10px] uppercase font-black tracking-wider rounded-md">Belum Lengkap</span>
                        )}
                      </h4>
                      <p className="text-sm text-slate-500">{pokja.mitra_id.kategori}</p>
                    </div>
                  </div>
                  
                  {isKetua && !pokja.mitra_id.is_lengkap ? (
                    ['disetujui_admin', 'berjalan', 'selesai'].includes(pokja.status_pokja) ? (
                      <div className="mt-auto p-4 bg-teal-50 dark:bg-teal-950/40 border border-teal-100 dark:border-teal-800/60 rounded-xl flex flex-col gap-3">
                        <div>
                          <h5 className="font-bold text-teal-900 dark:text-teal-200 text-sm">Lengkapi Profil Mitra</h5>
                          <p className="text-xs text-teal-700 dark:text-teal-300 mt-1">Anda wajib melengkapi detail lokasi instansi untuk memulai KKL Plus.</p>
                        </div>
                        <button 
                          onClick={() => {
                            setMitraProfileForm({
                              alamat_lengkap: pokja.mitra_id.alamat_lengkap || "",
                              desa_kelurahan: pokja.mitra_id.desa_kelurahan || "",
                              kecamatan: pokja.mitra_id.kecamatan || "",
                              kabupaten_kota: pokja.mitra_id.kabupaten_kota || "",
                              titik_koordinat: pokja.mitra_id.titik_koordinat || "",
                              link_maps: pokja.mitra_id.link_maps || "",
                              nama_pimpinan: pokja.mitra_id.nama_pimpinan || "",
                              kontak_mitra: pokja.mitra_id.kontak_mitra || "",
                              status_kerjasama: pokja.mitra_id.status_kerjasama || "Belum Ada",
                              kuota_maksimal: pokja.mitra_id.kuota_maksimal || 5,
                              fasilitas_khusus: pokja.mitra_id.fasilitas_khusus || ""
                            });
                            setShowMitraProfileModal(true);
                          }} 
                          className="w-full px-4 py-2 bg-amber-500 hover:bg-amber-600 text-white font-bold rounded-lg text-sm shadow-sm transition-colors text-center"
                        >
                          Lengkapi Sekarang
                        </button>
                      </div>
                    ) : (
                      <div className="mt-auto p-4 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60 rounded-xl flex flex-col gap-2">
                        <h5 className="font-bold text-amber-700 dark:text-amber-200 text-sm">Menunggu Persetujuan Admin</h5>
                        <p className="text-xs text-amber-600 dark:text-amber-300">Anda dapat melengkapi profil lokasi instansi KKL Plus ini setelah pengajuan disetujui oleh Admin.</p>
                      </div>
                    )
                  ) : (
                    <div className="mt-2 text-sm text-slate-600 dark:text-slate-400 flex flex-col h-full">
                      <div className="space-y-3 mb-4">
                        <div className="flex gap-2 items-start">
                          <MapPin className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                          <p>
                            {pokja.mitra_id.alamat_lengkap}, Desa {pokja.mitra_id.desa_kelurahan || '—'}, Kec. {pokja.mitra_id.kecamatan}, {pokja.mitra_id.kabupaten_kota}
                            {pokja.mitra_id.link_maps && (
                              <a href={pokja.mitra_id.link_maps.startsWith('http') ? pokja.mitra_id.link_maps : `https://${pokja.mitra_id.link_maps}`} target="_blank" className="text-teal-600 hover:underline ml-1">(Buka Maps)</a>
                            )}
                          </p>
                        </div>
                        <div className="flex gap-2 items-start">
                          <User className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                          <p>Pimpinan: <strong>{pokja.mitra_id.nama_pimpinan}</strong> ({pokja.mitra_id.kontak_mitra})</p>
                        </div>
                        <div className="flex gap-2 items-start">
                          <Handshake className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                          <p>Status: <strong>{pokja.mitra_id.status_kerjasama}</strong></p>
                        </div>
                        {pokja.mitra_id.fasilitas_khusus && (
                          <div className="flex gap-2 items-start">
                            <CheckCircle2 className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                            <p>Fasilitas: <strong>{pokja.mitra_id.fasilitas_khusus}</strong></p>
                          </div>
                        )}
                      </div>
                      {isKetua && (
                        <button 
                          onClick={() => {
                            setMitraProfileForm({
                              alamat_lengkap: pokja.mitra_id.alamat_lengkap || "",
                              desa_kelurahan: pokja.mitra_id.desa_kelurahan || "",
                              kecamatan: pokja.mitra_id.kecamatan || "",
                              kabupaten_kota: pokja.mitra_id.kabupaten_kota || "",
                              titik_koordinat: pokja.mitra_id.titik_koordinat || "",
                              link_maps: pokja.mitra_id.link_maps || "",
                              nama_pimpinan: pokja.mitra_id.nama_pimpinan || "",
                              kontak_mitra: pokja.mitra_id.kontak_mitra || "",
                              status_kerjasama: pokja.mitra_id.status_kerjasama || "Belum Ada",
                              kuota_maksimal: pokja.mitra_id.kuota_maksimal || 5,
                              fasilitas_khusus: pokja.mitra_id.fasilitas_khusus || ""
                            });
                            setShowMitraProfileModal(true);
                          }}
                          className="w-full mt-auto px-4 py-2 text-xs bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-bold rounded-lg shadow-sm border border-slate-200 dark:border-slate-600 transition-colors"
                        >
                          Edit Profil
                        </button>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Right Column: Proker */}
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <h3 className="font-bold text-slate-700 dark:text-slate-300">Program Kerja</h3>
                {prokerList.filter(p => p.status !== 'dibatalkan').length > 0 && prokerList.filter(p => p.status !== 'dibatalkan').every(p => p.status === 'disetujui_dpl' || p.status === 'selesai') && (
                  <span className="text-[10px] font-bold text-teal-600 dark:text-teal-400 bg-teal-50 dark:bg-teal-900/30 px-2 py-0.5 rounded-md border border-teal-200 dark:border-teal-800/50">
                    ✓ Disetujui DPL
                  </span>
                )}
              </div>
              
              {['berjalan', 'selesai'].includes(pokja.status_pokja) ? (
                <div className="flex flex-col gap-4">
                  {/* Ketua dapat merancang / menambah / mengelola Proker kapan saja */}
                  {((pokja.ketua_id?._id && String(pokja.ketua_id._id) === String(session?.user?.id)) || (typeof pokja.ketua_id === 'string' && pokja.ketua_id === session?.user?.id)) ? (
                    <button onClick={() => router.push('/mahasiswa/proker')} className="w-full py-3 bg-amber-500 hover:bg-amber-600 text-white font-bold rounded-xl shadow-sm shadow-amber-200 text-center flex items-center justify-center gap-2 transition-all hover:scale-[1.01]">
                      <Plus className="w-4 h-4" /> Kelola / Tambah Proker
                    </button>
                  ) : (
                    <button onClick={() => router.push('/mahasiswa/proker')} className="w-full py-3 bg-teal-600 hover:bg-teal-700 text-white font-bold rounded-xl shadow-sm text-center flex items-center justify-center gap-2 transition-all hover:scale-[1.01]">
                      <ClipboardList className="w-4 h-4" /> Lihat Program Kerja
                    </button>
                  )}
                  
                  {/* Proker List */}
                  <div className="space-y-3 mt-1">
                    {prokerList.length > 0 ? (
                      prokerList.slice(0, 3).map((p, idx) => (
                        <div key={idx} className={`p-3 bg-white/50 dark:bg-slate-800/50 backdrop-blur-xl border border-slate-100 dark:border-slate-700 rounded-xl flex flex-col gap-1 shadow-sm ${p.status === 'dibatalkan' ? 'opacity-60' : ''}`}>
                          <h5 className={`font-bold text-sm truncate ${p.status === 'dibatalkan' ? 'line-through text-slate-400' : 'text-slate-800 dark:text-slate-200'}`}>{p.judul_proker}</h5>
                          <div className="flex justify-between items-center text-xs mt-1">
                            <span className="text-slate-500 bg-slate-100 dark:bg-slate-700 dark:text-slate-300 px-2 py-0.5 rounded-md truncate max-w-[60%]">{p.jenis_proker}</span>
                            <span className={`font-bold ${p.status === 'dibatalkan' ? 'text-rose-500' : p.status_pelaksanaan === 'Selesai' ? 'text-teal-600' : ['Berjalan', 'Sedang Berjalan'].includes(p.status_pelaksanaan) ? 'text-amber-600' : 'text-slate-400'}`}>
                              {p.status === 'dibatalkan' ? 'Dibatalkan' : (p.status_pelaksanaan === 'Berjalan' ? 'Sedang Berjalan' : p.status_pelaksanaan)}
                            </span>
                          </div>
                        </div>
                      ))
                    ) : (
                      <div className="p-4 text-center text-sm text-slate-500 bg-slate-50 dark:bg-slate-900 rounded-xl border border-dashed">
                        Belum ada Program Kerja.
                      </div>
                    )}
                    {prokerList.length > 3 && (
                      <button onClick={() => router.push('/mahasiswa/proker')} className="w-full py-2 text-xs font-bold text-teal-600 text-center hover:underline">
                        Lihat Semua ({prokerList.length}) Proker
                      </button>
                    )}
                  </div>
                </div>
              ) : (
                <div className="p-6 bg-slate-50 dark:bg-slate-900/50 rounded-2xl border border-slate-200 border-dashed text-center h-[200px] flex items-center justify-center">
                  <p className="text-slate-500 text-sm">Rancang Proker tersedia saat status <br/>POKJA sudah Berjalan.</p>
                </div>
              )}
            </div>

          </div>
        </div>

        {/* Sidebar Panel (Anggota) */}
        <div className="space-y-6">
          <div className="bg-white/40 dark:bg-slate-800/40 backdrop-blur-xl rounded-3xl p-6 shadow-sm border border-slate-100 dark:border-slate-700">
            <div className="flex justify-between items-center mb-4">
              <h3 className="font-bold text-slate-800 dark:text-white">Anggota Kelompok</h3>
              <span className="text-xs font-bold text-slate-500">
                {pokja.anggota.filter(m => m.user_id?._id !== pokja.ketua_id?._id).length + 1} Orang (Total)
              </span>
            </div>
            
            <div className="space-y-3">
              {/* Ketua */}
              <div className={`flex items-center justify-between p-3 rounded-xl ${
                String(pokja.ketua_id?._id) === String(session?.user?.id) 
                  ? 'bg-teal-50 dark:bg-teal-900/20 text-teal-900 dark:text-teal-100'
                  : 'bg-white/20 dark:bg-slate-900/20 text-slate-700 dark:text-slate-300'
              }`}>
                <div className="flex items-center gap-3">
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold ${
                    String(pokja.ketua_id?._id) === String(session?.user?.id) 
                      ? 'bg-teal-200 text-teal-700'
                      : 'bg-slate-200 text-slate-600'
                  }`}>
                    {pokja.ketua_id?.nama_lengkap?.charAt(0) || 'K'}
                  </div>
                  <div>
                    <p className="text-sm font-bold">{pokja.ketua_id?.nama_lengkap}</p>
                    <p className={`text-[10px] uppercase font-black tracking-wider ${
                      String(pokja.ketua_id?._id) === String(session?.user?.id) ? 'text-teal-500' : 'text-slate-400'
                    }`}>Ketua</p>
                  </div>
                </div>
              </div>

              {/* Anggota */}
              {pokja.anggota.map((member, idx) => {
                if (String(member.user_id?._id) === String(pokja.ketua_id?._id)) return null; // Skip ketua
                const isCurrentUser = String(member.user_id?._id) === String(session?.user?.id);
                return (
                  <div key={idx} className={`flex items-center justify-between p-3 rounded-xl ${
                    isCurrentUser
                      ? 'bg-teal-50 dark:bg-teal-900/20 text-teal-900 dark:text-teal-100'
                      : 'bg-white/20 dark:bg-slate-900/20 text-slate-700 dark:text-slate-300'
                  }`}>
                    <div className="flex items-center gap-3 min-w-0">
                      <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold shrink-0 ${
                        isCurrentUser
                          ? 'bg-teal-200 text-teal-700'
                          : 'bg-slate-200 text-slate-600'
                      }`}>
                        {member.user_id?.nama_lengkap?.charAt(0) || 'A'}
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-bold truncate">{member.user_id?.nama_lengkap}</p>
                        <p className={`text-[10px] capitalize font-bold ${
                          isCurrentUser ? 'text-teal-500' : 'text-slate-400'
                        }`}>Status: {member.status_undangan}</p>
                      </div>
                    </div>

                    {/* Tombol Keluarkan Anggota oleh Ketua */}
                    {isKetua && ['draft', 'menunggu_persetujuan_admin'].includes(pokja.status_pokja) && (
                      <button
                        onClick={() => setKickTarget({
                          user_id: member.user_id?._id,
                          nama: member.user_id?.nama_lengkap || 'Anggota'
                        })}
                        className="p-1.5 text-rose-500 hover:text-rose-700 hover:bg-rose-100/50 dark:hover:bg-rose-900/40 rounded-lg transition-colors shrink-0 ml-2"
                        title={`Keluarkan ${member.user_id?.nama_lengkap || 'mahasiswa'} dari kelompok`}
                      >
                        <UserMinus className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>

            {isKetua && pokja.mitra_id && !['selesai'].includes(pokja.status_pokja) && (
              <button 
                onClick={() => {
                  const link = `${window.location.origin}/mahasiswa/join?invite=${pokja._id}`;
                  navigator.clipboard.writeText(link);
                  alert('Link undangan berhasil disalin!\n' + link);
                }} 
                className="w-full mt-4 py-2 border-2 border-dashed border-white/50 dark:border-slate-600 text-slate-500 font-bold rounded-xl hover:bg-slate-50 transition-colors"
              >
                🔗 Salin Link Undangan
              </button>
            )}

            {isKetua && !pokja.mitra_id && (
              <div className="mt-4 p-3 bg-amber-50 rounded-xl border border-amber-100">
                <p className="text-xs text-amber-700 text-center font-bold">
                  ⚠️ Pilih lokasi Instansi/Mitra terlebih dahulu di menu Pengajuan agar bisa membagikan link pendaftaran anggota (Kuota bergantung pada lokasi).
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Mitra Profile Modal */}
        {showMitraProfileModal && (
          <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm ">
            <div className="bg-white dark:bg-slate-800 p-6 rounded-2xl w-full max-w-4xl shadow-2xl  max-h-[95vh] overflow-y-auto">
              <div className="flex justify-between items-center mb-6">
                <h3 className="text-xl font-bold text-slate-800 dark:text-white">Lengkapi Profil Mitra</h3>
                <button onClick={() => setShowMitraProfileModal(false)} className="text-slate-500 hover:text-red-500 text-2xl font-bold">&times;</button>
              </div>
              
              <div className="bg-teal-50 border border-teal-100 rounded-xl p-4 mb-6">
                <p className="text-sm text-teal-800">
                  <strong>Penting:</strong> Data profil ini bersifat krusial untuk persetujuan Admin. Pastikan Anda mengisi alamat, kontak, dan status kerja sama dengan sebenar-benarnya sesuai hasil observasi.
                </p>
              </div>

              <form onSubmit={handleMitraProfileSubmit} className="space-y-6">
                
                {/* Bagian Alamat */}
                <div className="space-y-4">
                  <h4 className="font-bold text-slate-700 dark:text-slate-300 border-b border-slate-200 dark:border-slate-700 pb-2">Informasi Alamat</h4>
                  <div>
                    <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-2">Alamat Lengkap</label>
                    <textarea required value={mitraProfileForm.alamat_lengkap} onChange={e => setMitraProfileForm({...mitraProfileForm, alamat_lengkap: e.target.value})} rows="2" className="w-full px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-teal-500 text-sm" placeholder="Jl. Raya Contoh No. 123..."></textarea>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-2">Desa / Kelurahan</label>
                      <input required type="text" value={mitraProfileForm.desa_kelurahan || ''} onChange={e => setMitraProfileForm({...mitraProfileForm, desa_kelurahan: e.target.value})} className="w-full px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-teal-500 text-sm" placeholder="Desa..." />
                    </div>
                    <div>
                      <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-2">Kecamatan</label>
                      <input required type="text" value={mitraProfileForm.kecamatan} onChange={e => setMitraProfileForm({...mitraProfileForm, kecamatan: e.target.value})} className="w-full px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-teal-500 text-sm" placeholder="Kecamatan..." />
                    </div>
                    <div>
                      <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-2">Kabupaten / Kota</label>
                      <input required type="text" value={mitraProfileForm.kabupaten_kota} onChange={e => setMitraProfileForm({...mitraProfileForm, kabupaten_kota: e.target.value})} className="w-full px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-teal-500 text-sm" placeholder="Kabupaten/Kota..." />
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-2">Link Google Maps (Opsional)</label>
                    <div className="flex gap-2">
                      <input type="text" value={mitraProfileForm.link_maps} onChange={e => setMitraProfileForm({...mitraProfileForm, link_maps: e.target.value})} className="w-full px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-teal-500 text-sm" placeholder="https://maps.app.goo.gl/..." />
                      {mitraProfileForm.link_maps && (
                        <a href={mitraProfileForm.link_maps.startsWith('http') ? mitraProfileForm.link_maps : `https://${mitraProfileForm.link_maps}`} target="_blank" rel="noopener noreferrer" className="px-4 py-2 bg-teal-100 text-teal-700 hover:bg-teal-200 font-bold rounded-xl whitespace-nowrap flex items-center justify-center">
                          Buka Maps
                        </a>
                      )}
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-2">Titik Koordinat (Opsional)</label>
                    <input type="text" value={mitraProfileForm.titik_koordinat} onChange={e => setMitraProfileForm({...mitraProfileForm, titik_koordinat: e.target.value})} className="w-full px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-teal-500 text-sm" placeholder="-5.1333, 119.4166 (Dari Google Maps)" />
                  </div>
                </div>

                {/* Bagian Kontak */}
                <div className="space-y-4">
                  <h4 className="font-bold text-slate-700 dark:text-slate-300 border-b border-slate-200 dark:border-slate-700 pb-2">Kontak Penanggung Jawab / Pimpinan</h4>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-2">Nama Pimpinan / PIC</label>
                      <input required type="text" value={mitraProfileForm.nama_pimpinan} onChange={e => setMitraProfileForm({...mitraProfileForm, nama_pimpinan: e.target.value})} className="w-full px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-teal-500 text-sm" placeholder="Nama PIC di lokasi..." />
                    </div>
                    <div>
                      <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-2">Nomor Kontak (WhatsApp)</label>
                      <input required type="text" value={mitraProfileForm.kontak_mitra} onChange={e => setMitraProfileForm({...mitraProfileForm, kontak_mitra: e.target.value})} className="w-full px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-teal-500 text-sm" placeholder="081234567890" />
                    </div>
                  </div>
                </div>

                {/* Bagian Administrasi & Fasilitas */}
                <div className="space-y-4">
                  <h4 className="font-bold text-slate-700 dark:text-slate-300 border-b border-slate-200 dark:border-slate-700 pb-2">Administrasi & Kesepakatan</h4>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="md:col-span-1">
                      <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-2">Status Kerja Sama</label>
                      <select required value={mitraProfileForm.status_kerjasama} onChange={e => setMitraProfileForm({...mitraProfileForm, status_kerjasama: e.target.value})} className="w-full px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-teal-500 text-sm">
                        <option value="Belum Ada">Belum Ada MoU/MoA</option>
                        <option value="Proses Penjajakan (Siap MoU)">Proses Penjajakan (Siap MoU)</option>
                        <option value="Memorandum of Understanding (MoU)">Memorandum of Understanding (MoU)</option>
                        <option value="Memorandum of Agreement (MoA)">Memorandum of Agreement (MoA)</option>
                        <option value="Implementation Arrangement (IA)">Implementation Arrangement (IA)</option>
                      </select>
                    </div>
                    <div className="md:col-span-2">
                      <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-2 whitespace-nowrap">Kemampuan Penerimaan Kuota Mahasiswa KKL Plus / Semester</label>
                      <input required type="number" min="1" max="100" value={mitraProfileForm.kuota_maksimal} onChange={e => setMitraProfileForm({...mitraProfileForm, kuota_maksimal: e.target.value})} className="w-full px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-teal-500 text-sm" />
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-2">Fasilitas Khusus dari Mitra (Opsional)</label>
                    <textarea value={mitraProfileForm.fasilitas_khusus} onChange={e => setMitraProfileForm({...mitraProfileForm, fasilitas_khusus: e.target.value})} rows="2" className="w-full px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-teal-500 text-sm" placeholder="Misal: Disediakan mess / uang makan / transport lokal..."></textarea>
                  </div>
                </div>

                {/* Bagian Foto Profil Instansi */}
                <div className="space-y-4">
                  <h4 className="font-bold text-slate-700 dark:text-slate-300 border-b border-slate-200 dark:border-slate-700 pb-2">Foto Profil Instansi</h4>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="text-center">
                      <p className="font-bold text-xs mb-2">Foto Luar Bangunan / Gedung</p>
                      {pokja?.mitra_id?.foto_kantor_desa ? (
                        <img src={pokja.mitra_id.foto_kantor_desa} alt="Luar Bangunan" onError={(e) => { e.currentTarget.style.display = 'none'; }} className="w-full h-24 object-cover rounded-xl shadow-sm border border-slate-200 mb-2" />
                      ) : (
                        <div className="w-full h-24 bg-slate-100 dark:bg-slate-800 rounded-xl border border-dashed border-slate-300 flex items-center justify-center mb-2">
                          <span className="text-[10px] text-slate-400">Belum ada foto</span>
                        </div>
                      )}
                      {isKetua && (
                        <label className="cursor-pointer text-[10px] bg-teal-50 hover:bg-teal-100 text-teal-700 px-3 py-1.5 rounded-lg font-bold">
                          Upload Langsung
                          <input type="file" className="hidden" accept="image/*" onChange={(e) => handleFileUpload(e, 'foto_kantor_desa')} />
                        </label>
                      )}
                    </div>
                    <div className="text-center">
                      <p className="font-bold text-xs mb-2">Foto Dalam Kantor / Ruangan</p>
                      {pokja?.mitra_id?.foto_kantor_bumdes ? (
                        <img src={pokja.mitra_id.foto_kantor_bumdes} alt="Dalam Ruangan" onError={(e) => { e.currentTarget.style.display = 'none'; }} className="w-full h-24 object-cover rounded-xl shadow-sm border border-slate-200 mb-2" />
                      ) : (
                        <div className="w-full h-24 bg-slate-100 dark:bg-slate-800 rounded-xl border border-dashed border-slate-300 flex items-center justify-center mb-2">
                          <span className="text-[10px] text-slate-400">Belum ada foto</span>
                        </div>
                      )}
                      {isKetua && (
                        <label className="cursor-pointer text-[10px] bg-teal-50 hover:bg-teal-100 text-teal-700 px-3 py-1.5 rounded-lg font-bold">
                          Upload Langsung
                          <input type="file" className="hidden" accept="image/*" onChange={(e) => handleFileUpload(e, 'foto_kantor_bumdes')} />
                        </label>
                      )}
                    </div>
                    <div className="text-center">
                      <p className="font-bold text-xs mb-2">Logo Instansi</p>
                      {pokja?.mitra_id?.logo_mitra ? (
                        <img src={pokja.mitra_id.logo_mitra} alt="Logo" onError={(e) => { e.currentTarget.style.display = 'none'; }} className="w-full h-24 object-contain rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 mb-2 bg-white dark:bg-slate-800 p-2" />
                      ) : (
                        <div className="w-full h-24 bg-slate-100 dark:bg-slate-800 rounded-xl border border-dashed border-slate-300 flex items-center justify-center mb-2">
                          <span className="text-[10px] text-slate-400">Belum ada logo</span>
                        </div>
                      )}
                      {isKetua && (
                        <label className="cursor-pointer text-[10px] bg-teal-50 hover:bg-teal-100 text-teal-700 px-3 py-1.5 rounded-lg font-bold">
                          Upload Langsung
                          <input type="file" className="hidden" accept="image/*" onChange={(e) => handleFileUpload(e, 'logo_mitra')} />
                        </label>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex gap-3 justify-end pt-4 border-t">
                  <button type="button" onClick={() => setShowMitraProfileModal(false)} className="px-6 py-2 font-bold text-slate-500">Batal</button>
                  <button type="submit" className="px-8 py-2 bg-teal-600 hover:bg-teal-700 text-white font-bold rounded-xl shadow-lg">Simpan & Lengkapi</button>
                </div>
              </form>
            </div>
          </div>
        )}
        
      {/* Modal Edit Nama Kelompok */}
      {showEditNamaModal && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-white dark:bg-slate-800 backdrop-blur-xl rounded-3xl p-6 max-w-md w-full shadow-2xl max-h-[95vh] overflow-y-auto">
            <h3 className="text-xl font-bold text-slate-800 dark:text-white mb-4">Ganti Nama Kelompok</h3>
            <form onSubmit={handleEditNama}>
              <div className="mb-4">
                <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-2">Nama Kelompok Baru</label>
                <input 
                  type="text" 
                  required 
                  value={editNamaPokja} 
                  onChange={(e) => setEditNamaPokja(e.target.value)} 
                  placeholder="Misal: Kelompok 1 - ITB"
                  className="w-full px-4 py-3 rounded-xl border border-white/60 dark:border-slate-700 bg-white/60 dark:bg-slate-900/60 text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:ring-2 focus:ring-teal-600 focus:border-teal-600 outline-none transition-all"
                />
              </div>
              <div className="flex justify-end gap-3 mt-6">
                <button type="button" onClick={() => setShowEditNamaModal(false)} className="px-5 py-2 font-bold text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-xl transition-colors">Batal</button>
                <button type="submit" className="px-6 py-2 bg-teal-600 hover:bg-teal-700 text-white font-bold rounded-xl shadow-lg shadow-teal-600/30 transition-all">Simpan Perubahan</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Konfirmasi Pembubaran Kelompok */}
      {showDeleteModal && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white dark:bg-slate-800 backdrop-blur-xl rounded-3xl p-6 max-w-md w-full shadow-2xl border border-rose-100 dark:border-rose-900/40">
            <div className="flex items-center gap-3 text-rose-600 dark:text-rose-400 mb-4">
              <div className="w-12 h-12 rounded-2xl bg-rose-100 dark:bg-rose-950/60 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-6 h-6 text-rose-600 dark:text-rose-400" />
              </div>
              <div>
                <h3 className="text-xl font-bold text-slate-900 dark:text-white">Bubarkan Kelompok?</h3>
                <p className="text-xs text-rose-600 dark:text-rose-400 font-semibold">Tindakan ini tidak dapat dibatalkan</p>
              </div>
            </div>

            <div className="space-y-3 text-sm text-slate-600 dark:text-slate-300 mb-6">
              <p>
                Apakah Anda yakin ingin membatalkan dan membubarkan kelompok <strong className="text-slate-900 dark:text-white">&ldquo;{pokja?.nama_pokja}&rdquo;</strong>?
              </p>
              <div className="p-3 bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/50 rounded-xl text-xs text-rose-700 dark:text-rose-300 leading-relaxed">
                ⚠️ Kelompok ini akan <strong>dihapus permanen</strong>. Status Anda dan seluruh anggota (jika ada) akan dibebaskan kembali sehingga Anda dapat mendaftar atau bergabung ke kelompok lain.
              </div>
            </div>

            <div className="flex justify-end gap-3">
              <button 
                type="button" 
                disabled={isDeleting}
                onClick={() => setShowDeleteModal(false)} 
                className="px-5 py-2.5 font-bold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-xl transition-colors disabled:opacity-50"
              >
                Batal
              </button>
              <button 
                type="button" 
                disabled={isDeleting}
                onClick={handleDeletePokja}
                className="flex items-center gap-2 px-6 py-2.5 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-xl shadow-lg shadow-rose-600/30 transition-all disabled:opacity-50"
              >
                {isDeleting ? (
                  <>
                    <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    <span>Membubarkan...</span>
                  </>
                ) : (
                  <>
                    <Trash2 className="w-4 h-4" />
                    <span>Ya, Bubarkan Kelompok</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Konfirmasi Keluar dari Kelompok (Anggota Mandiri) */}
      {showLeaveModal && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white dark:bg-slate-800 rounded-3xl p-6 md:p-8 max-w-md w-full shadow-2xl border border-slate-100 dark:border-slate-700">
            <div className="flex items-center gap-4 mb-4">
              <div className="w-12 h-12 rounded-2xl bg-rose-100 dark:bg-rose-950/50 flex items-center justify-center shrink-0">
                <LogOut className="w-6 h-6 text-rose-600 dark:text-rose-400" />
              </div>
              <div>
                <h3 className="text-xl font-bold text-slate-900 dark:text-white">Keluar dari Kelompok?</h3>
                <p className="text-xs text-rose-600 dark:text-rose-400 font-semibold">Konfirmasi pembatalan keanggotaan</p>
              </div>
            </div>

            <div className="space-y-3 text-sm text-slate-600 dark:text-slate-300 mb-6">
              <p>
                Apakah Anda yakin ingin keluar dari kelompok <strong className="text-slate-900 dark:text-white">&ldquo;{pokja?.nama_pokja}&rdquo;</strong>?
              </p>
              <div className="p-3 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/50 rounded-xl text-xs text-amber-800 dark:text-amber-300 leading-relaxed">
                ℹ️ Setelah keluar, Anda akan dapat bergabung ke kelompok lain menggunakan tautan undangan baru atau membuat kelompok sendiri.
              </div>
            </div>

            <div className="flex justify-end gap-3">
              <button 
                type="button" 
                disabled={isLeaving}
                onClick={() => setShowLeaveModal(false)} 
                className="px-5 py-2.5 font-bold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-xl transition-colors disabled:opacity-50"
              >
                Batal
              </button>
              <button 
                type="button" 
                disabled={isLeaving}
                onClick={handleLeavePokja}
                className="flex items-center gap-2 px-6 py-2.5 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-xl shadow-lg shadow-rose-600/30 transition-all disabled:opacity-50"
              >
                {isLeaving ? (
                  <>
                    <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    <span>Memproses...</span>
                  </>
                ) : (
                  <>
                    <LogOut className="w-4 h-4" />
                    <span>Ya, Keluar Kelompok</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Konfirmasi Keluarkan Anggota (Ketua) */}
      {kickTarget && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white dark:bg-slate-800 rounded-3xl p-6 md:p-8 max-w-md w-full shadow-2xl border border-slate-100 dark:border-slate-700">
            <div className="flex items-center gap-4 mb-4">
              <div className="w-12 h-12 rounded-2xl bg-rose-100 dark:bg-rose-950/50 flex items-center justify-center shrink-0">
                <UserMinus className="w-6 h-6 text-rose-600 dark:text-rose-400" />
              </div>
              <div>
                <h3 className="text-xl font-bold text-slate-900 dark:text-white">Keluarkan Anggota?</h3>
                <p className="text-xs text-rose-600 dark:text-rose-400 font-semibold">Tindakan oleh Ketua Kelompok</p>
              </div>
            </div>

            <div className="space-y-3 text-sm text-slate-600 dark:text-slate-300 mb-6">
              <p>
                Apakah Anda yakin ingin mengeluarkan mahasiswa <strong className="text-slate-900 dark:text-white">&ldquo;{kickTarget.nama}&rdquo;</strong> dari kelompok ini?
              </p>
              <div className="p-3 bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                Mahasiswa yang dikeluarkan akan dibebaskan kembali dan dapat bergabung ke kelompok lain.
              </div>
            </div>

            <div className="flex justify-end gap-3">
              <button 
                type="button" 
                disabled={isKicking}
                onClick={() => setKickTarget(null)} 
                className="px-5 py-2.5 font-bold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-xl transition-colors disabled:opacity-50"
              >
                Batal
              </button>
              <button 
                type="button" 
                disabled={isKicking}
                onClick={handleKickMember}
                className="flex items-center gap-2 px-6 py-2.5 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-xl shadow-lg shadow-rose-600/30 transition-all disabled:opacity-50"
              >
                {isKicking ? (
                  <>
                    <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    <span>Mengeluarkan...</span>
                  </>
                ) : (
                  <>
                    <UserMinus className="w-4 h-4" />
                    <span>Ya, Keluarkan</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Alihkan Jabatan Ketua */}
      {showTransferModal && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white dark:bg-slate-800 rounded-3xl p-6 md:p-8 max-w-md w-full shadow-2xl border border-slate-100 dark:border-slate-700">
            <div className="flex items-center gap-4 mb-4">
              <div className="w-12 h-12 rounded-2xl bg-amber-100 dark:bg-amber-950/50 flex items-center justify-center shrink-0">
                <Crown className="w-6 h-6 text-amber-600 dark:text-amber-400" />
              </div>
              <div>
                <h3 className="text-xl font-bold text-slate-900 dark:text-white">Alihkan Jabatan Ketua</h3>
                <p className="text-xs text-amber-600 dark:text-amber-400 font-semibold">Pindahkan kendali kelompok</p>
              </div>
            </div>

            <div className="space-y-4 text-sm text-slate-600 dark:text-slate-300 mb-6">
              <p>
                Pilih salah satu anggota kelompok yang telah bergabung untuk dijadikan Ketua Kelompok baru:
              </p>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase mb-2">Pilih Anggota</label>
                <select 
                  value={selectedNewKetua} 
                  onChange={(e) => setSelectedNewKetua(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white font-medium focus:ring-2 focus:ring-amber-500 focus:outline-none"
                >
                  <option value="">-- Pilih Mahasiswa Calon Ketua --</option>
                  {pokja.anggota
                    .filter(a => a.status_undangan === 'bergabung' && a.user_id?._id !== pokja.ketua_id?._id)
                    .map((a) => (
                      <option key={a.user_id?._id} value={a.user_id?._id}>
                        {a.user_id?.nama_lengkap} ({a.user_id?.nim_nidn || 'NIM -'})
                      </option>
                    ))}
                </select>
              </div>

              <div className="p-3 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/50 rounded-xl text-xs text-amber-800 dark:text-amber-300 leading-relaxed">
                ⚠️ Setelah dialihkan, Anda akan menjadi <strong>anggota biasa</strong>, dan seluruh hak kendali/tanggung jawab kelompok akan berpindah ke ketua baru.
              </div>
            </div>

            <div className="flex justify-end gap-3">
              <button 
                type="button" 
                disabled={isTransferring}
                onClick={() => { setShowTransferModal(false); setSelectedNewKetua(''); }} 
                className="px-5 py-2.5 font-bold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-xl transition-colors disabled:opacity-50"
              >
                Batal
              </button>
              <button 
                type="button" 
                disabled={isTransferring || !selectedNewKetua}
                onClick={handleTransferKetua}
                className="flex items-center gap-2 px-6 py-2.5 bg-amber-600 hover:bg-amber-700 text-white font-bold rounded-xl shadow-lg shadow-amber-600/30 transition-all disabled:opacity-50"
              >
                {isTransferring ? (
                  <>
                    <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    <span>Mengalihkan...</span>
                  </>
                ) : (
                  <>
                    <ArrowRightLeft className="w-4 h-4" />
                    <span>Alihkan Sekarang</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      </div>
    </DashboardLayout>
  );
}

export default function MahasiswaDashboard() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center">Memuat...</div>}>
      <MahasiswaDashboardContent />
    </Suspense>
  );
}
