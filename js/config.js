/**
 * Konfigurasi Utama Portal & Aplikasi Desa Sumurgayam
 * Catatan Keamanan: Jangan simpan NIK warga di localStorage browser.
 */
const DESA_CONFIG = {
  identitas: {
    namaResmi: "Desa Sumurgayam",
    kecamatan: "Kecamatan Paciran",
    kabupaten: "Kabupaten Lamongan",
    provinsi: "Jawa Timur",
    judulPortal: "Portal Resmi Desa Sumurgayam",
    tagline: "Layanan Informasi, Administrasi, dan Potensi Desa",
    tahunAnggaranAktif: 2026
  },
  wilayah: {
    dusun: [
      "Dusun Sumurgayam",
      "Dusun Padeg",
      "Dusun Sumuran"
    ],
    
    // Tambahkan di dalam objek DESA_CONFIG:
  sotk: [
    {
      jabatan: "Kepala Desa",
      nama: "Nama Kepala Desa",
      bidang: "Penyelenggaraan Pemerintahan Desa"
    },
    {
      jabatan: "Sekretaris Desa",
      nama: "Nama Sekretaris Desa",
      bidang: "Administrasi, Perencanaan & Ketatausahaan"
    },
    {
      jabatan: "Kasi Pelayanan",
      nama: "Nama Kasi Pelayanan",
      bidang: "Pelayanan Administrasi & Kependudukan"
    },
    {
      jabatan: "Kepala Dusun",
      nama: "Koordinator Wilayah Dusun",
      bidang: "Dusun Sumurgayam, Dusun Padeg & Dusun Sumuran"
    }
  ],
  pengajuanWarga: {
    sheetMasukan: "masukan_warga",
    sheetUmkm: "pendaftaran_umkm"
  },
    
  },
  tampilan: {
    // Letakkan foto ringan di folder assets/, contoh: "assets/banner-desa.jpg"
    gambarUtama: "assets/banner-desa.jpg",
    keteranganGambar: "Suasana pelayanan dan potensi wilayah Desa Sumurgayam",
    warna: {
      biruUtama: "#0b4f8a",
      biruGelap: "#073259",
      aksenEmas: "#d97706",
      aksenEmasLembut: "#fef3c7"
    },
    statistikRingkas: [
      {
        label: "Wilayah Dusun",
        nilai: "3 Dusun",
        catatan: "Sumurgayam, Padeg & Sumuran"
      },
      {
        label: "Layanan Surat Daring",
        nilai: "5 Jenis Surat",
        catatan: "Pengantar, Domisili, SKU, SKTM & SKCK"
      },
      {
        label: "Transparansi Anggaran",
        nilai: "Tahun 2026",
        catatan: "Terhubung ke database desa"
      },
      {
        label: "Akses Warga",
        nilai: "24 Jam (PWA)",
        catatan: "Ringan di HP & sinyal terbatas"
      }
    ]
  },
  keamananPrivasi: {
    simpanNikDiLocalStorage: false,
    samarkanNikDiPublik: true,
    maskingKarakterTengah: "*"
  },
  endpointBackend: {
    // Isi URL Web App Google Apps Script saat backend siap dihubungkan
    googleAppsScriptUrl: "https://script.google.com/macros/s/AKfycbyjZmGgyfS0kvv5VpQ8PpppF2e5YDgIgbkhCubiVixaE_BvHHmxfjbQawt1GKLg45I/exec",
    googleSheetId: "1unCQMDFC5f9Pa15z4X_kfM3sQ6TjrVKeJCfipRu9hak"
  }
};

  // Tambahkan di dalam objek DESA_CONFIG:
  maksUkuranFotoMb: 2,
  sejarahDesa: {
    judul: "Sejarah Singkat Desa Sumurgayam",
    ringkasan:
      "Desa Sumurgayam di Kecamatan Paciran, Kabupaten Lamongan tumbuh dari kehidupan masyarakat agraris dan pesisir yang rukun serta gotong royong di wilayah Dusun Sumurgayam, Dusun Padeg, dan Dusun Sumuran.",
    tonggak: [
      {
        periode: "Awal Berdiri & Asal-Usul",
        catatan: "Pembentukan pemukiman warga dan penguatan nilai kerukunan (ayem) antar-dusun."
      },
      {
        periode: "Penguatan Pemerintahan & Layanan",
        catatan: "Penataan administrasi kependudukan, pemberdayaan ekonomi warga, dan pembangunan fasilitas dusun."
      },
      {
        periode: "Layanan Digital Desa",
        catatan: "Penghadiran portal informasi publik, transparansi kegiatan, dan antrean layanan warga yang lebih mudah diakses."
      }
    ]
  },
  sotk: [
    {
      foto: "assets/sotk-kades.jpg",
      nama: "Nama Kepala Desa",
      jabatan: "Kepala Desa"
    },
    {
      foto: "assets/sotk-sekdes.jpg",
      nama: "Nama Sekretaris Desa",
      jabatan: "Sekretaris Desa"
    },
    {
      foto: "assets/sotk-kasi-pelayanan.jpg",
      nama: "Nama Kasi Pelayanan",
      jabatan: "Kasi Pelayanan"
    }
  ],

/**
 * Fungsi bantu menyamarkan NIK untuk tampilan publik
 * Contoh input 16 digit -> menampilkan 4 digit awal dan 4 digit akhir saja
 */
function samarkanNIK(nik) {
  if (!DESA_CONFIG.keamananPrivasi.samarkanNikDiPublik) return nik;
  const bersih = String(nik || "").replace(/\D/g, "");
  if (bersih.length < 8) return "****";
  const awal = bersih.slice(0, 4);
  const akhir = bersih.slice(-4);
  const tengah = DESA_CONFIG.keamananPrivasi.maskingKarakterTengah.repeat(
    Math.max(4, bersih.length - 8)
  );
  return `${awal}${tengah}${akhir}`;
}
