import 'package:flutter/material.dart';

import 'tema.dart';

/// Beyaz, yuvarlak köşeli, hafif gölgeli kart.
class Kutu extends StatelessWidget {
  final Widget child;
  final EdgeInsetsGeometry padding;
  final Color renk;
  final Color? kenarRengi;
  final VoidCallback? onTap;

  const Kutu({
    super.key,
    required this.child,
    this.padding = const EdgeInsets.all(16),
    this.renk = Colors.white,
    this.kenarRengi,
    this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    final yaricap = BorderRadius.circular(20);
    return Container(
      decoration: BoxDecoration(
        color: renk,
        borderRadius: yaricap,
        border: Border.all(color: kenarRengi ?? Renkler.kenar),
        boxShadow: renk == Colors.white ? yumusakGolge : null,
      ),
      child: Material(
        color: Colors.transparent,
        borderRadius: yaricap,
        child: InkWell(
          borderRadius: yaricap,
          onTap: onTap,
          child: Padding(padding: padding, child: child),
        ),
      ),
    );
  }
}

/// Küçük yuvarlak etiket: "3 adet kaldı", "Teslim alındı" gibi.
class Rozet extends StatelessWidget {
  final String metin;
  final Color arkaPlan;
  final Color renk;
  final IconData? ikon;

  const Rozet(this.metin,
      {super.key,
      this.arkaPlan = Renkler.yesilAcik,
      this.renk = Renkler.yesil,
      this.ikon});

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
      decoration: BoxDecoration(
          color: arkaPlan, borderRadius: BorderRadius.circular(30)),
      child: Row(mainAxisSize: MainAxisSize.min, children: [
        if (ikon != null) ...[
          Icon(ikon, size: 14, color: renk),
          const SizedBox(width: 4),
        ],
        Text(metin,
            style: TextStyle(
                color: renk, fontWeight: FontWeight.w700, fontSize: 12)),
      ]),
    );
  }
}

/// Yuvarlak zemin üzerinde ikon.
class IkonBalonu extends StatelessWidget {
  final IconData ikon;
  final Color arkaPlan;
  final Color renk;
  final double boyut;

  const IkonBalonu(this.ikon,
      {super.key,
      this.arkaPlan = Renkler.yesilAcik,
      this.renk = Renkler.yesil,
      this.boyut = 44});

  @override
  Widget build(BuildContext context) {
    return Container(
      width: boyut,
      height: boyut,
      decoration: BoxDecoration(color: arkaPlan, shape: BoxShape.circle),
      child: Icon(ikon, color: renk, size: boyut * 0.5),
    );
  }
}

/// Liste boşken ya da hata varken gösterilen ortalanmış mesaj.
class BosDurum extends StatelessWidget {
  final IconData ikon;
  final String baslik;
  final String? aciklama;
  final Widget? eylem;

  const BosDurum(
      {super.key,
      required this.ikon,
      required this.baslik,
      this.aciklama,
      this.eylem});

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 32, vertical: 40),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          IkonBalonu(ikon, boyut: 76),
          const SizedBox(height: 18),
          Text(baslik,
              textAlign: TextAlign.center,
              style: const TextStyle(
                  fontSize: 18,
                  fontWeight: FontWeight.w800,
                  color: Renkler.yesilKoyu)),
          if (aciklama != null) ...[
            const SizedBox(height: 6),
            Text(aciklama!,
                textAlign: TextAlign.center,
                style: const TextStyle(color: Renkler.metinSoluk)),
          ],
          if (eylem != null) ...[const SizedBox(height: 20), eylem!],
        ],
      ),
    );
  }
}

/// Bölüm başlığı: "İlanlarım", "Geçmiş" gibi.
class BolumBasligi extends StatelessWidget {
  final String metin;
  final Widget? sag;

  const BolumBasligi(this.metin, {super.key, this.sag});

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.only(top: 8, bottom: 10),
      child: Row(children: [
        Expanded(
          child: Text(metin,
              style: const TextStyle(
                  fontSize: 17,
                  fontWeight: FontWeight.w800,
                  color: Renkler.yesilKoyu)),
        ),
        if (sag != null) sag!,
      ]),
    );
  }
}

/// Başarı / hata bildirimi kutusu.
class BilgiBandi extends StatelessWidget {
  final String metin;
  final bool basarili;
  final bool uyari;

  const BilgiBandi(this.metin,
      {super.key, this.basarili = false, this.uyari = false});

  @override
  Widget build(BuildContext context) {
    final (arka, renk, ikon) = basarili
        ? (Renkler.yesilAcik, Renkler.yesil, Icons.check_circle)
        : uyari
            ? (Renkler.turuncuAcik, Renkler.turuncu, Icons.info_outline)
            : (Renkler.kirmiziAcik, Renkler.kirmizi, Icons.error_outline);
    return Container(
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
          color: arka, borderRadius: BorderRadius.circular(14)),
      child: Row(children: [
        Icon(ikon, color: renk),
        const SizedBox(width: 10),
        Expanded(
            child: Text(metin,
                style: const TextStyle(
                    fontWeight: FontWeight.w600, color: Renkler.metin))),
      ]),
    );
  }
}
