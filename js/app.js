(function inisialisasiPortalDesa() {
  if (typeof DESA_CONFIG === "undefined") return;

  const { identitas, wilayah, tampilan = {}, endpointBackend } = DESA_CONFIG;
  const urlAppsScript = ((endpointBackend && endpointBackend.googleAppsScriptUrl) || "").trim();

  // Terapkan warna identitas jika diatur di config.js
  if (tampilan.warna) {
    const rootStyle = document.documentElement.style;
    if (tampilan.warna.biruUtama) rootStyle.setProperty("--biru-utama", tampilan.warna.biruUtama);
    if (tampilan.warna.biruGelap) rootStyle.setProperty("--biru-gelap", tampilan.warna.biruGelap);
    if (tampilan.warna.aksenEmas) rootStyle.setProperty("--aksen-emas", tampilan.warna.aksenEmas);
    if (tampilan.warna.aksenEmasLembut) rootStyle.setProperty("--aksen-emas-lembut", tampilan.warna.aksenEmasLembut);
  }

  document.title = `${identitas.judulPortal} - ${identitas.namaResmi}`;

  const elJudul = document.getElementById("judul-portal");
  const elTagline = document.getElementById("tagline-portal");
  const elLokasi = document.getElementById("lokasi-desa");
  const elStatistik = document.getElementById("wadah-statistik");
  const elDusun = document.getElementById("wadah-dusun");
  const selectDusun = document.getElementById("pilih-dusun");
  const elFooter = document.getElementById("teks-footer");

  if (elJudul) elJudul.textContent = identitas.judulPortal;
  if (elTagline) elTagline.textContent = identitas.tagline;
  if (elLokasi) {
    elLokasi.textContent = `${identitas.namaResmi}, ${identitas.kecamatan}, ${identitas.kabupaten}, ${identitas.provinsi}`;
  }

  // Render kartu statistik ringkas
  if (elStatistik && Array.isArray(tampilan.statistikRingkas)) {
    elStatistik.innerHTML = "";
    tampilan.statistikRingkas.forEach((stat) => {
      const kartu = document.createElement("article");
      kartu.className = "kartu-stat";
      kartu.innerHTML = `
        <span class="stat-label">${stat.label || ""}</span>
        <strong class="stat-nilai">${stat.nilai || ""}</strong>
        <span class="stat-catatan">${stat.catatan || ""}</span>
      `;
      elStatistik.appendChild(kartu);
    });
  }

  // Render banner / gambar utama jika file diatur di config.js
  const wadahBanner = document.getElementById("wadah-banner-utama");
  const imgUtama = document.getElementById("gambar-utama-desa");
  const ketGambar = document.getElementById("keterangan-gambar-desa");
  const jalurGambarUtama = String(tampilan.gambarUtama || "").trim();

  if (wadahBanner && imgUtama && jalurGambarUtama) {
    imgUtama.src = jalurGambarUtama;
    imgUtama.alt = tampilan.keteranganGambar || `Gambar utama ${identitas.namaResmi}`;
    if (ketGambar && tampilan.keteranganGambar) {
      ketGambar.textContent = tampilan.keteranganGambar;
    }
    wadahBanner.style.display = "block";
    imgUtama.addEventListener("error", function () {
      wadahBanner.style.display = "none";
    });
  }

  if (Array.isArray(wilayah.dusun)) {
    if (elDusun) elDusun.innerHTML = "";
    wilayah.dusun.forEach((namaDusun) => {
      if (elDusun) {
        const span = document.createElement("span");
        span.className = "lencana-dusun";
        span.textContent = namaDusun;
        elDusun.appendChild(span);
      }
      if (selectDusun) {
        const opsi = document.createElement("option");
        opsi.value = namaDusun;
        opsi.textContent = namaDusun;
        selectDusun.appendChild(opsi);
      }
    });
  }

  if (elFooter) {
    elFooter.textContent = `© ${identitas.tahunAnggaranAktif} ${identitas.namaResmi} — Layanan Informasi & Administrasi Desa`;
  }

  // Isi dropdown dusun untuk form masukan & pendaftaran UMKM
  if (Array.isArray(wilayah.dusun)) {
    ["masukan-dusun", "umkm-dusun"].forEach((idSelect) => {
      const elSelect = document.getElementById(idSelect);
      if (!elSelect) return;
      wilayah.dusun.forEach((namaDusun) => {
        const opsi = document.createElement("option");
        opsi.value = namaDusun;
        opsi.textContent = namaDusun;
        elSelect.appendChild(opsi);
      });
    });
  }

  // Render bagian SOTK
  const wadahSotk = document.getElementById("wadah-sotk");
  const statusSotk = document.getElementById("status-sotk");
  const contohSotk = Array.isArray(DESA_CONFIG.sotk) ? DESA_CONFIG.sotk : [];

  function renderSotk(daftar) {
    if (!wadahSotk) return;
    wadahSotk.innerHTML = "";
    if (!daftar.length) {
      wadahSotk.innerHTML = "<p>Data SOTK belum tersedia.</p>";
      return;
    }
    daftar.forEach((orang) => {
      const kartu = document.createElement("article");
      kartu.className = "kartu-sotk";
      kartu.innerHTML = `
        <span class="jabatan-sotk">${orang.jabatan || "Aparatur Desa"}</span>
        <strong class="nama-sotk">${orang.nama || "-"}</strong>
        <span class="bidang-sotk">${orang.bidang || ""}</span>
      `;
      wadahSotk.appendChild(kartu);
    });
  }

  ambilDataPublikSheet("sotk", contohSotk).then((res) => {
    renderSotk(res.data);
    if (statusSotk) {
      statusSotk.textContent =
        res.sumber === "google_sheets"
          ? `Menampilkan ${res.data.length} data SOTK dari Google Sheets (tab sotk).`
          : "Menampilkan susunan SOTK awal dari konfigurasi portal.";
    }
  });

  // Pergantian tab form Masukan Warga & Pendaftaran UMKM
  const tabMasukan = document.getElementById("tab-form-masukan");
  const tabUmkm = document.getElementById("tab-form-umkm");
  const formMasukan = document.getElementById("form-masukan-warga");
  const formUmkm = document.getElementById("form-daftar-umkm");
  const kotakHasilWarga = document.getElementById("hasil-aspirasi-umkm");

  if (tabMasukan && tabUmkm && formMasukan && formUmkm) {
    tabMasukan.addEventListener("click", function () {
      tabMasukan.classList.add("aktif");
      tabUmkm.classList.remove("aktif");
      formMasukan.style.display = "grid";
      formUmkm.style.display = "none";
      if (kotakHasilWarga) kotakHasilWarga.style.display = "none";
    });

    tabUmkm.addEventListener("click", function () {
      tabUmkm.classList.add("aktif");
      tabMasukan.classList.remove("aktif");
      formUmkm.style.display = "grid";
      formMasukan.style.display = "none";
      if (kotakHasilWarga) kotakHasilWarga.style.display = "none";
    });
  }

  async function kirimDataWarga(payload, tombol, judulSukses) {
    if (!kotakHasilWarga) return;
    kotakHasilWarga.style.display = "block";
    kotakHasilWarga.innerHTML = "<p>Mengirim data ke sistem desa...</p>";
    if (tombol) {
      tombol.disabled = true;
      tombol.textContent = "Mengirim...";
    }

    try {
      if (!urlAppsScript) {
        const kodeSimulasi = "WRG-" + Date.now().toString().slice(-5);
        kotakHasilWarga.innerHTML = `
          <h3>${judulSukses} (Simulasi Lokal)</h3>
          <p><strong>Kode Referensi:</strong> ${kodeSimulasi}</p>
          <p class="catatan-backend">
            Isi googleAppsScriptUrl di js/config.js agar kiriman langsung masuk ke Google Sheets dengan status menunggu moderasi.
          </p>
        `;
      } else {
        const respon = await fetch(urlAppsScript, {
          method: "POST",
          headers: { "Content-Type": "text/plain;charset=utf-8" },
          body: JSON.stringify(payload)
        });
        const hasil = await respon.json();
        if (!respon.ok || !hasil.sukses) {
          throw new Error(hasil.pesan || "Gagal menyimpan data ke server.");
        }
        kotakHasilWarga.innerHTML = `
          <h3>${judulSukses}</h3>
          <p><strong>Kode Referensi:</strong> ${hasil.kode_layanan || "TERCATAT"}</p>
          <p><strong>Status:</strong> ${hasil.status || "Menunggu Verifikasi"}</p>
          <p class="catatan-backend">Terima kasih atas partisipasi warga Desa Sumurgayam.</p>
        `;
      }
      return true;
    } catch (err) {
      kotakHasilWarga.innerHTML = `
        <h3>Pengiriman Belum Berhasil</h3>
        <p>${err.message}</p>
      `;
      return false;
    } finally {
      if (tombol) {
        tombol.disabled = false;
        tombol.textContent =
          payload.aksi === "simpan_masukan" ? "Kirim Masukan" : "Ajukan Pendaftaran UMKM";
      }
    }
  }

  if (formMasukan) {
    formMasukan.addEventListener("submit", async function (e) {
      e.preventDefault();
      const sukses = await kirimDataWarga(
        {
          aksi: "simpan_masukan",
          nama_warga: document.getElementById("masukan-nama").value.trim() || "Warga",
          dusun: document.getElementById("masukan-dusun").value,
          topik: document.getElementById("masukan-topik").value,
          isi_masukan: document.getElementById("masukan-isi").value.trim(),
          status: "Menunggu Verifikasi"
        },
        document.getElementById("tombol-kirim-masukan"),
        "Masukan Warga Berhasil Dikirim"
      );
      if (sukses) formMasukan.reset();
    });
  }

  if (formUmkm) {
    formUmkm.addEventListener("submit", async function (e) {
      e.preventDefault();
      const sukses = await kirimDataWarga(
        {
          aksi: "daftar_umkm",
          nama_usaha: document.getElementById("umkm-nama-usaha").value.trim(),
          kategori: document.getElementById("umkm-kategori").value,
          dusun: document.getElementById("umkm-dusun").value,
          pemilik_kontak: document.getElementById("umkm-pemilik").value.trim(),
          deskripsi: document.getElementById("umkm-deskripsi").value.trim(),
          tampil_publik: "TIDAK",
          status_verifikasi: "Menunggu Moderasi"
        },
        document.getElementById("tombol-kirim-umkm"),
        "Pendaftaran UMKM Berhasil Diajukan"
      );
      if (sukses) formUmkm.reset();
    });
  }

  // 1. Privasi NIK & Formulir Permohonan Surat
  const pesanAwalNik =
    "Perlindungan Privasi: NIK tidak disimpan di perangkat ini dan akan disamarkan di layar publik (contoh: 3524********0001).";

  const inputNik = document.getElementById("input-nik");
  const pratinjauNik = document.getElementById("pratinjau-nik");

  if (inputNik && pratinjauNik) {
    inputNik.addEventListener("input", function () {
      this.value = this.value.replace(/\D/g, "");
      if (this.value.length === 0) {
        pratinjauNik.textContent = pesanAwalNik;
      } else {
        const hasilSamaran =
          typeof samarkanNIK === "function" ? samarkanNIK(this.value) : "****";
        pratinjauNik.textContent = `Tampilan Privasi Publik: ${hasilSamaran} (${this.value.length}/16 digit)`;
      }
    });
  }

  const formSurat = document.getElementById("form-permohonan-surat");
  const tombolKirim = document.getElementById("tombol-kirim-surat");
  const kotakHasil = document.getElementById("hasil-permohonan");

  if (formSurat && kotakHasil) {
    formSurat.addEventListener("submit", async function (e) {
      e.preventDefault();

      const nama = document.getElementById("input-nama").value.trim();
      const nikAsli = document.getElementById("input-nik").value.trim();
      const dusun = document.getElementById("pilih-dusun").value;
      const jenisSurat = document.getElementById("pilih-jenis-surat").value;
      const whatsapp = document.getElementById("input-wa").value.trim();
      const keperluan = document.getElementById("input-keperluan").value.trim();
      const nikTersamarkan =
        typeof samarkanNIK === "function" ? samarkanNIK(nikAsli) : "****";

      if (DESA_CONFIG.keamananPrivasi.simpanNikDiLocalStorage === false) {
        localStorage.removeItem("nik_warga");
      }

      kotakHasil.style.display = "block";
      kotakHasil.innerHTML = "<p>Mengirim permohonan surat ke sistem desa...</p>";
      if (tombolKirim) {
        tombolKirim.disabled = true;
        tombolKirim.textContent = "Mengirim...";
      }

      try {
        if (!urlAppsScript) {
          const kodeSimulasi = "SMG-LOKAL-" + Date.now().toString().slice(-5);
          kotakHasil.innerHTML = `
            <h3>Permohonan Tercatat (Mode Simulasi Lokal)</h3>
            <p><strong>Kode Layanan:</strong> ${kodeSimulasi}</p>
            <p><strong>Nama Pemohon:</strong> ${nama} (${dusun})</p>
            <p><strong>NIK (Tersamarkan):</strong> ${nikTersamarkan}</p>
            <p><strong>Jenis Surat:</strong> ${jenisSurat}</p>
            <p class="catatan-backend">
              URL Google Apps Script belum diisi di js/config.js. Isi properti googleAppsScriptUrl agar data masuk ke Google Sheets.
            </p>
          `;
        } else {
          const respon = await fetch(urlAppsScript, {
            method: "POST",
            headers: {
              "Content-Type": "text/plain;charset=utf-8"
            },
            body: JSON.stringify({
              aksi: "simpan_surat",
              nama_pemohon: nama,
              nik_asli: nikAsli,
              dusun: dusun,
              jenis_surat: jenisSurat,
              whatsapp: whatsapp,
              keperluan: keperluan
            })
          });

          const hasil = await respon.json();

          if (!respon.ok || !hasil.sukses) {
            throw new Error(hasil.pesan || "Server menolak atau gagal memproses permohonan.");
          }

          kotakHasil.innerHTML = `
            <h3>Permohonan Surat Berhasil Dikirim</h3>
            <p><strong>Kode Layanan:</strong> ${hasil.kode_layanan}</p>
            <p><strong>Nama Pemohon:</strong> ${nama} (${dusun})</p>
            <p><strong>NIK (Tersamarkan):</strong> ${hasil.nik_tersamarkan || nikTersamarkan}</p>
            <p><strong>Jenis Surat:</strong> ${jenisSurat}</p>
            <p><strong>Status Awal:</strong> ${hasil.status || "Menunggu Verifikasi"}</p>
            <p class="catatan-backend">
              Simpan kode layanan Anda untuk menanyakan proses surat ke perangkat desa.
            </p>
          `;
        }

        formSurat.reset();
        if (pratinjauNik) {
          pratinjauNik.textContent = pesanAwalNik;
        }
      } catch (error) {
        kotakHasil.innerHTML = `
          <h3>Pengiriman Belum Berhasil</h3>
          <p>${error.message}</p>
          <p class="catatan-backend">
            Periksa kembali koneksi internet, URL Web App di js/config.js, serta izin akses "Anyone" saat deploy Google Apps Script.
          </p>
        `;
      } finally {
        if (tombolKirim) {
          tombolKirim.disabled = false;
          tombolKirim.textContent = "Kirim Permohonan Surat";
        }
      }
    });
  }

  // 2. Fungsi Bantu Format Rupiah & Baca Sheet Publik
  function formatRupiah(angka) {
    const nilai = Number(angka) || 0;
    return "Rp " + nilai.toLocaleString("id-ID");
  }

  async function ambilDataPublikSheet(namaSheet, dataCadangan) {
    if (!urlAppsScript) {
      return { data: dataCadangan, sumber: "contoh_lokal" };
    }
    try {
      const pemisah = urlAppsScript.indexOf("?") === -1 ? "?" : "&";
      const respon = await fetch(`${urlAppsScript}${pemisah}sheet=${encodeURIComponent(namaSheet)}`);
      const hasil = await respon.json();
      if (!respon.ok || !hasil.sukses || !Array.isArray(hasil.data)) {
        throw new Error(hasil.pesan || "Data sheet tidak valid");
      }
      return { data: hasil.data, sumber: "google_sheets" };
    } catch (err) {
      return { data: dataCadangan, sumber: "cadangan_gagal_muat", error: err.message };
    }
  }

  // 3. Render Berita & Pengumuman
  const wadahBerita = document.getElementById("wadah-berita");
  const statusBerita = document.getElementById("status-berita");

  const contohBerita = [
    {
      tanggal: "2026-12-03",
      kategori: "Pengumuman",
      judul: "Pelayanan Administrasi Kependudukan & Surat Desa Sumurgayam",
      ringkasan: "Warga dapat mengajukan permohonan surat keterangan secara daring melalui portal desa sebelum datang ke balai desa."
    },
    {
      tanggal: "2026-12-01",
      kategori: "Berita",
      judul: "Koordinasi Pembangunan & Potensi Wilayah Antar Dusun",
      ringkasan: "Pembahasan rencana kerja dan pemberdayaan warga di Dusun Sumurgayam, Dusun Padeg, dan Dusun Sumuran."
    }
  ];

  function renderBerita(daftar) {
    if (!wadahBerita) return;
    wadahBerita.innerHTML = "";
    if (!daftar.length) {
      wadahBerita.innerHTML = "<p>Belum ada berita atau pengumuman yang diterbitkan.</p>";
      return;
    }
    daftar.forEach((item) => {
      const artikel = document.createElement("article");
      artikel.className = "kartu-berita";
      artikel.innerHTML = `
        <div class="meta-berita">
          <span class="lencana-berita">${item.kategori || "Informasi"}</span>
          <span>${item.tanggal || ""}</span>
        </div>
        <h3>${item.judul || "Judul Informasi Desa"}</h3>
        <p>${item.ringkasan || ""}</p>
      `;
      wadahBerita.appendChild(artikel);
    });
  }

  ambilDataPublikSheet("berita_pengumuman", contohBerita).then((res) => {
    renderBerita(res.data);
    if (statusBerita) {
      statusBerita.textContent =
        res.sumber === "google_sheets"
          ? `Menampilkan ${res.data.length} informasi terbit dari Google Sheets (tab berita_pengumuman).`
          : "Menampilkan data contoh awal (hubungkan URL Apps Script di js/config.js untuk memuat berita live dari Google Sheets).";
    }
  });

  // 4. Render Potensi Desa & UMKM
  const wadahPotensi = document.getElementById("wadah-potensi");
  const statusPotensi = document.getElementById("status-potensi");

  const contohPotensi = [
    {
      nama_usaha: "Olahan Ikan Pesisir Sumurgayam",
      kategori: "UMKM",
      dusun: "Dusun Sumurgayam",
      pemilik_kontak: "Kelompok Usaha Warga",
      deskripsi: "Produk olahan hasil laut lokal yang siap dipasarkan dan dikembangkan."
    },
    {
      nama_usaha: "Pertanian & Hortikultura Dusun Padeg",
      kategori: "Pertanian",
      dusun: "Dusun Padeg",
      pemilik_kontak: "Kelompok Tani Desa",
      deskripsi: "Pengelolaan lahan produktif warga untuk mendukung ketahanan pangan desa."
    }
  ];

  function renderPotensi(daftar) {
    if (!wadahPotensi) return;
    wadahPotensi.innerHTML = "";
    if (!daftar.length) {
      wadahPotensi.innerHTML = "<p>Belum ada data potensi atau UMKM yang dipublikasikan.</p>";
      return;
    }
    daftar.forEach((item) => {
      const kartu = document.createElement("article");
      kartu.className = "kartu-item";
      kartu.innerHTML = `
        <span class="lencana-kategori">${item.kategori || "Potensi Desa"}</span>
        <h3>${item.nama_usaha || "Usaha Warga"}</h3>
        <div class="meta-item">${item.dusun || ""} ${item.pemilik_kontak ? "• " + item.pemilik_kontak : ""}</div>
        <p>${item.deskripsi || ""}</p>
      `;
      wadahPotensi.appendChild(kartu);
    });
  }

  ambilDataPublikSheet("potensi_umkm", contohPotensi).then((res) => {
    renderPotensi(res.data);
    if (statusPotensi) {
      statusPotensi.textContent =
        res.sumber === "google_sheets"
          ? `Menampilkan ${res.data.length} data aktif dari Google Sheets (tab potensi_umkm).`
          : "Menampilkan data contoh awal (hubungkan URL Apps Script di js/config.js untuk memuat data live dari Google Sheets).";
    }
  });

  // 5. Render Transparansi Anggaran
  const badanTabelAnggaran = document.getElementById("badan-tabel-anggaran");
  const statusAnggaran = document.getElementById("status-anggaran");

  const contohAnggaran = [
    {
      uraian_program: "Pembangunan & Pemeliharaan Sarana Prasarana Desa",
      sumber_dana: "Dana Desa",
      pagu_anggaran: 150000000,
      realisasi: 95000000,
      status_proyek: "Sedang Berjalan"
    },
    {
      uraian_program: "Operasional Pelayanan & Pemberdayaan Masyarakat",
      sumber_dana: "ADD",
      pagu_anggaran: 80000000,
      realisasi: 60000000,
      status_proyek: "Sedang Berjalan"
    }
  ];

  function renderAnggaran(daftar) {
    if (!badanTabelAnggaran) return;
    badanTabelAnggaran.innerHTML = "";
    if (!daftar.length) {
      badanTabelAnggaran.innerHTML =
        '<tr><td colspan="5">Belum ada data transparansi anggaran yang ditampilkan.</td></tr>';
      return;
    }
    daftar.forEach((baris) => {
      const tr = document.createElement("tr");
      tr.innerHTML = `
        <td><strong>${baris.uraian_program || "-"}</strong></td>
        <td>${baris.sumber_dana || "-"}</td>
        <td class="angka-kanan">${formatRupiah(baris.pagu_anggaran)}</td>
        <td class="angka-kanan">${formatRupiah(baris.realisasi)}</td>
        <td><span class="status-proyek">${baris.status_proyek || "Terjadwal"}</span></td>
      `;
      badanTabelAnggaran.appendChild(tr);
    });
  }

    function kontakValid(hp, email) {
  const hpBersih = String(hp || "").replace(/\D/g, "");
  const emailBersih = String(email || "").trim();
  const emailCocok = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailBersih);
  const hpCocok = hpBersih.length >= 9;
  return hpCocok || emailCocok;
}

function bacaFileKeDataUrl(fileInput, maksMb) {
  const batasMb = maksMb || 2;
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
        base64: base64,
        preview_url: hasil
      });
    };
    reader.onerror = () => reject(new Error("Gagal membaca file gambar."));
    reader.readAsDataURL(file);
  });
}

function renderSejarahDesa(sejarah) {
  if (!sejarah) return;
  const elJudul = document.getElementById("judul-sejarah-desa");
  const elRingkasan = document.getElementById("ringkasan-sejarah-desa");
  const elTonggak = document.getElementById("daftar-tonggak-sejarah");
  if (elJudul && sejarah.judul) elJudul.textContent = sejarah.judul;
  if (elRingkasan && sejarah.ringkasan) elRingkasan.textContent = sejarah.ringkasan;
  if (elTonggak && Array.isArray(sejarah.tonggak)) {
    elTonggak.innerHTML = sejarah.tonggak
      .map(
        (t) => `
        <article class="item-sejarah">
          <strong>${t.periode || ""}</strong>
          <p>${t.catatan || ""}</p>
        </article>
      `
      )
      .join("");
  }
}

function renderSotkLengkap(daftar) {
  const wadah = document.getElementById("wadah-sotk");
  if (!wadah || !Array.isArray(daftar)) return;
  wadah.innerHTML = daftar
    .map(
      (orang) => `
      <article class="kartu-sotk">
        <img src="${orang.foto || "assets/icon-192.png"}" alt="Foto ${orang.nama || "Aparatur"}" class="foto-sotk" />
        <h3 class="nama-sotk">${orang.nama || "-"}</h3>
        <p class="jabatan-sotk">${orang.jabatan || "-"}</p>
      </article>
    `
    )
    .join("");
}

function renderKartuDenganGambar(idWadah, daftar, ambilJudul, ambilSub, ambilGambar) {
  const wadah = document.getElementById(idWadah);
  if (!wadah || !Array.isArray(daftar)) return;
  wadah.innerHTML = daftar
    .map((item) => {
      const urlGambar = ambilGambar(item) || "assets/banner-desa.jpg";
      return `
        <article class="kartu-media">
          <img src="${urlGambar}" alt="${ambilJudul(item)}" class="gambar-pamflet" />
          <div class="isi-kartu-media">
            <h3>${ambilJudul(item)}</h3>
            <p>${ambilSub(item)}</p>
          </div>
        </article>
      `;
    })
    .join("");
}

  ambilDataPublikSheet("transparansi_anggaran", contohAnggaran).then((res) => {
    renderAnggaran(res.data);
    if (statusAnggaran) {
      statusAnggaran.textContent =
        res.sumber === "google_sheets"
          ? `Menampilkan ${res.data.length} program anggaran dari Google Sheets (tab transparansi_anggaran).`
          : "Menampilkan data contoh awal (hubungkan URL Apps Script di js/config.js untuk memuat data live dari Google Sheets).";
    }
  });
})();
