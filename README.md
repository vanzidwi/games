# TANYA JAWAB

> *"Gua Cuma Bisa Jawab YA dan TIDAK"*

Game pesta (*party game*) multiplayer 3D berbasis browser menggunakan **Three.js**, **Vite**, **Express.js**, dan **Socket.IO**.

## Aturan & Alur Permainan

- **Peserta**: 1 **Host** (duduk di Singgasana Raja di tengah studio) dan 5 **Player** (duduk melingkar), ditambah **Penonton** (*Spectator*) untuk melakukan *live polling* dan mengirim reaksi emoji melayang (`😊`).
- **2 Ronde · 10 Pertanyaan**: Setiap Player mendapat 2 kali giliran mengajukan pertanyaan tertutup (Ya/Tidak) dengan batas waktu **60 detik** per giliran.
- **Pilihan Host & Tolak Pertanyaan**: Host menjawab **`YA`**, **`TIDAK`**, atau **`GAK BISA JAWAB`** (maksimal **2×**). Jika pertanyaan tidak bisa dijawab Ya/Tidak, Host dapat menekan **`Tolak Pertanyaan`** tanpa mengurangi jatah *skip*.
- **Polling Penonton (5 Detik)**:
  - Setelah Host menjawab `YA` atau `TIDAK`, Penonton menilai apakah jawaban Host **`Jujur`** atau **`Bohong`**.
  - Jika Host menekan **`Tolak Pertanyaan`** saat ada Penonton, Penonton voting **`Setuju`** atau **`Tidak Setuju`**. Jika lebih banyak **`Tidak Setuju`**, Host tetap wajib menjawab pertanyaan tersebut (jika tidak ada Penonton, penolakan langsung disetujui).


## Fitur Utama

- **Studio 3D Interaktif & Singgasana Berputar**: Singgasana Raja dan karakter Host berputar mulus menghadap Player yang sedang bertanya, lengkap dengan kamera otomatis untuk Host maupun di belakang penanya untuk Player/Penonton, lampu panggung yang berubah merah saat sisa nyawa `1/2`, serta kontrol kamera bebas (*Free, Overview, Host, Player, Reset*).
- **Animasi Menang/Kalah 3D & Statistik Minimalis**: Saat permainan berakhir, karakter menampilkan animasi selebrasi/kekalahan disertai konfeti sebelum panel statistik ringkas dan rekap pertanyaan + polling muncul.
- **Kustomisasi Karakter di Lobby**: Host dan Player dapat memilih **8 warna pakaian** dan **6 aksesori kepala 3D** (*Polos, Kacamata, Topi, Mahkota, Halo, Tanduk*) secara *real-time*.
- **OBS Overlay Transparan**: URL `/overlay/<KODE_ROOM>?token=<TOKEN>` (*read-only*) siap dipasang sebagai *Browser Source* di OBS Studio.
- **Mode Test Bot**: Tersedia tombol **`🤖 Isi Bot (Mode Test)`** di Lobby dan **`🤖 Test Jadi Player (Lawan Bot Host)`** di Main Menu untuk menguji permainan sendirian (diatur lewat `ENABLE_TEST_BOTS` di `shared/constants.js`; ubah ke `false` sebelum *publish* ke publik).

## Arsitektur Deployment

Karena backend menggunakan WebSocket persisten (Socket.IO) dan state *in-memory*, deployment dipisah menjadi dua:

1. **Backend (Node.js + Express + Socket.IO)** → **Railway** (`Dockerfile` tersedia):
   - Set Environment Variables:
     - `NODE_ENV` = `production`
     - `CLIENT_ORIGIN` = URL frontend (pisahkan dengan koma jika lebih dari satu, misal: `https://games-9ht.pages.dev,https://gamestream-psi.vercel.app`)
2. **Frontend (Vite + Three.js)** → **Cloudflare Pages** atau **Vercel** (`vercel.json` tersedia):
   - Build command: `npm run build`
   - Output directory: `dist`
   - Environment Variable:
     - `VITE_SERVER_URL` = URL backend Railway

## Menjalankan Secara Lokal

```bash
npm install
npm run dev
