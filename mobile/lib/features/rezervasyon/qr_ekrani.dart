import 'dart:async';

import 'package:flutter/material.dart';
import 'package:qr_flutter/qr_flutter.dart';

import '../../core/bilesenler.dart';
import '../../core/tema.dart';
import '../../data/ilan_api.dart';
import '../../data/rezervasyon_api.dart';
import '../../models/rezervasyon.dart';

/// Teslim kodu: kasadaki görevli bu QR'ı okutur. Alıcının adı gösterilmez.
class QrEkrani extends StatefulWidget {
  final Rezervasyon rezervasyon;
  final RezervasyonApi? api;

  const QrEkrani({super.key, required this.rezervasyon, this.api});

  @override
  State<QrEkrani> createState() => _QrEkraniState();
}

class _QrEkraniState extends State<QrEkrani> {
  late final RezervasyonApi _api = widget.api ?? RezervasyonApi();
  late final Timer _sayac;
  bool _iptalEdiliyor = false;

  @override
  void initState() {
    super.initState();
    _sayac = Timer.periodic(const Duration(seconds: 1), (_) => setState(() {}));
  }

  @override
  void dispose() {
    _sayac.cancel();
    super.dispose();
  }

  String get _kalanSure {
    final kalan = widget.rezervasyon.sonGecerlilik.difference(DateTime.now());
    if (kalan.isNegative) return 'Süre doldu';
    final dk = kalan.inMinutes.toString().padLeft(2, '0');
    final sn = (kalan.inSeconds % 60).toString().padLeft(2, '0');
    return '$dk:$sn';
  }

  Future<void> _iptalEt() async {
    setState(() => _iptalEdiliyor = true);
    try {
      await _api.iptal(widget.rezervasyon.id);
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(const SnackBar(
          content: Text('Rezervasyon iptal edildi, ürün başkasına geçti.')));
      Navigator.of(context).pop();
    } on ApiHatasi catch (hata) {
      if (!mounted) return;
      ScaffoldMessenger.of(context)
          .showSnackBar(SnackBar(content: Text(hata.mesaj)));
      setState(() => _iptalEdiliyor = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final r = widget.rezervasyon;
    final doldu = _kalanSure == 'Süre doldu';
    return Scaffold(
      backgroundColor: Renkler.yesil,
      appBar: AppBar(
        backgroundColor: Renkler.yesil,
        foregroundColor: Colors.white,
        titleTextStyle: const TextStyle(
            color: Colors.white, fontSize: 20, fontWeight: FontWeight.w800),
        title: const Text('Teslim kodun'),
      ),
      body: ListView(
        padding: const EdgeInsets.fromLTRB(20, 8, 20, 24),
        children: [
          Container(
            decoration: BoxDecoration(
              color: Colors.white,
              borderRadius: BorderRadius.circular(26),
              boxShadow: const [
                BoxShadow(
                    color: Color(0x33000000),
                    blurRadius: 30,
                    offset: Offset(0, 12)),
              ],
            ),
            child: Column(
              children: [
                Padding(
                  padding: const EdgeInsets.fromLTRB(24, 24, 24, 16),
                  child: Column(children: [
                    Text(r.isletmeAdi,
                        textAlign: TextAlign.center,
                        style: const TextStyle(
                            fontSize: 21,
                            fontWeight: FontWeight.w800,
                            color: Renkler.yesilKoyu)),
                    const SizedBox(height: 6),
                    Rozet('${r.adet} × ${r.urunAdi}',
                        arkaPlan: Renkler.turuncuAcik, renk: Renkler.turuncu),
                    const SizedBox(height: 18),
                    Container(
                      padding: const EdgeInsets.all(12),
                      decoration: BoxDecoration(
                        border: Border.all(color: Renkler.kenar, width: 1.5),
                        borderRadius: BorderRadius.circular(18),
                      ),
                      child: QrImageView(
                        data: r.qrKodu,
                        version: QrVersions.auto,
                        size: 210,
                        eyeStyle: const QrEyeStyle(
                            eyeShape: QrEyeShape.square,
                            color: Renkler.yesilKoyu),
                        dataModuleStyle: const QrDataModuleStyle(
                            dataModuleShape: QrDataModuleShape.square,
                            color: Renkler.yesilKoyu),
                      ),
                    ),
                  ]),
                ),
                const _KesikCizgi(),
                Padding(
                  padding: const EdgeInsets.all(20),
                  child: Row(
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: [
                      Icon(doldu ? Icons.timer_off_outlined : Icons.timer_outlined,
                          color: doldu ? Renkler.kirmizi : Renkler.turuncu),
                      const SizedBox(width: 8),
                      if (!doldu)
                        const Text('Kalan süre ',
                            style: TextStyle(
                                color: Renkler.metinSoluk, fontSize: 15)),
                      Text(_kalanSure,
                          style: TextStyle(
                              color: doldu ? Renkler.kirmizi : Renkler.turuncu,
                              fontSize: 24,
                              fontWeight: FontWeight.w800,
                              fontFeatures: const [FontFeature.tabularFigures()])),
                    ],
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(height: 20),
          const Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Icon(Icons.info_outline, color: Colors.white70, size: 20),
              SizedBox(width: 10),
              Expanded(
                child: Text(
                  'Kodu kasadaki görevliye göster.\nGelemeyeceksen iptal et ki ürün başkasına geçsin.',
                  style: TextStyle(color: Colors.white, height: 1.45),
                ),
              ),
            ],
          ),
          const SizedBox(height: 24),
          if (r.aktif)
            OutlinedButton.icon(
              style: OutlinedButton.styleFrom(
                foregroundColor: Colors.white,
                backgroundColor: Colors.transparent,
                side: const BorderSide(color: Colors.white54, width: 1.5),
              ),
              onPressed: _iptalEdiliyor ? null : _iptalEt,
              icon: const Icon(Icons.close),
              label: const Text('Rezervasyonu iptal et'),
            ),
        ],
      ),
    );
  }
}

/// Bilet görünümü için kesik çizgi ve yan oyuklar.
class _KesikCizgi extends StatelessWidget {
  const _KesikCizgi();

  @override
  Widget build(BuildContext context) {
    return SizedBox(
      height: 24,
      child: Stack(
        clipBehavior: Clip.none,
        children: [
          Center(
            child: Padding(
              padding: const EdgeInsets.symmetric(horizontal: 22),
              child: LayoutBuilder(builder: (context, kisit) {
                final adet = (kisit.maxWidth / 12).floor();
                return Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: List.generate(
                      adet,
                      (_) => Container(
                          width: 6, height: 2, color: Renkler.kenar)),
                );
              }),
            ),
          ),
          for (final sol in [true, false])
            Positioned(
              left: sol ? -12 : null,
              right: sol ? null : -12,
              top: 0,
              child: Container(
                width: 24,
                height: 24,
                decoration: const BoxDecoration(
                    color: Renkler.yesil, shape: BoxShape.circle),
              ),
            ),
        ],
      ),
    );
  }
}
