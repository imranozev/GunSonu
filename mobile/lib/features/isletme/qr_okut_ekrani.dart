import 'package:flutter/material.dart';
import 'package:mobile_scanner/mobile_scanner.dart';

import '../../core/bilesenler.dart';
import '../../data/ilan_api.dart';
import '../../data/isletme_api.dart';

/// İşletme, alıcının telefonundaki QR kodu okutarak teslimi kaydeder.
/// Kamera yoksa (web, izin reddi) kod elle girilebilir.
class QrOkutEkrani extends StatefulWidget {
  final IsletmeApi? api;
  final bool kameraKullan;

  const QrOkutEkrani({super.key, this.api, this.kameraKullan = true});

  @override
  State<QrOkutEkrani> createState() => _QrOkutEkraniState();
}

class _QrOkutEkraniState extends State<QrOkutEkrani> {
  late final IsletmeApi _api = widget.api ?? IsletmeApi();
  final _kod = TextEditingController();
  bool _isleniyor = false;
  String? _sonuc;
  bool _basarili = false;

  @override
  void dispose() {
    _kod.dispose();
    super.dispose();
  }

  Future<void> _teslimAl(String kod) async {
    if (_isleniyor || kod.trim().isEmpty) return;
    setState(() => _isleniyor = true);
    try {
      final urun = await _api.teslimAl(kod);
      if (!mounted) return;
      setState(() {
        _basarili = true;
        _sonuc = 'Teslim edildi: $urun';
      });
      _kod.clear();
    } on ApiHatasi catch (h) {
      if (!mounted) return;
      setState(() {
        _basarili = false;
        _sonuc = h.mesaj;
      });
    } finally {
      if (mounted) setState(() => _isleniyor = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('QR okut')),
      body: ListView(
        padding: const EdgeInsets.all(20),
        children: [
          if (widget.kameraKullan)
            ClipRRect(
              borderRadius: BorderRadius.circular(24),
              child: SizedBox(
                height: 300,
                child: MobileScanner(
                  onDetect: (yakalanan) {
                    final deger = yakalanan.barcodes.firstOrNull?.rawValue;
                    if (deger != null) _teslimAl(deger);
                  },
                  errorBuilder: (_, __) => const Center(
                    child: Text('Kamera açılamadı, kodu aşağıya yazın.',
                        textAlign: TextAlign.center),
                  ),
                ),
              ),
            ),
          const SizedBox(height: 16),
          if (_sonuc != null)
            Padding(
              padding: const EdgeInsets.only(bottom: 16),
              child: BilgiBandi(_sonuc!, basarili: _basarili),
            ),
          TextField(
            controller: _kod,
            decoration: const InputDecoration(
                labelText: 'Ya da kodu elle girin',
                prefixIcon: Icon(Icons.keyboard)),
            onSubmitted: _teslimAl,
          ),
          const SizedBox(height: 12),
          FilledButton.icon(
            onPressed: _isleniyor ? null : () => _teslimAl(_kod.text),
            icon: const Icon(Icons.check_circle_outline),
            label: const Text('Teslim et'),
          ),
        ],
      ),
    );
  }
}
