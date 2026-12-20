# Dashboard Gempa Bumi Indonesia 2021–2025

Dashboard satu halaman yang memvisualisasikan 3.691 kejadian gempa bumi magnitudo 4,5 ke atas di Indonesia selama 1 Januari 2021 sampai 20 Desember 2025. Dashboard ini dibuat untuk tugas proyek mata kuliah Visualisasi Data (CAK4XBB3), Telkom University Purwokerto.

**Pembuat:** Ibnu Rizal Mutaqim (2311102067)
**Link deployment:** _diisi setelah deploy ke Vercel_

![Tampilan dashboard](screenshots/desktop-top.png)

## Tujuan

Indonesia berada di pertemuan tiga lempeng tektonik besar, sehingga gempa bumi adalah kejadian yang rutin tercatat. Dashboard ini bertujuan menunjukkan pola aktivitas gempa tersebut dalam lima tahun terakhir: wilayah mana yang paling sering diguncang, bagaimana tren jumlahnya dari bulan ke bulan, seberapa dalam gempa-gempanya, dan gempa apa saja yang terbesar. Semua visualisasi dapat difilter berdasarkan tahun dan magnitudo minimum.

## Sumber dan Deskripsi Dataset

Dataset diambil dari [USGS Earthquake Catalog](https://earthquake.usgs.gov/fdsnws/event/1/) melalui FDSN Event Web Service, portal data terbuka milik United States Geological Survey, diunduh pada 20 Desember 2025.

Kueri data dibatasi pada:

- Kotak koordinat 95°–141° BT dan 11° LS–6° LU (wilayah Indonesia dan sekitarnya)
- Magnitudo 4,5 ke atas, karena di bawah itu katalog USGS untuk wilayah Indonesia tidak lengkap
- Rentang waktu 1 Januari 2021 sampai 20 Desember 2025, sehingga data Desember 2025 belum genap satu bulan

Kueri tersebut menghasilkan 4.367 kejadian. Sebanyak 676 kejadian yang berada di Filipina, Timor Leste, dan Papua Nugini dikeluarkan, sehingga dataset akhir berisi **3.691 kejadian** di wilayah Indonesia, termasuk Laut Banda, Laut Maluku, Laut Flores, Laut Arafura, dan Laut Sawu. Setiap kejadian memiliki waktu, magnitudo, kedalaman (km), koordinat episenter, dan nama lokasi menurut USGS. Data hasil olahan tersimpan di `data/events.json`, dan skrip pengolahannya ada di `process_data.py`.

Pengelompokan wilayah (Sumatra, Jawa, Bali dan Nusa Tenggara, Kalimantan, Sulawesi, Maluku, Laut Banda, Papua) ditentukan dari koordinat episenter dengan zona geografis sederhana, bukan batas administrasi resmi. Kategori kedalaman mengikuti pengelompokan BMKG: dangkal di bawah 60 km, menengah 60–300 km, dan dalam di atas 300 km.

## Penjelasan Visualisasi

Seluruh grafik dibuat dengan [Chart.js](https://www.chartjs.org/) versi 4.4.7 yang disertakan langsung di folder `js/` agar dashboard tetap berjalan tanpa bergantung pada CDN.

1. **Tren Jumlah Gempa per Bulan (Line Chart)** — Menampilkan perubahan jumlah kejadian dari bulan ke bulan selama 60 bulan, dengan magnitudo terbesar pada bulan yang sama sebagai garis kedua pada sumbu kanan. Lonjakan tertinggi terjadi pada Januari 2023 dengan 156 kejadian, yaitu rangkaian gempa susulan setelah gempa M7,6 di Pulau Pulau Tanimbar pada 9 Januari 2023.
2. **Jumlah Gempa per Wilayah (Bar Chart)** — Membandingkan jumlah kejadian antarwilayah. Maluku (852 kejadian) dan Laut Banda (668 kejadian) adalah dua wilayah tersibuk dan bersama-sama menyumbang 41,2% dari seluruh kejadian, sedangkan Kalimantan hanya mencatat 6 kejadian dalam lima tahun.
3. **Komposisi Kedalaman Gempa (Pie Chart)** — Menunjukkan proporsi kategori kedalaman. Gempa dangkal mendominasi dengan 2.524 kejadian (68,4%), diikuti menengah 1.086 kejadian (29,4%), dan dalam hanya 81 kejadian (2,2%). Warna mengikuti konvensi peta seismisitas: merah untuk dangkal, oranye untuk menengah, biru untuk dalam.
4. **Kedalaman terhadap Magnitudo (Bubble Chart)** — Visualisasi tambahan di luar tiga grafik wajib. Setiap titik adalah satu kejadian, ukuran titik mengikuti magnitudo, dan sumbu kedalaman dibalik agar gempa dangkal berada di atas seperti penampang bawah permukaan.
5. **Tabel Sepuluh Gempa Terbesar** — Daftar kejadian dengan magnitudo terbesar beserta tanggal, kedalaman, wilayah, nama lokasi menurut USGS, dan koordinatnya. Tabel ikut berubah mengikuti filter.

Di bagian atas dashboard terdapat filter tahun dan magnitudo minimum yang memperbarui seluruh angka ringkasan, grafik, dan tabel secara bersamaan, serta empat kartu ringkasan: total kejadian, magnitudo terbesar, jumlah gempa kuat (M6,0 ke atas), dan proporsi gempa dangkal. Garis tipis di bawah judul adalah jumlah kejadian per bulan dari data yang sama.

## Teknologi

- HTML, CSS, dan JavaScript murni tanpa framework
- Chart.js 4.4.7 untuk seluruh visualisasi
- Python untuk pengolahan data dari katalog USGS menjadi `data/events.json`
- GitHub untuk penyimpanan source code dan Vercel untuk deployment

## Menjalankan Secara Lokal

Dashboard ini adalah situs statis. Jalankan server lokal dari folder proyek, misalnya:

```bash
python -m http.server 8000
```

lalu buka `http://localhost:8000` di browser. Membuka `index.html` langsung dari file tidak akan memuat data karena browser memblokir permintaan file lokal.
