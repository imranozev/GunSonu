import 'package:flutter/material.dart';

/// Her ürün kategorisinin adı, simgesi ve renkleri.
class KategoriStili {
  final String kod;
  final String ad;
  final IconData ikon;
  final Color renk;
  final Color acik;
  final Color koyu;

  const KategoriStili(
      this.kod, this.ad, this.ikon, this.renk, this.acik, this.koyu);

  LinearGradient get gradyan => LinearGradient(
        colors: [acik, renk.withValues(alpha: 0.55)],
        begin: Alignment.topLeft,
        end: Alignment.bottomRight,
      );
}

const kategoriler = <KategoriStili>[
  KategoriStili('unlu_mamul', 'Ekmek & unlu', Icons.bakery_dining,
      Color(0xFFD9822B), Color(0xFFFBE6D0), Color(0xFF9A5512)),
  KategoriStili('kuru_pasta', 'Pasta & tatlı', Icons.cake,
      Color(0xFFD9577E), Color(0xFFFBDCE6), Color(0xFF9C2F52)),
  KategoriStili('sut_urunu', 'Süt ürünü', Icons.local_drink,
      Color(0xFF3B82C4), Color(0xFFDCEBF8), Color(0xFF1F5A91)),
  KategoriStili('meyve_sebze', 'Meyve & sebze', Icons.eco,
      Color(0xFF4E9F3D), Color(0xFFDDF0D5), Color(0xFF2F6B22)),
  KategoriStili('paketli', 'Paketli gıda', Icons.inventory_2,
      Color(0xFF8A62C9), Color(0xFFE9E0F7), Color(0xFF5B3A93)),
];

const _diger = KategoriStili('diger', 'Diğer', Icons.shopping_basket,
    Color(0xFF6B756F), Color(0xFFEDEAE3), Color(0xFF3F4742));

KategoriStili kategoriStili(String kod) =>
    kategoriler.firstWhere((k) => k.kod == kod, orElse: () => _diger);

/// Kategori simgesi (emoji web'de her tarayıcıda görünmüyor).
IconData kategoriIkonu(String kod) => kategoriStili(kod).ikon;
