# Dashboard Gempa Bumi Indonesia 2021-2025

Dashboard satu halaman untuk tugas proyek mata kuliah Visualisasi Data (CAK4XBB3), Telkom University Purwokerto. Isinya data gempa bumi magnitudo 4,5 ke atas di Indonesia dari 1 Januari 2021 sampai 20 Desember 2025, totalnya 3.691 kejadian.

Pembuat: Ibnu Rizal Mutaqim (2311102067)
Link deployment: https://dashboard-gempa-indonesia-five.vercel.app/

![Tampilan dashboard](screenshots/desktop-top.png)

## Tujuan

Datasetnya saya pilih sendiri sesuai ketentuan tugas. Saya ambil data gempa karena datanya terbuka, jumlahnya cukup banyak, dan ada koordinat episenternya sehingga bisa sekalian ditampilkan di peta. Dari dashboard ini bisa dilihat wilayah mana yang paling sering gempa, jumlahnya naik turun seperti apa tiap bulan, kedalamannya kebanyakan berapa, dan gempa terbesarnya yang mana saja. Semua grafiknya bisa difilter berdasarkan tahun dan magnitudo minimum.

## Sumber dan Deskripsi Dataset

Data diambil dari [USGS Earthquake Catalog](https://earthquake.usgs.gov/fdsnws/event/1/) lewat FDSN Event Web Service, diunduh tanggal 20 Desember 2025. USGS ini lembaga geologi Amerika Serikat dan katalog gempanya terbuka untuk umum.

Waktu mengambil data, batasannya seperti ini:

- Kotak koordinat 95-141 derajat BT dan 11 derajat LS sampai 6 derajat LU, kira-kira wilayah Indonesia dan sekitarnya
- Magnitudo 4,5 ke atas, karena gempa yang lebih kecil dari itu tidak semuanya tercatat di katalog USGS untuk wilayah Indonesia
- Tanggal 1 Januari 2021 sampai 20 Desember 2025, jadi data Desember 2025 belum genap satu bulan

Hasilnya ada 4.367 kejadian. Dari jumlah itu, 676 kejadian ternyata lokasinya di Filipina, Timor Leste, dan Papua Nugini, jadi saya keluarkan. Dataset yang dipakai akhirnya 3.691 kejadian di wilayah Indonesia, termasuk yang di Laut Banda, Laut Maluku, Laut Flores, Laut Arafura, dan Laut Sawu. Tiap kejadian ada waktu, magnitudo, kedalaman dalam km, koordinat episenter, dan nama lokasinya menurut USGS. Data hasil olahannya disimpan di `data/events.json` dan skrip pengolahannya ada di `process_data.py`.

Wilayahnya saya kelompokkan sendiri dari koordinat episenter pakai zona geografis sederhana (Sumatra, Jawa, Bali dan Nusa Tenggara, Kalimantan, Sulawesi, Maluku, Laut Banda, Papua, dan Lainnya), bukan batas administrasi resmi. Kategori kedalamannya mengikuti BMKG: dangkal di bawah 60 km, menengah 60-300 km, dalam di atas 300 km.

## Penjelasan Visualisasi

Semua grafik dibuat pakai [Chart.js](https://www.chartjs.org/) versi 4.4.7. File Chart.js-nya saya sertakan langsung di folder `js/` supaya dashboard tetap jalan walaupun tidak bisa mengakses CDN.

Peta episenter. Peta Indonesia dengan garis pantai dari Natural Earth, tiap gempa digambar sebagai titik di koordinat episenternya. Titik yang besar berarti magnitudonya besar, warnanya menunjukkan kategori kedalaman. Dari petanya kelihatan titik-titiknya terkumpul mengikuti jalur gempa, mulai dari selatan Jawa sampai Laut Banda. Kalau titiknya diarahkan kursor atau disentuh, muncul nama lokasi, magnitudo, kedalaman, dan tanggalnya. Titiknya juga bisa diklik untuk membuka rincian gempa itu, lengkap dengan tautan ke halaman kejadiannya di katalog USGS. Di atas peta ada tombol putar ulang waktu, titik gempanya muncul bulan demi bulan dari 2021 sampai 2025. Kecepatannya bisa diatur lambat, biasa, atau cepat, dan ada penggeser waktu untuk berhenti di bulan tertentu. Gempa terbesar pada filter yang aktif diberi label langsung di peta. Di bawah peta ada tombol untuk mengunduh data yang sedang tampil sebagai CSV dan gambar petanya sebagai PNG.

Tren jumlah gempa per bulan (line chart). Jumlah gempa tiap bulan selama 60 bulan, garis merahnya magnitudo terbesar di bulan yang sama. Paling tinggi Januari 2023 dengan 156 kejadian, itu karena banyak gempa susulan setelah gempa M7,6 di Pulau Pulau Tanimbar tanggal 9 Januari 2023. Grafik ini bisa diseret untuk memilih rentang bulan, nanti seluruh dashboard ikut terfilter ke rentang itu.

Jumlah gempa per wilayah (bar chart). Perbandingan jumlah gempa antarwilayah. Paling banyak Maluku 852 kejadian dan Laut Banda 668 kejadian, dua wilayah itu saja sudah 41,2% dari total. Kalimantan paling sedikit, cuma 6 kejadian dalam lima tahun. Batangnya bisa diklik untuk memfilter seluruh dashboard ke wilayah itu.

Komposisi kedalaman gempa (pie chart). Perbandingan kategori kedalaman. Yang dangkal paling banyak, 2.524 kejadian atau 68,4%. Menengah 1.086 kejadian (29,4%) dan yang dalam cuma 81 kejadian (2,2%). Warnanya merah untuk dangkal, oranye untuk menengah, biru untuk dalam, sama seperti peta gempa pada umumnya. Irisannya bisa diklik untuk memfilter berdasarkan kedalaman.

Kedalaman terhadap magnitudo (bubble chart). Ini grafik tambahan di luar tiga grafik wajib. Satu titik adalah satu kejadian, ukurannya mengikuti magnitudo. Sumbu kedalamannya dibalik supaya gempa dangkal ada di bagian atas.

Tabel sepuluh gempa terbesar. Isinya tanggal, magnitudo, kedalaman, wilayah, nama lokasi menurut USGS, dan koordinatnya. Barisnya bisa diklik, nanti episenternya disorot di peta.

Di bagian atas ada filter yang selalu terlihat walaupun halaman digulir ke bawah: tombol tahun, slider magnitudo minimum, dan ringkasan hasil filternya. Filter wilayah dan kedalaman didapat dari klik batang atau irisan grafik. Semua filter mengubah angka ringkasan, peta, grafik, dan tabel sekaligus, dan bisa diatur ulang dengan satu klik.

## Teknologi

- HTML, CSS, JavaScript biasa tanpa framework
- Chart.js 4.4.7 untuk grafiknya
- Python untuk mengolah data dari USGS menjadi `data/events.json`
- GitHub untuk menyimpan source code, Vercel untuk deployment

## Menjalankan Secara Lokal

Ini situs statis, jadi cukup jalankan server lokal dari folder proyek:

```bash
python -m http.server 8000
```

lalu buka `http://localhost:8000` di browser. Kalau `index.html` dibuka langsung dari file, datanya tidak akan termuat karena browser memblokir permintaan file lokal.
