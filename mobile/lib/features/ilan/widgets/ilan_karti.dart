import 'package:flutter/material.dart';

import '../../../core/ayarlar.dart';
import '../../../core/kategori.dart';
import '../../../core/tema.dart';
import '../../../models/ilan.dart';

export '../../../core/kategori.dart' show kategoriIkonu;

/// Büyük görselli ilan kartı (yemek uygulaması tarzı).
class IlanKarti extends StatelessWidget {
  final Ilan ilan;
  final VoidCallback onTap;

  const IlanKarti({super.key, required this.ilan, required this.onTap});

  @override
  Widget build(BuildContext context) {
    final stil = kategoriStili(ilan.kategori);
    return Padding(
      padding: const EdgeInsets.only(bottom: 16),
      child: Material(
        color: Colors.white,
        borderRadius: BorderRadius.circular(22),
        clipBehavior: Clip.antiAlias,
        elevation: 0,
        child: InkWell(
          onTap: onTap,
          child: Container(
            decoration: BoxDecoration(
              borderRadius: BorderRadius.circular(22),
              border: Border.all(color: Renkler.kenar),
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                SizedBox(
                  height: 128,
                  child: Stack(fit: StackFit.expand, children: [
                    UrunGorseli(ilan: ilan, yaricap: 0, ikonBoyutu: 64),
                    Positioned(
                      left: 12,
                      top: 12,
                      child: _CamRozet(
                          ikon: Icons.near_me, metin: ilan.mesafeMetni),
                    ),
                    Positioned(
                      right: 12,
                      top: 12,
                      child: _CamRozet(
                        ikon: Icons.local_fire_department,
                        metin: '${ilan.kalanAdet} kaldı',
                        renk: stil.koyu,
                      ),
                    ),
                  ]),
                ),
                Padding(
                  padding: const EdgeInsets.fromLTRB(16, 12, 12, 14),
                  child: Row(children: [
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(ilan.isletmeAdi,
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                              style: const TextStyle(
                                  fontWeight: FontWeight.w800,
                                  fontSize: 17,
                                  color: Renkler.yesilKoyu)),
                          const SizedBox(height: 2),
                          Text(
                              '${ilan.kalanAdet} ${ilan.urunAdi.toLowerCase()} · ${stil.ad}',
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                              style:
                                  const TextStyle(color: Renkler.metinSoluk)),
                        ],
                      ),
                    ),
                    Container(
                      padding: const EdgeInsets.symmetric(
                          horizontal: 10, vertical: 7),
                      decoration: BoxDecoration(
                        color: Renkler.yesilAcik,
                        borderRadius: BorderRadius.circular(12),
                      ),
                      child: Row(mainAxisSize: MainAxisSize.min, children: [
                        const Icon(Icons.schedule,
                            size: 15, color: Renkler.yesil),
                        const SizedBox(width: 4),
                        Text("${saatMetni(ilan.teslimBitis)}'a kadar",
                            style: const TextStyle(
                                color: Renkler.yesil,
                                fontWeight: FontWeight.w800,
                                fontSize: 12)),
                      ]),
                    ),
                  ]),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

/// Yatay kaydırılan "yakında bitiyor" kartı.
class OneCikanKart extends StatelessWidget {
  final Ilan ilan;
  final VoidCallback onTap;

  const OneCikanKart({super.key, required this.ilan, required this.onTap});

  @override
  Widget build(BuildContext context) {
    final stil = kategoriStili(ilan.kategori);
    return SizedBox(
      width: 230,
      child: Material(
        borderRadius: BorderRadius.circular(22),
        clipBehavior: Clip.antiAlias,
        child: Ink(
          decoration: BoxDecoration(
            gradient: LinearGradient(
              colors: [stil.renk, stil.koyu],
              begin: Alignment.topLeft,
              end: Alignment.bottomRight,
            ),
          ),
          child: InkWell(
            onTap: onTap,
            child: Stack(children: [
              Positioned(
                right: -18,
                bottom: -18,
                child: Icon(stil.ikon,
                    size: 120, color: Colors.white.withValues(alpha: 0.18)),
              ),
              Padding(
                padding: const EdgeInsets.all(16),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Container(
                      padding: const EdgeInsets.symmetric(
                          horizontal: 9, vertical: 4),
                      decoration: BoxDecoration(
                        color: Colors.white.withValues(alpha: 0.22),
                        borderRadius: BorderRadius.circular(20),
                      ),
                      child: Row(mainAxisSize: MainAxisSize.min, children: [
                        const Icon(Icons.timer_outlined,
                            size: 13, color: Colors.white),
                        const SizedBox(width: 4),
                        Text("${saatMetni(ilan.teslimBitis)}'a kadar",
                            style: const TextStyle(
                                color: Colors.white,
                                fontSize: 11,
                                fontWeight: FontWeight.w800)),
                      ]),
                    ),
                    const Spacer(),
                    Text(ilan.urunAdi,
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: const TextStyle(
                            color: Colors.white,
                            fontSize: 19,
                            fontWeight: FontWeight.w800)),
                    Text('${ilan.isletmeAdi} · ${ilan.mesafeMetni}',
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: const TextStyle(
                            color: Colors.white70, fontSize: 13)),
                  ],
                ),
              ),
            ]),
          ),
        ),
      ),
    );
  }
}

/// İlanın fotoğrafı; yoksa kategori renginde süslü bir simge.
class UrunGorseli extends StatelessWidget {
  final Ilan ilan;
  final double? boyut;
  final double yaricap;
  final double ikonBoyutu;

  const UrunGorseli(
      {super.key,
      required this.ilan,
      this.boyut,
      this.yaricap = 16,
      this.ikonBoyutu = 34});

  @override
  Widget build(BuildContext context) {
    final stil = kategoriStili(ilan.kategori);
    final yedek = Container(
      decoration: BoxDecoration(gradient: stil.gradyan),
      child: Stack(fit: StackFit.expand, children: [
        Positioned(
          right: -30,
          top: -30,
          child: Container(
            width: 110,
            height: 110,
            decoration: BoxDecoration(
              shape: BoxShape.circle,
              color: Colors.white.withValues(alpha: 0.28),
            ),
          ),
        ),
        Positioned(
          left: -20,
          bottom: -36,
          child: Container(
            width: 90,
            height: 90,
            decoration: BoxDecoration(
              shape: BoxShape.circle,
              color: stil.renk.withValues(alpha: 0.18),
            ),
          ),
        ),
        Center(child: Icon(stil.ikon, color: stil.koyu, size: ikonBoyutu)),
      ]),
    );
    return Hero(
      tag: 'ilan-${ilan.id}',
      child: ClipRRect(
        borderRadius: BorderRadius.circular(yaricap),
        child: SizedBox(
          width: boyut,
          height: boyut,
          child: ilan.fotoUrl == null
              ? yedek
              : Image.network(sunucuAdresi(ilan.fotoUrl!),
                  fit: BoxFit.cover, errorBuilder: (_, __, ___) => yedek),
        ),
      ),
    );
  }
}

class _CamRozet extends StatelessWidget {
  final IconData ikon;
  final String metin;
  final Color renk;

  const _CamRozet(
      {required this.ikon, required this.metin, this.renk = Renkler.metin});

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 9, vertical: 5),
      decoration: BoxDecoration(
        color: Colors.white.withValues(alpha: 0.92),
        borderRadius: BorderRadius.circular(20),
      ),
      child: Row(mainAxisSize: MainAxisSize.min, children: [
        Icon(ikon, size: 14, color: renk),
        const SizedBox(width: 4),
        Text(metin,
            style: TextStyle(
                fontSize: 12, fontWeight: FontWeight.w800, color: renk)),
      ]),
    );
  }
}

/// Listeye gelen öğeler sırayla, aşağıdan kayarak belirir.
class Belirme extends StatelessWidget {
  final int sira;
  final Widget child;

  const Belirme({super.key, required this.sira, required this.child});

  @override
  Widget build(BuildContext context) {
    return TweenAnimationBuilder<double>(
      tween: Tween(begin: 0, end: 1),
      duration: Duration(milliseconds: 350 + 70 * sira.clamp(0, 8)),
      curve: Curves.easeOutCubic,
      builder: (context, t, cocuk) => Opacity(
        opacity: t,
        child: Transform.translate(offset: Offset(0, 24 * (1 - t)), child: cocuk),
      ),
      child: child,
    );
  }
}
