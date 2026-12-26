# Aset Gambar Soal Tembus

Simpan gambar soal (pola Figural, grafik SHL, diagram jaringan, atau ilustrasi opsi jawaban) di direktori ini.

## Konvensi Penamaan
```text
public/images/questions/<modul>-<nomor>.<png|jpg|webp|svg>
```
Contoh:
- `public/images/questions/tiu-figural-01.png`
- `public/images/questions/shl-numerical-chart-q2.svg`

## Cara Merujuk di JSON Import Soal
Gunakan path relatif dari `public/`:
```json
{
  "module": "tiu-figural",
  "image_url": "/images/questions/tiu-figural-01.png",
  "options": [
    { "key": "A", "text": "Opsi A", "image_url": "/images/questions/tiu-figural-01-a.png", "score": 5 }
  ]
}
```
