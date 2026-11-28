import { NextResponse } from 'next/server';
import dbConnect from '@/lib/db';
import Pokja from '@/models/Pokja';
import User from '@/models/User';
import Proker from '@/models/Proker';
import Logbook from '@/models/Logbook';
import { getServerSession } from "@/lib/auth";

const EVER_APPROVED_STATUSES = ['disetujui_dpl', 'selesai', 'pengajuan_batal', 'dibatalkan'];

function escapeRegex(str) {
  return String(str).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function normalizeProkerResponse(prokerDoc) {
  const plain = prokerDoc.toObject ? prokerDoc.toObject() : { ...prokerDoc };
  return {
    ...plain,
    pernah_disetujui: Boolean(plain.pernah_disetujui) || EVER_APPROVED_STATUSES.includes(plain.status),
  };
}

export async function POST(req) {
  await dbConnect();
  try {
    const session = await getServerSession();
    if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const payload = await req.json();
    const { pokja_id, judul_proker, deskripsi, target_dampak, jenis_proker, pic_id, tanggal_mulai, tanggal_selesai } = payload;

    if (!pokja_id || !judul_proker || !jenis_proker || !target_dampak || !pic_id || !tanggal_mulai || !tanggal_selesai || (Array.isArray(pic_id) && pic_id.length === 0)) {
      return NextResponse.json({ error: "Pokja ID, Judul, Jenis, Target Dampak, PIC, dan Tanggal wajib diisi" }, { status: 400 });
    }

    if (session.user.role === 'mahasiswa') {
      const pokja = await Pokja.findById(pokja_id);
      if (!pokja) return NextResponse.json({ error: "Pokja tidak ditemukan" }, { status: 404 });

      const isKetua = pokja.ketua_id.toString() === session.user.id;
      if (!isKetua) {
        return NextResponse.json({ error: "Hanya Ketua POKJA yang berhak merancang dan menambahkan Program Kerja." }, { status: 403 });
      }
    }

    if (new Date(tanggal_selesai) < new Date(tanggal_mulai)) {
      return NextResponse.json({ error: "Tanggal selesai tidak boleh lebih awal dari tanggal mulai." }, { status: 400 });
    }

    const existingProker = await Proker.findOne({
      pokja_id,
      judul_proker: { $regex: new RegExp(`^${escapeRegex(judul_proker)}$`, 'i') },
      status: { $nin: ['ditolak', 'dibatalkan'] }
    });

    if (existingProker) {
      return NextResponse.json({ error: "Judul Program Kerja sudah digunakan." }, { status: 400 });
    }

    const proker = await Proker.create({
      pokja_id,
      judul_proker: judul_proker.trim(),
      deskripsi,
      target_dampak,
      jenis_proker,
      pic_id,
      tanggal_mulai,
      tanggal_selesai,
      status_pelaksanaan: 'Belum Dimulai',
      status: 'usulan',
      pernah_disetujui: false,
      riwayat_perubahan: []
    });

    return NextResponse.json(normalizeProkerResponse(proker), { status: 201 });
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function GET(req) {
  await dbConnect();
  try {
    const { searchParams } = new URL(req.url);
    const pokjaId = searchParams.get('pokjaId');
    const dplId = searchParams.get('dplId');

    if (pokjaId) {
      const proker = await Proker.find({ pokja_id: pokjaId })
        .populate('pic_id', 'nama_lengkap')
        .populate('riwayat_perubahan.oleh', 'nama_lengkap role')
        .sort({ createdAt: -1 })
        .lean();
      return NextResponse.json(proker.map(normalizeProkerResponse));
    }

    if (dplId) {
      const pokjas = await Pokja.find({ dpl_id: dplId }).select('_id');
      const pokjaIds = pokjas.map(p => p._id);

      const prokers = await Proker.find({ pokja_id: { $in: pokjaIds } })
        .populate({
          path: 'pokja_id',
          select: 'nama_pokja ketua_id',
          populate: { path: 'ketua_id', select: 'nama_lengkap' }
        })
        .populate('pic_id', 'nama_lengkap')
        .populate('riwayat_perubahan.oleh', 'nama_lengkap role')
        .sort({ createdAt: -1 })
        .lean();
      return NextResponse.json(prokers.map(normalizeProkerResponse));
    }

    return NextResponse.json({ error: "Missing parameters" }, { status: 400 });
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function PATCH(req) {
  await dbConnect();
  try {
    const session = await getServerSession();
    if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const data = await req.json();
    const {
      id,
      aksi,
      status,
      catatan_revisi,
      catatan_perubahan,
      alasan_pembatalan,
      status_pelaksanaan,
      judul_proker,
      deskripsi,
      target_dampak,
      jenis_proker,
      pic_id,
      tanggal_mulai,
      tanggal_selesai
    } = data;

    if (!id) return NextResponse.json({ error: "ID wajib diisi" }, { status: 400 });

    const targetProker = await Proker.findById(id);
    if (!targetProker) return NextResponse.json({ error: "Proker tidak ditemukan" }, { status: 404 });

    if (session.user.role === 'mahasiswa') {
      const pokja = await Pokja.findById(targetProker.pokja_id);
      const isKetua = pokja && pokja.ketua_id.toString() === session.user.id;
      if (!isKetua) {
        return NextResponse.json({ error: "Hanya Ketua POKJA yang berhak mengubah Program Kerja." }, { status: 403 });
      }
    } else if (session.user.role === 'dpl') {
      const pokja = await Pokja.findById(targetProker.pokja_id);
      if (!pokja || pokja.dpl_id?.toString() !== session.user.id) {
        return NextResponse.json({ error: "Anda bukan DPL untuk kelompok ini." }, { status: 403 });
      }
    } else if (session.user.role !== 'admin') {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const isEverApproved = Boolean(targetProker.pernah_disetujui) || EVER_APPROVED_STATUSES.includes(targetProker.status);
    const updatePayload = {};
    const pushHistory = [];

    // 1. Pengajuan Pembatalan oleh Mahasiswa (untuk proker yang sudah disetujui)
    if (aksi === 'ajukan_batal') {
      if (targetProker.status !== 'disetujui_dpl') {
        return NextResponse.json({ error: "Hanya program kerja yang berstatus disetujui DPL yang dapat diajukan pembatalan." }, { status: 400 });
      }
      const trimmedReason = String(alasan_pembatalan || '').trim();
      if (trimmedReason.length < 5) {
        return NextResponse.json({ error: "Alasan pembatalan wajib diisi minimal 5 karakter." }, { status: 400 });
      }

      updatePayload.status = 'pengajuan_batal';
      updatePayload.pernah_disetujui = true;
      updatePayload.alasan_pembatalan = trimmedReason;
      pushHistory.push({
        aksi: 'pengajuan_batal',
        oleh: session.user.id,
        catatan: trimmedReason,
        tanggal: new Date()
      });
    }
    // 2. Persetujuan / Penolakan Pembatalan oleh DPL atau Admin
    else if (aksi === 'setujui_batal' || aksi === 'tolak_batal') {
      if (!['dpl', 'admin'].includes(session.user.role)) {
        return NextResponse.json({ error: "Hanya DPL atau Admin yang berhak memproses pengajuan pembatalan." }, { status: 403 });
      }
      if (targetProker.status !== 'pengajuan_batal') {
        return NextResponse.json({ error: "Proker ini tidak dalam status pengajuan pembatalan." }, { status: 400 });
      }

      if (aksi === 'setujui_batal') {
        updatePayload.status = 'dibatalkan';
        updatePayload.status_pelaksanaan = 'Dibatalkan';
        updatePayload.pernah_disetujui = true;
        updatePayload.dibatalkan_pada = new Date();
        pushHistory.push({
          aksi: 'dibatalkan',
          oleh: session.user.id,
          catatan: String(catatan_revisi || targetProker.alasan_pembatalan || 'Pembatalan disetujui'),
          tanggal: new Date()
        });
      } else {
        updatePayload.status = 'disetujui_dpl';
        updatePayload.catatan_revisi = String(catatan_revisi || 'Pengajuan pembatalan ditolak.');
        updatePayload.pernah_disetujui = true;
        pushHistory.push({
          aksi: 'batal_ditolak',
          oleh: session.user.id,
          catatan: updatePayload.catatan_revisi,
          tanggal: new Date()
        });
      }
    }
    // 3. Alur normal: Edit konten, Update status pelaksanaan, atau Review DPL/Admin
    else {
      const hasContentChange = Boolean(
        judul_proker || deskripsi || target_dampak || jenis_proker || pic_id || tanggal_mulai || tanggal_selesai
      );

      if (hasContentChange) {
        if (['pengajuan_batal', 'dibatalkan', 'selesai'].includes(targetProker.status)) {
          return NextResponse.json({ error: "Program kerja yang dibatalkan, dalam pengajuan batal, atau sudah selesai tidak dapat diubah." }, { status: 400 });
        }

        const checkMulai = tanggal_mulai || targetProker.tanggal_mulai;
        const checkSelesai = tanggal_selesai || targetProker.tanggal_selesai;
        if (checkMulai && checkSelesai && new Date(checkSelesai) < new Date(checkMulai)) {
          return NextResponse.json({ error: "Tanggal selesai tidak boleh lebih awal dari tanggal mulai." }, { status: 400 });
        }

        if (judul_proker && judul_proker.trim().toLowerCase() !== targetProker.judul_proker.toLowerCase()) {
          const dup = await Proker.findOne({
            _id: { $ne: id },
            pokja_id: targetProker.pokja_id,
            judul_proker: { $regex: new RegExp(`^${escapeRegex(judul_proker)}$`, 'i') },
            status: { $nin: ['ditolak', 'dibatalkan'] }
          });
          if (dup) {
            return NextResponse.json({ error: "Judul Program Kerja sudah digunakan pada proker aktif lain." }, { status: 400 });
          }
        }

        if (judul_proker) updatePayload.judul_proker = judul_proker.trim();
        if (deskripsi) updatePayload.deskripsi = deskripsi;
        if (target_dampak) updatePayload.target_dampak = target_dampak;
        if (jenis_proker) updatePayload.jenis_proker = jenis_proker;
        if (pic_id) updatePayload.pic_id = pic_id;
        if (tanggal_mulai) updatePayload.tanggal_mulai = tanggal_mulai;
        if (tanggal_selesai) updatePayload.tanggal_selesai = tanggal_selesai;

        if (session.user.role === 'mahasiswa') {
          if (targetProker.status === 'disetujui_dpl' || isEverApproved) {
            updatePayload.pernah_disetujui = true;
            updatePayload.status = 'usulan';
            pushHistory.push({
              aksi: 'diedit',
              oleh: session.user.id,
              catatan: String(catatan_perubahan || 'Perubahan rincian program kerja (menunggu persetujuan ulang DPL)'),
              snapshot_sebelumnya: {
                judul_proker: targetProker.judul_proker,
                deskripsi: targetProker.deskripsi,
                target_dampak: targetProker.target_dampak,
                jenis_proker: targetProker.jenis_proker,
                tanggal_mulai: targetProker.tanggal_mulai,
                tanggal_selesai: targetProker.tanggal_selesai
              },
              tanggal: new Date()
            });
          } else {
            updatePayload.status = 'usulan';
            if (targetProker.status === 'revisi') {
              pushHistory.push({
                aksi: 'diedit',
                oleh: session.user.id,
                catatan: 'Perbaikan usulan revisi',
                tanggal: new Date()
              });
            }
          }
        }
      }

      if (status_pelaksanaan) {
        if (targetProker.status !== 'disetujui_dpl') {
          return NextResponse.json({ error: "Status pelaksanaan hanya dapat diubah untuk proker yang aktif disetujui DPL." }, { status: 400 });
        }
        updatePayload.status_pelaksanaan = status_pelaksanaan === 'Sedang Berjalan' ? 'Berjalan' : status_pelaksanaan;
      }

      if (status && !hasContentChange) {
        if (session.user.role === 'mahasiswa') {
          if (targetProker.status === 'revisi' && status === 'usulan') {
            updatePayload.status = 'usulan';
          } else {
            return NextResponse.json({ error: "Mahasiswa tidak berhak mengubah status persetujuan secara langsung." }, { status: 403 });
          }
        } else {
          // DPL atau Admin melakukan review
          updatePayload.status = status;
          if (catatan_revisi !== undefined) updatePayload.catatan_revisi = catatan_revisi;

          if (status === 'disetujui_dpl') {
            updatePayload.pernah_disetujui = true;
            updatePayload.catatan_revisi = '';
            pushHistory.push({
              aksi: 'disetujui',
              oleh: session.user.id,
              catatan: '',
              tanggal: new Date()
            });
          } else if (status === 'revisi') {
            pushHistory.push({
              aksi: 'revisi',
              oleh: session.user.id,
              catatan: String(catatan_revisi || ''),
              tanggal: new Date()
            });
          }
        }
      } else if (catatan_revisi !== undefined && ['dpl', 'admin'].includes(session.user.role)) {
        updatePayload.catatan_revisi = catatan_revisi;
      }
    }

    const mongoUpdate = {};
    if (Object.keys(updatePayload).length > 0) mongoUpdate.$set = updatePayload;
    if (pushHistory.length > 0) mongoUpdate.$push = { riwayat_perubahan: { $each: pushHistory } };

    if (Object.keys(mongoUpdate).length === 0) {
      return NextResponse.json(normalizeProkerResponse(targetProker));
    }

    const updated = await Proker.findByIdAndUpdate(id, mongoUpdate, { new: true })
      .populate('pic_id', 'nama_lengkap')
      .populate('riwayat_perubahan.oleh', 'nama_lengkap role');

    return NextResponse.json(normalizeProkerResponse(updated));
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function DELETE(req) {
  await dbConnect();
  try {
    const session = await getServerSession();
    if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');

    if (!id) return NextResponse.json({ error: "ID wajib diisi" }, { status: 400 });

    const targetProker = await Proker.findById(id);
    if (!targetProker) return NextResponse.json({ error: "Proker tidak ditemukan" }, { status: 404 });

    if (session.user.role === 'mahasiswa') {
      const pokja = await Pokja.findById(targetProker.pokja_id);
      const isKetua = pokja && pokja.ketua_id.toString() === session.user.id;
      if (!isKetua) {
        return NextResponse.json({ error: "Hanya Ketua POKJA yang berhak menghapus Program Kerja." }, { status: 403 });
      }
    } else if (session.user.role !== 'admin') {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const isEverApproved = Boolean(targetProker.pernah_disetujui) || EVER_APPROVED_STATUSES.includes(targetProker.status);
    if (isEverApproved || !['usulan', 'revisi'].includes(targetProker.status?.toLowerCase())) {
      return NextResponse.json({ error: "Program kerja yang pernah disetujui DPL tidak dapat dihapus permanen. Gunakan fitur Ajukan Pembatalan agar histori tetap tercatat." }, { status: 400 });
    }

    const hasLogbook = await Logbook.exists({ proker_id: id });
    if (hasLogbook) {
      return NextResponse.json({ error: "Program kerja ini sudah memiliki riwayat logbook sehingga tidak dapat dihapus permanen. Gunakan fitur Batalkan." }, { status: 400 });
    }

    await Proker.findByIdAndDelete(id);
    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
