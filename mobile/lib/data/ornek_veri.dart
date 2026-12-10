import 'package:latlong2/latlong.dart';

import '../models/ilan.dart';

// Konum alınamazsa kullanılan varsayılan nokta (Bağcılar).
const varsayilanKonum = LatLng(41.0390, 28.8567);

// Örnek veri: yalnızca debug modda, sunucuya ulaşılamadığında gösterilir.
List<Ilan> ornekIlanlar() {
  final bugun = DateTime.now();
  DateTime saat(int s, int d) => DateTime(bugun.year, bugun.month, bugun.day, s, d);

  return [
    Ilan(
      id: '1',
      urunAdi: 'Günlük Ekmek',
      kategori: 'unlu_mamul',
      isletmeAdi: 'Yener Fırını',
      adres: 'Bağcılar',
      konum: const LatLng(41.0412, 28.8590),
      mesafeMetre: 350,
      kalanAdet: 12,
      kisiBasiLimit: 3,
      sonTuketimTarihi: bugun,
      teslimBaslangic: saat(19, 0),
      teslimBitis: saat(20, 30),
    ),
    Ilan(
      id: '2',
      urunAdi: 'Poğaça',
      kategori: 'unlu_mamul',
      isletmeAdi: 'Mahalle Pastanesi',
      adres: 'Bağcılar',
      konum: const LatLng(41.0355, 28.8520),
      mesafeMetre: 600,
      kalanAdet: 8,
      kisiBasiLimit: 2,
      sonTuketimTarihi: bugun,
      teslimBaslangic: saat(19, 30),
      teslimBitis: saat(21, 0),
    ),
    Ilan(
      id: '3',
      urunAdi: 'Yoğurt',
      kategori: 'sut_urunu',
      isletmeAdi: 'Köşe Market',
      adres: 'Bağcılar',
      konum: const LatLng(41.0445, 28.8635),
      mesafeMetre: 900,
      kalanAdet: 5,
      kisiBasiLimit: 1,
      sonTuketimTarihi: bugun,
      teslimBaslangic: saat(20, 0),
      teslimBitis: saat(21, 30),
    ),
    Ilan(
      id: '4',
      urunAdi: 'Kuru Pasta',
      kategori: 'kuru_pasta',
      isletmeAdi: 'Tatlı Köşesi',
      adres: 'Bağcılar',
      konum: const LatLng(41.0372, 28.8612),
      mesafeMetre: 450,
      kalanAdet: 6,
      kisiBasiLimit: 2,
      sonTuketimTarihi: bugun,
      teslimBaslangic: saat(18, 30),
      teslimBitis: saat(20, 0),
    ),
    Ilan(
      id: '5',
      urunAdi: 'Domates & Biber',
      kategori: 'meyve_sebze',
      isletmeAdi: 'Yeşil Manav',
      adres: 'Bağcılar',
      konum: const LatLng(41.0420, 28.8525),
      mesafeMetre: 750,
      kalanAdet: 10,
      kisiBasiLimit: 2,
      sonTuketimTarihi: bugun.add(const Duration(days: 1)),
      teslimBaslangic: saat(19, 0),
      teslimBitis: saat(21, 0),
    ),
    Ilan(
      id: '6',
      urunAdi: 'Makarna Paketi',
      kategori: 'paketli',
      isletmeAdi: 'Köşe Market',
      adres: 'Bağcılar',
      konum: const LatLng(41.0340, 28.8580),
      mesafeMetre: 1200,
      kalanAdet: 4,
      kisiBasiLimit: 1,
      sonTuketimTarihi: bugun.add(const Duration(days: 1)),
      teslimBaslangic: saat(20, 0),
      teslimBitis: saat(22, 0),
    ),
  ];
}
