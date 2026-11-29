import 'dart:async';

import 'package:flutter/material.dart';
import 'package:qr_flutter/qr_flutter.dart';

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
    return 'Kalan süre $dk:$sn';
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
    return Scaffold(
      appBar: AppBar(title: const Text('Teslim kodun')),
      body: ListView(
        padding: const EdgeInsets.all(24),
        children: [
          Center(
            child: QrImageView(
              data: r.qrKodu,
              version: QrVersions.auto,
              size: 220,
            ),
          ),
          const SizedBox(height: 16),
          Text(r.isletmeAdi,
              textAlign: TextAlign.center,
              style:
                  const TextStyle(fontSize: 20, fontWeight: FontWeight.w800)),
          const SizedBox(height: 4),
          Text('${r.adet} × ${r.urunAdi}',
              textAlign: TextAlign.center,
              style: const TextStyle(color: Renkler.metinSoluk)),
          const SizedBox(height: 16),
          Container(
            padding: const EdgeInsets.symmetric(vertical: 12),
            decoration: BoxDecoration(
              color: Renkler.turuncuAcik,
              borderRadius: BorderRadius.circular(12),
            ),
            child: Text(_kalanSure,
                textAlign: TextAlign.center,
                style: const TextStyle(
                    color: Renkler.turuncu,
                    fontSize: 18,
                    fontWeight: FontWeight.w800)),
          ),
          const SizedBox(height: 16),
          const Text(
            'Kodu kasadaki görevliye göster.\nGelemeyeceksen iptal et ki ürün başkasına geçsin.',
            textAlign: TextAlign.center,
            style: TextStyle(color: Renkler.metinSoluk),
          ),
          const SizedBox(height: 24),
          if (r.aktif)
            OutlinedButton(
              onPressed: _iptalEdiliyor ? null : _iptalEt,
              child: const Text('Rezervasyonu iptal et'),
            ),
        ],
      ),
    );
  }
}
