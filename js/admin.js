(function () {
  const cfg = window.DESA_CONFIG || {};
  const identitas = cfg.identitasDesa || {};
  const endpoint = cfg.endpointBackend || {};
  const urlAppsScript = (endpoint.googleAppsScriptUrl || "https://script.google.com/macros/s/AKfycbyjZmGgyfS0kvv5VpQ8PpppF2e5YDgIgbkhCubiVixaE_BvHHmxfjbQawt1GKLg45I/exec").trim();
  const sheetId = (endpoint.googleSheetId || "1unCQMDFC5f9Pa15z4X_kfM3sQ6TjrVKeJCfipRu9hak").trim();

  const elJudul = document.getElementById("admin-judul");
  const elSubjudul = document.getElementById("admin-subjudul");
  const elLinkSheet = document.getElementById("tautan-spreadsheet-admin");
  const elToken = document.getElementById("input-token-admin");
  const btnMuat = document.getElementById("tombol-muat-admin");
  const btnHapusToken = document.getElementById("tombol-bersihkan-token");
  const elStatus = document.getElementById("status-koneksi-admin");

  const elTotalSurat = document.getElementById("rekap-total-surat");
  const elMenungguSurat = document.getElementById("rekap-menunggu-surat");
  const elTotalMasukan = document.getElementById("rekap-total-masukan");
  const elTotalUmkm = document.getElementById("rekap-total-umkm");

  const tbodySurat = document.getElementById("tabel-rekap-surat");
  const tbodyUmkm = document.getElementById("tabel-rekap-umkm");
  const tbodyMasukan = document.getElementById("tabel-rekap-masukan");

  const namaDesa = identitas.namaDesa || "Desa Sumurgayam";
  if (elJudul) elJudul.textContent = `Panel Perangkat Desa — ${namaDesa}`;
  document.title = `Panel Perangkat Desa — ${namaDesa}`;

  if (elLinkSheet && sheetId) {
    elLinkSheet.href = `https://docs.google.com/spreadsheets/d/${encodeURIComponent(sheetId)}/edit`;
    elLinkSheet.style.display = "inline-block";
  }

  function escapeHtml(teks) {
    return String(teks || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function samarkanNik(nik) {
    const bersih = String(nik || "").replace(/\D/g, "");
    if (bersih.length < 8) return bersih || "-";
    return bersih.slice(0, 4) + "*".repeat(bersih.length - 8) + bersih.slice(-4);
  }

  function renderSurat(daftar) {
    if (!tbodySurat) return;
    if (!Array.isArray(daftar) || !daftar.length) {
      tbodySurat.innerHTML = '<tr><td colspan="7">Belum ada data permohonan surat.</td></tr>';
      return;
    }

    tbodySurat.innerHTML = daftar
      .slice()
      .reverse()
      .map((item) => {
        const nikTampil = item.nik_tersamarkan || samarkanNik(item.nik_asli || item.nik_arsip || "");
        return `
          <tr>
            <td>${escapeHtml(item.kode_layanan || "-")}</td>
            <td>${escapeHtml(item.waktu_kirim || "-")}</td>
            <td>${escapeHtml(item.nama_pemohon || "-")}</td>
            <td>${escapeHtml(nikTampil)}</td>
            <td>${escapeHtml(item.dusun || "-")}</td>
            <td>${escapeHtml(item.jenis_surat || "-")}</td>
            <td>${escapeHtml(item.status || "Menunggu Verifikasi")}</td>
          </tr>
        `;
      })
      .join("");
  }

  function renderUmkm(daftar) {
    if (!tbodyUmkm) return;
    if (!Array.isArray(daftar) || !daftar.length) {
      tbodyUmkm.innerHTML = '<tr><td colspan="6">Belum ada pengajuan UMKM warga.</td></tr>';
      return;
    }

    tbodyUmkm.innerHTML = daftar
      .slice()
      .reverse()
      .map((item) => {
        const statusTampil = item.status_verifikasi || (item.tampil_publik === "YA" ? "Tayang" : "Menunggu Moderasi");
        return `
          <tr>
            <td>${escapeHtml(item.kode_layanan || "-")}</td>
            <td>${escapeHtml(item.nama_usaha || "-")}</td>
            <td>${escapeHtml(item.kategori || "-")}</td>
            <td>${escapeHtml(item.dusun || "-")}</td>
            <td>${escapeHtml(item.pemilik_kontak || "-")}</td>
            <td>${escapeHtml(statusTampil)}</td>
          </tr>
        `;
      })
      .join("");
  }

  function renderMasukan(daftar) {
    if (!tbodyMasukan) return;
    if (!Array.isArray(daftar) || !daftar.length) {
      tbodyMasukan.innerHTML = '<tr><td colspan="6">Belum ada masukan warga.</td></tr>';
      return;
    }

  async function prosesModerasi(aksi, kodeLayanan, keputusan) {
  const token = elToken ? elToken.value.trim() : "";
  if (!token) {
    if (elStatus) elStatus.textContent = "Masukkan token operator terlebih dahulu.";
    return;
  }
  if (!urlAppsScript) return;

  if (elStatus) elStatus.textContent = `Memproses ${keputusan} untuk ${kodeLayanan}...`;
  const respon = await fetch(urlAppsScript, {
    method: "POST",
    headers: { "Content-Type": "text/plain;charset=utf-8" },
    body: JSON.stringify({
      aksi: aksi,
      token: token,
      kode_layanan: kodeLayanan,
      keputusan: keputusan
    })
  });
  const hasil = await respon.json();
  if (!respon.ok || !hasil.sukses) {
    throw new Error(hasil.pesan || "Gagal memperbarui moderasi.");
  }
  if (elStatus) elStatus.textContent = hasil.pesan || "Moderasi berhasil disimpan.";
  await muatRekapAdmin();
}  

   async function prosesModerasi(aksi, kodeLayanan, keputusan) {
  const token = elToken ? elToken.value.trim() : "";
  if (!token) {
    if (elStatus) elStatus.textContent = "Masukkan token operator terlebih dahulu.";
    return;
  }
  if (!urlAppsScript) return;

  if (elStatus) elStatus.textContent = `Memproses ${keputusan} untuk ${kodeLayanan}...`;
  const respon = await fetch(urlAppsScript, {
    method: "POST",
    headers: { "Content-Type": "text/plain;charset=utf-8" },
    body: JSON.stringify({
      aksi: aksi,
      token: token,
      kode_layanan: kodeLayanan,
      keputusan: keputusan
    })
  });
  const hasil = await respon.json();
  if (!respon.ok || !hasil.sukses) {
    throw new Error(hasil.pesan || "Gagal memperbarui moderasi.");
  }
  if (elStatus) elStatus.textContent = hasil.pesan || "Moderasi berhasil disimpan.";
  await muatRekapAdmin();
} 

    tbodyMasukan.innerHTML = daftar
      .slice()
      .reverse()
      .map((item) => `
        <tr>
          <td>${escapeHtml(item.kode_layanan || "-")}</td>
          <td>${escapeHtml(item.waktu_kirim || "-")}</td>
          <td>${escapeHtml(item.dusun || "-")}</td>
          <td>${escapeHtml(item.topik || "-")}</td>
          <td>${escapeHtml(item.isi_masukan || "-")}</td>
          <td>${escapeHtml(item.status || "Menunggu Verifikasi")}</td>
        </tr>
      `)
      .join("");
  }

  function perbaruiRingkasan(surat, umkm, masukan) {
    const daftarSurat = (Array.isArray(surat) ? surat : []).filter((item) =>
      Object.values(item || {}).some((val) => String(val || "").trim() !== "")
    );
    const daftarUmkm = (Array.isArray(umkm) ? umkm : []).filter((item) =>
      Object.values(item || {}).some((val) => String(val || "").trim() !== "")
    );
    const daftarMasukan = (Array.isArray(masukan) ? masukan : []).filter((item) =>
      Object.values(item || {}).some((val) => String(val || "").trim() !== "")
    );

    if (elTotalSurat) elTotalSurat.textContent = String(daftarSurat.length);
    if (elMenungguSurat) {
      const menunggu = daftarSurat.filter((s) => {
        const st = String((s && (s.status || s.Status)) || "").toLowerCase();
        return !st || st.includes("menunggu");
      }).length;
      elMenungguSurat.textContent = String(menunggu);
    }
    if (elTotalUmkm) elTotalUmkm.textContent = String(daftarUmkm.length);
    if (elTotalMasukan) elTotalMasukan.textContent = String(daftarMasukan.length);
  }

  async function muatRekapAdmin() {
    const token = elToken ? elToken.value.trim() : "";
    if (!token) {
      if (elStatus) {
        elStatus.textContent = "Masukkan token operator terlebih dahulu sebelum memuat rekap.";
      }
      perbaruiRingkasan([], [], []);
      renderSurat([]);
      renderUmkm([]);
      renderMasukan([]);
      return;
    }

    if (btnMuat) {
      btnMuat.disabled = true;
      btnMuat.textContent = "Memuat...";
    }
    if (elStatus) elStatus.textContent = "Mengambil data rekap dari Google Apps Script...";

    try {
      const paramToken = token ? `&token=${encodeURIComponent(token)}` : "";
      const url = `${urlAppsScript}?aksi=rekap_admin${paramToken}`;
      const respon = await fetch(url);
      const hasil = await respon.json();

   if (!respon.ok || !hasil.sukses) {
     throw new Error(hasil.pesan || "Gagal memuat data rekap admin.");
   }

   const surat =
    hasil.permohonan_surat || hasil.surat || hasil.data_surat || [];
  const umkm =
    hasil.pendaftaran_umkm || hasil.umkm || hasil.data_umkm || [];
  const masukan =
    hasil.masukan_warga || hasil.masukan || hasil.data_masukan || [];

   perbaruiRingkasan(surat, umkm, masukan);
   renderSurat(surat);
   renderUmkm(umkm);
   renderMasukan(masukan);

   if (elStatus) {
     elStatus.textContent = "Data rekap berhasil diperbarui dari Google Apps Script.";
   }
 } 
    catch (err) {
   perbaruiRingkasan([], [], []);
   renderSurat([]);
   renderUmkm([]);
   renderMasukan([]);
   if (elStatus) {
     elStatus.textContent = `Kendala memuat rekap: ${err.message}`;
   }
 } finally {
   if (btnMuat) {
     btnMuat.disabled = false;
     btnMuat.textContent = "Muat Rekap Data";
   }
 }
 }

  if (btnMuat) {
    btnMuat.addEventListener("click", muatRekapAdmin);
  }

  if (btnHapusToken && elToken) {
    btnHapusToken.addEventListener("click", function () {
      elToken.value = "";
      if (elStatus) elStatus.textContent = "Kolom token dibersihkan.";
    });
  }
})();
