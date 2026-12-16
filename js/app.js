(function inisialisasiPortalDesa() {
  if (typeof DESA_CONFIG === "undefined") return;

  const { identitas, wilayah, tampilan = {}, endpointBackend } = DESA_CONFIG;
  const urlAppsScript = ((endpointBackend && endpointBackend.googleAppsScriptUrl) || "").trim();
  const maksUkuranFotoMb = Number(DESA_CONFIG.maksUkuranFotoMb) || 2;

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

  // Konversi otomatis tautan Google Drive (uc?export=view / file/d/...) ke thumbnail publik agar tampil stabil di <img>
  function normalisasiUrlGambar(urlMentah) {
    const url = String(urlMentah || "").trim();
    if (!url) return "";
    const cocokId =
      url.match(/[?&]id=([a-zA-Z0-9_-]+)/) ||
      url.match(/\/file\/d\/([a-zA-Z0-9_-]+)/);
    if (cocokId && url.indexOf("drive.google.com") !== -1) {
      return `https://drive.google.com/thumbnail?id=${cocokId[1]}&sz=w1200`;
    }
    return url;
  }

  function formatTanggalIndonesia(nilaiTanggal) {
    if (!nilaiTanggal) return "";
    const teks = String(nilaiTanggal).trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(teks)) return teks;
    const d = new Date(teks);
    if (isNaN(d.getTime())) return teks;
    return d.toLocaleDateString("id-ID", {
      day: "2-digit",
      month: "short",
      year: "numeric"
    });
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

  // Render banner / gambar utama jika diatur di config.js
  const wadahBanner = document.getElementById("wadah-banner-utama");
  const imgUtama = document.getElementById("gambar-utama-desa");
  const ketGambar = document.getElementById("keterangan-gambar-desa");
  const jalurGambarUtama = normalisasiUrlGambar(tampilan.gambarUtama);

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

  // Isi daftar dusun & dropdown dusun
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

  if (elFooter) {
    elFooter.textContent = `© ${identitas.tahunAnggaranAktif} ${identitas.namaResmi} — Layanan Informasi & Administrasi Desa`;
  }

  function kontakValid(hp, email) {
    const hpBersih = String(hp || "").replace(/\D/g, "");
    const emailBersih = String(email || "").trim();
    const emailCocok = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailBersih);
    const hpCocok = hpBersih.length >= 9;
    return hpCocok || emailCocok;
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

  // 1. Render Sejarah Desa di Halaman Depan
  function renderSejarahDesa(sejarah) {
    if (!sejarah) return;
    const elJudulSejarah = document.getElementById("judul-sejarah-desa");
    const elRingkasanSejarah = document.getElementById("ringkasan-sejarah-desa");
    const elTonggakSejarah = document.getElementById("daftar-tonggak-sejarah");
    if (elJudulSejarah && sejarah.judul) elJudulSejarah.textContent = sejarah.judul;
    if (elRingkasanSejarah && sejarah.ringkasan) elRingkasanSejarah.textContent = sejarah.ringkasan;
    if (elTonggakSejarah && Array.isArray(sejarah.tonggak)) {
      elTonggakSejarah.innerHTML = sejarah.tonggak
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
  renderSejarahDesa(DESA_CONFIG.sejarahDesa);

  // 2. Render SOTK (Foto, Nama, Jabatan - Baca Saja)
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
      const urlFoto =
        normalisasiUrlGambar(orang.foto || orang.url_foto) || "assets/icon-192.png";
      const kartu = document.createElement("article");
      kartu.className = "kartu-sotk";
      kartu.innerHTML = `
        <img src="${urlFoto}" alt="Foto ${orang.nama || "Aparatur Desa"}" class="foto-sotk" loading="lazy" onerror="this.onerror=null;this.src='assets/icon-192.png';" />
        <h3 class="nama-sotk">${orang.nama || "-"}</h3>
        <p class="jabatan-sotk">${orang.jabatan || "Aparatur Desa"}</p>
      `;
      wadahSotk.appendChild(kartu);
    });
  }

  ambilDataPublikSheet("sotk", contohSotk).then((res) => {
    renderSotk(res.data);
    if (statusSotk) {
      statusSotk.textContent =
        res.sumber === "google_sheets"
          ? `Menampilkan ${res.data.length} aparatur desa dari Google Sheets.`
          : "Menampilkan susunan SOTK awal dari konfigurasi portal.";
    }
  });

  // 3. Render Berita & Pengumuman (dengan Foto / Pamflet)
  const wadahBerita = document.getElementById("wadah-berita");
  const statusBerita = document.getElementById("status-berita");

  const contohBerita = [
    {
      tanggal: "2026-12-03",
      kategori: "Pengumuman",
      judul: "Pelayanan Administrasi Kependudukan & Surat Desa Sumurgayam",
      ringkasan: "Warga dapat mengajukan permohonan surat keterangan secara daring melalui portal desa sebelum datang ke balai desa.",
      foto_pamflet: "assets/banner-desa.jpg"
    }
  ];

  function renderBerita(daftar) {
    const modalPamflet = document.getElementById("modal-pamflet");
    const imgModalPamflet = document.getElementById("gambar-modal-pamflet");
    const teksModalPamflet = document.getElementById("teks-modal-pamflet");
    const btnTutupModalPamflet = document.getElementById("tutup-modal-pamflet");
    
    function bukaModalPamflet(src, judul) {
      if (!modalPamflet || !imgModalPamflet || !src) return;
      imgModalPamflet.src = src;
      imgModalPamflet.alt = judul || "Pamflet Informasi";
      if (teksModalPamflet) teksModalPamflet.textContent = judul || "";
      modalPamflet.style.display = "flex";
      modalPamflet.setAttribute("aria-hidden", "false");
    }
    
    function tutupModalPamflet() {
      if (!modalPamflet) return;
      modalPamflet.style.display = "none";
      modalPamflet.setAttribute("aria-hidden", "true");
      if (imgModalPamflet) imgModalPamflet.src = "";
    }
    
    if (btnTutupModalPamflet) {
      btnTutupModalPamflet.addEventListener("click", tutupModalPamflet);
    }
    if (modalPamflet) {
      modalPamflet.addEventListener("click", function (e) {
        if (e.target === modalPamflet) tutupModalPamflet();
      });
    }
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") tutupModalPamflet();
    });
    if (!wadahBerita) return;
    wadahBerita.innerHTML = "";
    if (!daftar.length) {
      wadahBerita.innerHTML = "<p>Belum ada berita atau pengumuman yang diterbitkan.</p>";
      return;
    }
    daftar
      .slice()
      .reverse()
      .forEach((item) => {
        const urlGambar = normalisasiUrlGambar(
          item.foto_pamflet || item.url_pamflet || item.gambar || item.foto
        );
        const artikel = document.createElement("article");
        artikel.className = "kartu-berita kartu-media";
        artikel.innerHTML = `
          ${urlGambar ? `<img src="${urlGambar}" alt="${item.judul || "Pamflet Informasi"}" class="gambar-pamflet" loading="lazy" onerror="this.style.display='none';" />` : ""}
          <div class="isi-kartu-media">
            <div class="meta-berita">
              <span class="lencana-berita">${item.kategori || "Informasi"}</span>
              <span>${formatTanggalIndonesia(item.tanggal)}</span>
            </div>
            <h3>${item.judul || "Judul Informasi Desa"}</h3>
            <p>${item.ringkasan || ""}</p>
          </div>
        `;
        wadahBerita.appendChild(artikel);
        const imgPamflet = artikel.querySelector(".gambar-pamflet");
        if (imgPamflet && urlGambar) {
          imgPamflet.addEventListener("click", function () {
            bukaModalPamflet(urlGambar, item.judul || "Pamflet Informasi");
      });
  }

    // 4. Privasi NIK & Formulir Permohonan Surat (Wajib No. HP atau Gmail)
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
      const email = (document.getElementById("input-email-surat") || {}).value
        ? document.getElementById("input-email-surat").value.trim()
        : "";
      const keperluan = document.getElementById("input-keperluan").value.trim();
      const nikTersamarkan =
        typeof samarkanNIK === "function" ? samarkanNIK(nikAsli) : "****";

      if (!kontakValid(whatsapp, email)) {
        kotakHasil.style.display = "block";
        kotakHasil.innerHTML =
          "<h3>Kontak Wajib Diisi</h3><p>Harap isi minimal <strong>Nomor HP / WhatsApp</strong> atau <strong>alamat Gmail</strong> yang aktif.</p>";
        return;
      }

      if (DESA_CONFIG.keamananPrivasi && DESA_CONFIG.keamananPrivasi.simpanNikDiLocalStorage === false) {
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
          `;
        } else {
          const respon = await fetch(urlAppsScript, {
            method: "POST",
            headers: { "Content-Type": "text/plain;charset=utf-8" },
            body: JSON.stringify({
              aksi: "simpan_surat",
              nama_pemohon: nama,
              nik_asli: nikAsli,
              dusun: dusun,
              jenis_surat: jenisSurat,
              whatsapp: whatsapp,
              email: email,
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
          `;
        }

        formSurat.reset();
        if (pratinjauNik) pratinjauNik.textContent = pesanAwalNik;
      } catch (error) {
        kotakHasil.innerHTML = `
          <h3>Pengiriman Belum Berhasil</h3>
          <p>${error.message}</p>
        `;
      } finally {
        if (tombolKirim) {
          tombolKirim.disabled = false;
          tombolKirim.textContent = "Kirim Permohonan Surat";
        }
      }
    });
  }

  // 5. Render Potensi Desa & UMKM Publik (dengan Foto / Pamflet)
  const wadahPotensi = document.getElementById("wadah-potensi");
  const statusPotensi = document.getElementById("status-potensi");

  const contohPotensi = [
    {
      nama_usaha: "Olahan Ikan Pesisir Sumurgayam",
      kategori: "UMKM",
      dusun: "Dusun Sumurgayam",
      pemilik_kontak: "Kelompok Usaha Warga",
      deskripsi: "Produk olahan hasil laut lokal yang siap dipasarkan dan dikembangkan.",
      foto_pamflet: "assets/banner-desa.jpg"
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
      const urlGambar = normalisasiUrlGambar(
        item.foto_pamflet || item.url_pamflet || item.gambar || item.foto
      );
      const kartu = document.createElement("article");
      kartu.className = "kartu-item kartu-media";
      kartu.innerHTML = `
        ${urlGambar ? `<img src="${urlGambar}" alt="${item.nama_usaha || "Pamflet UMKM"}" class="gambar-pamflet" loading="lazy" onerror="this.style.display='none';" />` : ""}
        <div class="isi-kartu-media">
          <span class="lencana-kategori">${item.kategori || "Potensi Desa"}</span>
          <h3>${item.nama_usaha || "Usaha Warga"}</h3>
          <div class="meta-item">${item.dusun || ""} ${item.pemilik_kontak ? "• " + item.pemilik_kontak : ""}</div>
          <p>${item.deskripsi || ""}</p>
        </div>
      `;
      wadahPotensi.appendChild(kartu);
    });
  }

  ambilDataPublikSheet("potensi_umkm", contohPotensi).then((res) => {
    renderPotensi(res.data);
    if (statusPotensi) {
      statusPotensi.textContent =
        res.sumber === "google_sheets"
          ? `Menampilkan ${res.data.length} UMKM & potensi terverifikasi.`
          : "Menampilkan data contoh awal.";
    }
  });

  // 6. Render Transparansi Anggaran & Kegiatan (dengan Foto / Pamflet + Tabel)
  const wadahTransparansi = document.getElementById("wadah-transparansi");
  const badanTabelAnggaran = document.getElementById("badan-tabel-anggaran");
  const statusAnggaran = document.getElementById("status-anggaran");

  const contohAnggaran = [
    {
      uraian_program: "Pembangunan & Pemeliharaan Sarana Prasarana Desa",
      sumber_dana: "Dana Desa",
      pagu_anggaran: 150000000,
      realisasi: 95000000,
      status_proyek: "Sedang Berjalan",
      foto_pamflet: "assets/banner-desa.jpg"
    }
  ];

  function renderAnggaran(daftar) {
    if (wadahTransparansi) {
      const itemBergambar = daftar.filter((b) =>
        normalisasiUrlGambar(b.foto_pamflet || b.url_pamflet || b.gambar || b.foto)
      );
      wadahTransparansi.innerHTML = itemBergambar
        .map((b) => {
          const urlGambar = normalisasiUrlGambar(
            b.foto_pamflet || b.url_pamflet || b.gambar || b.foto
          );
          return `
            <article class="kartu-media">
              <img src="${urlGambar}" alt="${b.uraian_program || "Pamflet Anggaran"}" class="gambar-pamflet" loading="lazy" onerror="this.style.display='none';" />
              <div class="isi-kartu-media">
                <span class="lencana-kategori">${b.sumber_dana || "APBDes"}</span>
                <h3>${b.uraian_program || "-"}</h3>
                <p>Pagu: ${formatRupiah(b.pagu_anggaran)} • Realisasi: ${formatRupiah(b.realisasi)}</p>
              </div>
            </article>
          `;
        })
        .join("");
    }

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

  ambilDataPublikSheet("transparansi_anggaran", contohAnggaran).then((res) => {
    renderAnggaran(res.data);
    if (statusAnggaran) {
      statusAnggaran.textContent =
        res.sumber === "google_sheets"
          ? `Menampilkan ${res.data.length} program anggaran dari Google Sheets.`
          : "Menampilkan data contoh awal.";
    }
  });

  // 7. Pergantian Tab & Pengiriman Form Masukan Warga / Pendaftaran UMKM (Foto + No. HP/Gmail Wajib)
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
    if (!kotakHasilWarga) return false;
    kotakHasilWarga.style.display = "block";
    kotakHasilWarga.innerHTML = "<p>Mengirim data dan foto ke sistem desa...</p>";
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
          <p><strong>Status:</strong> ${hasil.status || "Menunggu Moderasi / ACC"}</p>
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
          payload.aksi === "simpan_masukan" ? "Kirim Masukan Warga" : "Ajukan Pendaftaran UMKM";
      }
    }
  }

  if (formMasukan) {
    formMasukan.addEventListener("submit", async function (e) {
      e.preventDefault();
      const hp = document.getElementById("masukan-hp").value.trim();
      const email = document.getElementById("masukan-email").value.trim();

      if (!kontakValid(hp, email)) {
        if (kotakHasilWarga) {
          kotakHasilWarga.style.display = "block";
          kotakHasilWarga.innerHTML =
            "<h3>Kontak Wajib Diisi</h3><p>Harap isi minimal <strong>No. HP / WhatsApp</strong> atau <strong>alamat Gmail</strong> aktif sebelum mengirim masukan.</p>";
        }
        return;
      }

      try {
        const fotoObj = await bacaFileKeDataUrl(document.getElementById("masukan-foto"));
        const sukses = await kirimDataWarga(
          {
            aksi: "simpan_masukan",
            nama_warga: document.getElementById("masukan-nama").value.trim(),
            dusun: document.getElementById("masukan-dusun").value,
            no_hp: hp,
            email: email,
            topik: document.getElementById("masukan-topik").value,
            isi_masukan: document.getElementById("masukan-isi").value.trim(),
            foto_pamflet: fotoObj,
            status: "Menunggu Moderasi"
          },
          document.getElementById("tombol-kirim-masukan"),
          "Masukan Warga Berhasil Dikirim"
        );
        if (sukses) formMasukan.reset();
      } catch (errFile) {
        if (kotakHasilWarga) {
          kotakHasilWarga.style.display = "block";
          kotakHasilWarga.innerHTML = `<h3>Lampiran Foto Tidak Valid</h3><p>${errFile.message}</p>`;
        }
      }
    });
  }

  if (formUmkm) {
    formUmkm.addEventListener("submit", async function (e) {
      e.preventDefault();
      const hp = document.getElementById("umkm-hp").value.trim();
      const email = document.getElementById("umkm-email").value.trim();

      if (!kontakValid(hp, email)) {
        if (kotakHasilWarga) {
          kotakHasilWarga.style.display = "block";
          kotakHasilWarga.innerHTML =
            "<h3>Kontak Wajib Diisi</h3><p>Harap isi minimal <strong>No. HP / WhatsApp</strong> atau <strong>alamat Gmail</strong> aktif sebelum mendaftarkan UMKM.</p>";
        }
        return;
      }

      try {
        const fotoObj = await bacaFileKeDataUrl(document.getElementById("umkm-pamflet"));
        const sukses = await kirimDataWarga(
          {
            aksi: "daftar_umkm",
            nama_usaha: document.getElementById("umkm-nama-usaha").value.trim(),
            kategori: document.getElementById("umkm-kategori").value,
            dusun: document.getElementById("umkm-dusun").value,
            pemilik_kontak: document.getElementById("umkm-pemilik").value.trim(),
            no_hp: hp,
            email: email,
            deskripsi: document.getElementById("umkm-deskripsi").value.trim(),
            foto_pamflet: fotoObj,
            tampil_publik: "TIDAK",
            status_verifikasi: "Menunggu ACC"
          },
          document.getElementById("tombol-kirim-umkm"),
          "Pendaftaran UMKM Berhasil Diajukan"
        );
        if (sukses) formUmkm.reset();
      } catch (errFile) {
        if (kotakHasilWarga) {
          kotakHasilWarga.style.display = "block";
          kotakHasilWarga.innerHTML = `<h3>Lampiran Foto/Pamflet Tidak Valid</h3><p>${errFile.message}</p>`;
        }
      }
    });
  }
})();
