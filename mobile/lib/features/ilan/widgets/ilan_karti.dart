import 'package:flutter/material.dart';

import '../../../core/ayarlar.dart';
import '../../../core/bilesenler.dart';
import '../../../core/tema.dart';
import '../../../models/ilan.dart';

class IlanKarti extends StatelessWidget {
  final Ilan ilan;
  final VoidCallback onTap;

  const IlanKarti({super.key, required this.ilan, required this.onTap});

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 12),
      child: Kutu(
        onTap: onTap,
        padding: const EdgeInsets.all(12),
        child: Row(
          children: [
            UrunGorseli(ilan: ilan, boyut: 72),
            const SizedBox(width: 14),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(ilan.isletmeAdi,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: const TextStyle(
                          fontWeight: FontWeight.w800,
                          fontSize: 16,
                          color: Renkler.yesilKoyu)),
                  const SizedBox(height: 2),
                  Text(
                      '${ilan.kalanAdet} ${ilan.urunAdi.toLowerCase()} · ${ilan.mesafeMetni}',
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: const TextStyle(color: Renkler.metinSoluk)),
                  const SizedBox(height: 8),
                  Rozet("${saatMetni(ilan.teslimBitis)}'a kadar",
                      ikon: Icons.schedule),
                ],
              ),
            ),
            const Icon(Icons.chevron_right, color: Renkler.metinSoluk),
          ],
        ),
      ),
    );
  }
}

/// İlanın fotoğrafı; yoksa kategori emojisi.
class UrunGorseli extends StatelessWidget {
  final Ilan ilan;
  final double boyut;

  const UrunGorseli({super.key, required this.ilan, this.boyut = 64});

  @override
  Widget build(BuildContext context) {
    final emoji = Center(
        child: Icon(kategoriIkonu(ilan.kategori),
            color: Renkler.turuncu, size: boyut * 0.48));
    return ClipRRect(
      borderRadius: BorderRadius.circular(16),
      child: Container(
        width: boyut,
        height: boyut,
        color: Renkler.turuncuAcik,
        child: ilan.fotoUrl == null
            ? emoji
            : Image.network(sunucuAdresi(ilan.fotoUrl!),
                fit: BoxFit.cover, errorBuilder: (_, __, ___) => emoji),
      ),
    );
  }
}

/// Kategori simgesi (emoji web'de her tarayıcıda görünmüyor).
IconData kategoriIkonu(String kategori) => switch (kategori) {
      'unlu_mamul' => Icons.bakery_dining,
      'kuru_pasta' => Icons.cake_outlined,
      'paketli' => Icons.inventory_2_outlined,
      'meyve_sebze' => Icons.eco_outlined,
      'sut_urunu' => Icons.local_drink_outlined,
      _ => Icons.shopping_basket_outlined,
    };
