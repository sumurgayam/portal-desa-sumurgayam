(function () {
  const cfg = window.DESA_CONFIG || {};
  const identitas = cfg.identitas || cfg.identitasDesa || {};
  const endpoint = cfg.endpointBackend || {};
  const urlAppsScript = (
    endpoint.googleAppsScriptUrl ||
    "https://script.google.com/macros/s/AKfycbyjZmGgyfS0kvv5VpQ8PpppF2e5YDgIgbkhCubiVixaE_BvHHmxfjbQawt1GKLg45I/exec"
  ).trim();
  const sheetId = (
    endpoint.googleSheetId ||
    "1unCQMDFC5f9Pa15z4X_kfM3sQ6TjrVKeJCfipRu9hak"
  ).trim();
  const maksUkuranFotoMb = Number(cfg.maksUkuranFotoMb) || 2;

  const elJudul = document.getElementById("admin-judul");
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

  const namaDesa = identitas.namaResmi || identitas.namaDesa || "Desa Sumurgayam";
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

  function formatKontak(item) {
    const bagian = [];
    const hp = String(item.no_hp || item.whatsapp || "").trim();
    const email = String(item.email || "").trim();
    const pemilik = String(item.pemilik_kontak || "").trim();
    if (pemilik) bagian.push(pemilik);
    if (hp) bagian.push(`HP: ${hp}`);
    if (email) bagian.push(`Email: ${email}`);
    return bagian.length ? bagian.join(" | ") : "-";
  }

  function renderTautanFoto(urlFoto, label) {
    const url = String(urlFoto || "").trim();
    if (!url) return "-";
    return `<a href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(label || "Lihat Gambar")}</a>`;
  }

  function bacaFileKeDataUrl(fileInput, maksMb) {
    const batasMb = maksMb || maksUkuranFotoMb;
    return new Promise((resolve, reject) => {
      const file = fileInput && fileInput.files && fileInput.files[0];
      if (!file) {
        resolve(null);
        return;
      }
      if (!file.type.startsWith("image/")) {
        reject(new Error("Berkas harus berupa gambar/foto/pamflet."));
        return;
      }
      if (file.size > batasMb * 1024 * 1024) {
        reject(new Error(`Ukuran gambar maksimal ${batasMb} MB.`));
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        const hasil = String(reader.result || "");
        const base64 = hasil.includes(",") ? hasil.split(",")[1] : "";
        resolve({
          nama_file: file.name,
          tipe_mime: file.type,
          base64: base64
        });
      };
      reader.onerror = () => reject(new Error("Gagal membaca file gambar."));
      reader.readAsDataURL(file);
    });
  }

  function renderSurat(daftar) {
    if (!tbodySurat) return;
    if (!Array.isArray(daftar) || !daftar.length) {
      tbodySurat.innerHTML = '<tr><td colspan="8">Belum ada data permohonan surat.</td></tr>';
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
            <td>${escapeHtml(item.tanggal_pengajuan || item.waktu_kirim || "-")}</td>
            <td>${escapeHtml(item.nama_pemohon || "-")}</td>
            <td>${escapeHtml(nikTampil)}</td>
            <td>${escapeHtml(item.dusun || "-")}</td>
            <td>${escapeHtml(item.jenis_surat || "-")}</td>
            <td>${escapeHtml(formatKontak(item))}</td>
            <td>${escapeHtml(item.status || "Menunggu Verifikasi")}</td>
          </tr>
        `;
      })
      .join("");
  }

  function renderUmkm(daftar) {
    if (!tbodyUmkm) return;
    if (!Array.isArray(daftar) || !daftar.length) {
      tbodyUmkm.innerHTML = '<tr><td colspan="7">Belum ada pengajuan UMKM warga.</td></tr>';
      return;
    }

    tbodyUmkm.innerHTML = daftar
      .slice()
      .reverse()
      .map((item) => {
        const kode = String(item.kode_layanan || "").trim();
        const statusTampil =
          item.status_verifikasi || (item.tampil_publik === "YA" ? "Disetujui (ACC)" : "Menunggu ACC");
        const tombolAksi = kode
          ? `
            <button type="button" class="tombol-utama" style="padding:0.35rem 0.6rem;font-size:0.8rem;" data-moderasi="umkm" data-kode="${escapeHtml(kode)}" data-keputusan="ACC">ACC</button>
            <button type="button" class="tombol-sekunder" style="padding:0.35rem 0.6rem;font-size:0.8rem;" data-moderasi="umkm" data-kode="${escapeHtml(kode)}" data-keputusan="TOLAK">Tolak</button>
          `
          : "-";
        return `
          <tr>
            <td>${escapeHtml(kode || "-")}</td>
            <td><strong>${escapeHtml(item.nama_usaha || "-")}</strong><br><small>${escapeHtml(item.deskripsi || "")}</small></td>
            <td>${escapeHtml(item.kategori || "-")} • ${escapeHtml(item.dusun || "-")}</td>
            <td>${escapeHtml(formatKontak(item))}</td>
            <td>${renderTautanFoto(item.foto_pamflet || item.url_pamflet, "Foto/Pamflet")}</td>
            <td>${escapeHtml(statusTampil)}</td>
            <td>${tombolAksi}</td>
          </tr>
        `;
      })
      .join("");
  }

  function renderMasukan(daftar) {
    if (!tbodyMasukan) return;
    if (!Array.isArray(daftar) || !daftar.length) {
      tbodyMasukan.innerHTML = '<tr><td colspan="8">Belum ada masukan warga.</td></tr>';
      return;
    }

    tbodyMasukan.innerHTML = daftar
      .slice()
      .reverse()
      .map((item) => {
        const kode = String(item.kode_layanan || "").trim();
        const tombolAksi = kode
          ? `
            <button type="button" class="tombol-utama" style="padding:0.35rem 0.6rem;font-size:0.8rem;" data-moderasi="masukan" data-kode="${escapeHtml(kode)}" data-keputusan="ACC">ACC</button>
            <button type="button" class="tombol-sekunder" style="padding:0.35rem 0.6rem;font-size:0.8rem;" data-moderasi="masukan" data-kode="${escapeHtml(kode)}" data-keputusan="TOLAK">Tolak</button>
          `
          : "-";
        return `
          <tr>
            <td>${escapeHtml(kode || "-")}</td>
            <td>${escapeHtml(item.waktu_kirim || "-")}</td>
            <td>${escapeHtml(item.nama_warga || "Warga")} (${escapeHtml(item.dusun || "-")})</td>
            <td>${escapeHtml(formatKontak(item))}</td>
            <td><strong>${escapeHtml(item.topik || "-")}</strong>: ${escapeHtml(item.isi_masukan || "-")}</td>
            <td>${renderTautanFoto(item.foto_pamflet || item.url_foto, "Lihat Foto")}</td>
            <td>${escapeHtml(item.status || "Menunggu Moderasi")}</td>
            <td>${tombolAksi}</td>
          </tr>
        `;
      })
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
      const paramToken = `&token=${encodeURIComponent(token)}`;
      const url = `${urlAppsScript}?aksi=rekap_admin${paramToken}`;
      const respon = await fetch(url);
      const hasil = await respon.json();

      if (!respon.ok || !hasil.sukses) {
        throw new Error(hasil.pesan || "Gagal memuat data rekap admin.");
      }

      const surat = hasil.permohonan_surat || hasil.surat || hasil.data_surat || [];
      const umkm = hasil.pendaftaran_umkm || hasil.umkm || hasil.data_umkm || [];
      const masukan = hasil.masukan_warga || hasil.masukan || hasil.data_masukan || [];

      perbaruiRingkasan(surat, umkm, masukan);
      renderSurat(surat);
      renderUmkm(umkm);
      renderMasukan(masukan);

      if (elStatus) {
        elStatus.textContent = "Data rekap berhasil diperbarui dari Google Apps Script.";
      }
    } catch (err) {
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

  async function kirimAksiAdmin(payload, elKotakHasil, tombol, teksAsliTombol) {
    const token = elToken ? elToken.value.trim() : "";
    if (!token) {
      if (elKotakHasil) {
        elKotakHasil.style.display = "block";
        elKotakHasil.innerHTML =
          "<h3>Token Operator Kosong</h3><p>Masukkan token operator di bagian paling atas panel sebelum menyimpan data.</p>";
      }
      return false;
    }

    if (elKotakHasil) {
      elKotakHasil.style.display = "block";
      elKotakHasil.innerHTML = "<p>Menyimpan data ke server desa...</p>";
    }
    if (tombol) {
      tombol.disabled = true;
      tombol.textContent = "Menyimpan...";
    }

    try {
      const respon = await fetch(urlAppsScript, {
        method: "POST",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify(Object.assign({ token: token }, payload))
      });
      const hasil = await respon.json();
      if (!respon.ok || !hasil.sukses) {
        throw new Error(hasil.pesan || "Server menolak permintaan admin.");
      }
      if (elKotakHasil) {
        elKotakHasil.innerHTML = `<h3>Berhasil Disimpan</h3><p>${escapeHtml(hasil.pesan || "Data berhasil diperbarui.")}</p>`;
      }
      return true;
    } catch (err) {
      if (elKotakHasil) {
        elKotakHasil.innerHTML = `<h3>Gagal Menyimpan</h3><p>${escapeHtml(err.message)}</p>`;
      }
      return false;
    } finally {
      if (tombol) {
        tombol.disabled = false;
        tombol.textContent = teksAsliTombol;
      }
    }
  }

  document.addEventListener("click", async function (e) {
    const btn = e.target.closest("[data-moderasi]");
    if (!btn) return;
    const tipe = btn.getAttribute("data-moderasi");
    const kode = btn.getAttribute("data-kode");
    const keputusan = btn.getAttribute("data-keputusan");
    const token = elToken ? elToken.value.trim() : "";

    if (!token) {
      if (elStatus) elStatus.textContent = "Masukkan token operator terlebih dahulu sebelum ACC/Tolak.";
      return;
    }

    btn.disabled = true;
    if (elStatus) elStatus.textContent = `Memproses ${keputusan} untuk ${kode}...`;

    try {
      const respon = await fetch(urlAppsScript, {
        method: "POST",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify({
          aksi: tipe === "umkm" ? "moderasi_umkm" : "moderasi_masukan",
          token: token,
          kode_layanan: kode,
          keputusan: keputusan
        })
      });
      const hasil = await respon.json();
      if (!respon.ok || !hasil.sukses) {
        throw new Error(hasil.pesan || "Gagal memperbarui status moderasi.");
      }
      if (elStatus) elStatus.textContent = hasil.pesan || "Moderasi berhasil disimpan.";
      await muatRekapAdmin();
    } catch (err) {
      if (elStatus) elStatus.textContent = `Kendala moderasi: ${err.message}`;
      btn.disabled = false;
    }
  });

  const formAdminSotk = document.getElementById("form-admin-sotk");
  if (formAdminSotk) {
    formAdminSotk.addEventListener("submit", async function (e) {
      e.preventDefault();
      const kotakHasil = document.getElementById("hasil-admin-sotk");
      try {
        const fotoObj = await bacaFileKeDataUrl(document.getElementById("admin-sotk-foto"));
        const sukses = await kirimAksiAdmin(
          {
            aksi: "simpan_sotk",
            nama: document.getElementById("admin-sotk-nama").value.trim(),
            jabatan: document.getElementById("admin-sotk-jabatan").value.trim(),
            urutan: Number(document.getElementById("admin-sotk-urutan").value) || 1,
            foto_pamflet: fotoObj,
            aktif: "YA"
          },
          kotakHasil,
          document.getElementById("btn-simpan-sotk"),
          "Simpan Data SOTK"
        );
        if (sukses) formAdminSotk.reset();
      } catch (errFile) {
        if (kotakHasil) {
          kotakHasil.style.display = "block";
          kotakHasil.innerHTML = `<h3>Lampiran Foto Tidak Valid</h3><p>${escapeHtml(errFile.message)}</p>`;
        }
      }
    });
  }

  function bacaFileGambarAdmin(inputFile, maksMb = 2) {
    return new Promise((resolve, reject) => {
      const file = inputFile && inputFile.files && inputFile.files[0];
      if (!file) {
        resolve(null);
        return;
      }
      if (!file.type.startsWith("image/")) {
        reject(new Error("Berkas harus berupa gambar atau pamflet."));
        return;
      }
      if (file.size > maksMb * 1024 * 1024) {
        reject(new Error(`Ukuran gambar maksimal ${maksMb} MB.`));
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        const hasil = String(reader.result || "");
        const base64 = hasil.includes(",") ? hasil.split(",")[1] : "";
        resolve({
          nama_file: file.name,
          tipe_mime: file.type,
          base64: base64
        });
      };
      reader.onerror = () => reject(new Error("Gagal membaca file gambar."));
      reader.readAsDataURL(file);
    });
  }

  const formAdminBerita = document.getElementById("form-admin-berita");
  const hasilAdminBerita = document.getElementById("hasil-admin-berita");
  const btnSimpanBerita = document.getElementById("btn-simpan-berita");

  if (formAdminBerita && hasilAdminBerita) {
    formAdminBerita.addEventListener("submit", async function (e) {
      e.preventDefault();
      const token = elToken ? elToken.value.trim() : "";
      if (!token) {
        hasilAdminBerita.style.display = "block";
        hasilAdminBerita.innerHTML = "<h3>Token Diperlukan</h3><p>Masukkan token operator terlebih dahulu di bagian atas.</p>";
        return;
      }

      hasilAdminBerita.style.display = "block";
      hasilAdminBerita.innerHTML = "<p>Mengunggah pamflet dan menyimpan pengumuman ke Google Sheets...</p>";
      if (btnSimpanBerita) {
        btnSimpanBerita.disabled = true;
        btnSimpanBerita.textContent = "Menyimpan...";
      }

      try {
        const filePamflet = await bacaFileGambarAdmin(document.getElementById("admin-berita-pamflet"));
        const respon = await fetch(urlAppsScript, {
          method: "POST",
          headers: { "Content-Type": "text/plain;charset=utf-8" },
          body: JSON.stringify({
            aksi: "simpan_berita",
            token: token,
            kategori: document.getElementById("admin-berita-kategori").value,
            judul: document.getElementById("admin-berita-judul").value.trim(),
            tanggal: document.getElementById("admin-berita-tanggal").value,
            status_terbit: document.getElementById("admin-berita-status").value,
            ringkasan: document.getElementById("admin-berita-ringkasan").value.trim(),
            foto_pamflet: filePamflet
          })
        });
        const hasil = await respon.json();
        if (!respon.ok || !hasil.sukses) {
          throw new Error(hasil.pesan || "Gagal menyimpan pengumuman.");
        }
        hasilAdminBerita.innerHTML = `<h3>Pengumuman Berhasil Disimpan</h3><p>${hasil.pesan || "Data dan pamflet sudah masuk ke Google Sheets."}</p>`;
        formAdminBerita.reset();
      } catch (err) {
        hasilAdminBerita.innerHTML = `<h3>Gagal Menyimpan</h3><p>${err.message}</p>`;
      } finally {
        if (btnSimpanBerita) {
          btnSimpanBerita.disabled = false;
          btnSimpanBerita.textContent = "Simpan & Terbitkan Pengumuman";
        }
      }
    });
  }

  const formAdminTransparansi = document.getElementById("form-admin-transparansi");
  if (formAdminTransparansi) {
    formAdminTransparansi.addEventListener("submit", async function (e) {
      e.preventDefault();
      const kotakHasil = document.getElementById("hasil-admin-transparansi");
      try {
        const fotoObj = await bacaFileKeDataUrl(document.getElementById("admin-anggaran-pamflet"));
        const sukses = await kirimAksiAdmin(
          {
            aksi: "simpan_transparansi",
            uraian_program: document.getElementById("admin-anggaran-program").value.trim(),
            sumber_dana: document.getElementById("admin-anggaran-sumber").value,
            pagu_anggaran: Number(document.getElementById("admin-anggaran-pagu").value) || 0,
            realisasi: Number(document.getElementById("admin-anggaran-realisasi").value) || 0,
            status_proyek: document.getElementById("admin-anggaran-status").value,
            foto_pamflet: fotoObj
          },
          kotakHasil,
          document.getElementById("btn-simpan-transparansi"),
          "Simpan Transparansi Anggaran"
        );
        if (sukses) formAdminTransparansi.reset();
      } catch (errFile) {
        if (kotakHasil) {
          kotakHasil.style.display = "block";
          kotakHasil.innerHTML = `<h3>Lampiran Pamflet Tidak Valid</h3><p>${escapeHtml(errFile.message)}</p>`;
        }
      }
    });
  }

  const formTokenAdmin = document.getElementById("form-token-admin");
  if (formTokenAdmin) {
    formTokenAdmin.addEventListener("submit", function (e) {
      e.preventDefault();
      muatRekapAdmin();
    });
  }

  if (btnMuat) {
    btnMuat.addEventListener("click", function (e) {
      e.preventDefault();
      muatRekapAdmin();
    });
  }

  if (btnHapusToken && elToken) {
    btnHapusToken.addEventListener("click", function () {
      elToken.value = "";
      if (elStatus) elStatus.textContent = "Kolom token dibersihkan.";
    });
  }
})();
