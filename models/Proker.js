import mongoose from 'mongoose';

const RiwayatPerubahanSchema = new mongoose.Schema({
  aksi: {
    type: String,
    enum: ['disetujui', 'revisi', 'diedit', 'pengajuan_batal', 'dibatalkan', 'batal_ditolak'],
    required: true
  },
  oleh: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  catatan: { type: String, default: '' },
  snapshot_sebelumnya: { type: mongoose.Schema.Types.Mixed },
  tanggal: { type: Date, default: Date.now }
}, { _id: false });

const ProkerSchema = new mongoose.Schema({
  pokja_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Pokja', required: true },
  judul_proker: { type: String, required: true },
  deskripsi: { type: String, required: true },
  target_dampak: { type: String, required: true },
  jenis_proker: { type: String, enum: ['Utama', 'Pendukung'], required: true },
  pic_id: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true }],
  tanggal_mulai: { type: Date, required: true },
  tanggal_selesai: { type: Date, required: true },
  status_pelaksanaan: {
    type: String,
    enum: ['Belum Dimulai', 'Berjalan', 'Sedang Berjalan', 'Selesai', 'Dibatalkan'],
    default: 'Belum Dimulai'
  },
  status: {
    type: String,
    enum: ['usulan', 'disetujui_dpl', 'revisi', 'selesai', 'pengajuan_batal', 'dibatalkan'],
    default: 'usulan'
  },
  pernah_disetujui: { type: Boolean, default: false },
  catatan_revisi: { type: String, default: '' },
  alasan_pembatalan: { type: String, default: '' },
  dibatalkan_pada: { type: Date },
  riwayat_perubahan: { type: [RiwayatPerubahanSchema], default: [] },
}, { timestamps: true });

// Indeks untuk pengambilan cepat daftar proker pokja & PIC
ProkerSchema.index({ pokja_id: 1, status: 1 });
ProkerSchema.index({ pic_id: 1 });

delete mongoose.models.Proker;
export default mongoose.models.Proker || mongoose.model('Proker', ProkerSchema);
