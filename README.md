# PASTI GUA JAWAB!

> *"Gua Cuma Bisa Jawab YA dan TIDAK"*

Game pesta (*party game*) multiplayer 3D berbasis browser menggunakan **Three.js**, **Vite**, **Express.js**, dan **Socket.IO**.

## Aturan & Alur Permainan

- **Peserta**: 1 **Host** (duduk di Singgasana Raja di tengah studio) dan 5 **Player** (duduk melingkar), ditambah **Penonton** (*Spectator*) tanpa batas slot pemain.
- **2 Ronde · 10 Pertanyaan**: Setiap Player mendapat 2 kali giliran mengajukan pertanyaan tertutup (Ya/Tidak) dengan batas waktu **60 detik** per giliran.
- **3 Pilihan Host**: Host hanya bisa menjawab **`YA`**, **`TIDAK`**, atau **`GAK BISA JAWAB`** (maksimal **2×**).
  - Jika Host memakai **`GAK BISA JAWAB` ke-2**, Host langsung kalah dan harus memutar **Roda Hukuman** (2–12 pilihan hukuman yang diatur di Lobby).
  - Jika Host menyelesaikan seluruh 10 pertanyaan dengan `< 2` kali `GAK BISA JAWAB`, **Host Menang**.

## Fitur Utama

- **Studio 3D Interaktif & Singgasana Berputar**: Singgasana Raja dan karakter Host berputar mulus menghadap Player yang sedang bertanya, lengkap dengan kamera otomatis untuk Host, lampu panggung yang berubah merah saat sisa nyawa `1/2`, serta kontrol kamera bebas (*Free, Overview, Host, Player, Reset*).
- **Kustomisasi Karakter di Lobby**: Host dan Player dapat memilih **8 warna pakaian** dan **6 aksesori kepala 3D** (*Polos, Kacamata, Topi, Mahkota, Halo, Tanduk*) secara *real-time*.
- **Mode Penonton & Live Polling**: Penonton dapat ikut memilih **`Jujur`** atau **`Bohong`** selama 5 detik tepat setelah Host menjawab `YA` atau `TIDAK`.
- **Rekap Pertanyaan & Polling**: Layar akhir menampilkan riwayat seluruh pertanyaan, jawaban Host, dan persentase polling penonton.
- **OBS Overlay Transparan**: URL `/overlay/<KODE_ROOM>?token=<TOKEN>` (*read-only*) siap dipasang sebagai *Browser Source* di OBS Studio.
- **Mode Test Bot**: Tombol **`🤖 Isi Bot (Mode Test)`** di Lobby untuk menguji permainan sendirian (diatur lewat `ENABLE_TEST_BOTS` di `shared/constants.js`; ubah ke `false` sebelum *publish* ke publik).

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
