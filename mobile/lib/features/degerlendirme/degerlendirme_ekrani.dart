import 'package:flutter/material.dart';

import '../../core/tema.dart';
import '../../data/ilan_api.dart';
import '../../data/rezervasyon_api.dart';
import '../../models/rezervasyon.dart';

/// Teslim alınan ürün puanlanır; süresi dolan rezervasyonda (işletme ürünü
/// vermediyse) yalnızca şikâyet açılabilir.
class DegerlendirmeEkrani extends StatefulWidget {
  final Rezervasyon rezervasyon;
  final RezervasyonApi? api;

  const DegerlendirmeEkrani({super.key, required this.rezervasyon, this.api});

  @override
  State<DegerlendirmeEkrani> createState() => _DegerlendirmeEkraniState();
}

class _DegerlendirmeEkraniState extends State<DegerlendirmeEkrani> {
  late final RezervasyonApi _api = widget.api ?? RezervasyonApi();
  final _yorum = TextEditingController();
  late bool _sikayet = widget.rezervasyon.durum != 'teslim';
  int _puan = 5;
  bool _gonderiliyor = false;
  String? _hata;

  bool get _yalnizSikayet => widget.rezervasyon.durum != 'teslim';

  @override
  void dispose() {
    _yorum.dispose();
    super.dispose();
  }

  Future<void> _gonder() async {
    setState(() {
      _gonderiliyor = true;
      _hata = null;
    });
    try {
      await _api.degerlendir(widget.rezervasyon.id,
          puan: _sikayet ? 1 : _puan, yorum: _yorum.text, sikayet: _sikayet);
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(SnackBar(
          content: Text(_sikayet
              ? 'Şikâyetiniz iletildi, yönetim inceleyecek.'
              : 'Teşekkürler, değerlendirmeniz kaydedildi.')));
      Navigator.of(context).pop(true);
    } on ApiHatasi catch (h) {
      if (mounted) setState(() => _hata = h.mesaj);
    } finally {
      if (mounted) setState(() => _gonderiliyor = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final r = widget.rezervasyon;
    return Scaffold(
      appBar: AppBar(title: Text(_sikayet ? 'Şikâyet' : 'Değerlendir')),
      body: ListView(
        padding: const EdgeInsets.all(20),
        children: [
          Text('${r.adet} × ${r.urunAdi}',
              style: const TextStyle(fontSize: 20, fontWeight: FontWeight.w800)),
          Text('${r.isletmeAdi} · ${r.durumMetni}',
              style: const TextStyle(color: Renkler.metinSoluk)),
          const SizedBox(height: 20),
          if (!_yalnizSikayet)
            SwitchListTile(
              contentPadding: EdgeInsets.zero,
              value: _sikayet,
              onChanged: (v) => setState(() => _sikayet = v),
              title: const Text('Bir sorun yaşadım (şikâyet)'),
            ),
          if (!_sikayet) ...[
            const Text('Puanınız'),
            Row(children: [
              for (var i = 1; i <= 5; i++)
                IconButton(
                  tooltip: '$i yıldız',
                  onPressed: () => setState(() => _puan = i),
                  icon: Icon(i <= _puan ? Icons.star : Icons.star_border,
                      color: Renkler.turuncu, size: 34),
                ),
            ]),
          ],
          const SizedBox(height: 8),
          TextField(
            controller: _yorum,
            maxLines: 4,
            maxLength: 500,
            decoration: InputDecoration(
              labelText: _sikayet ? 'Ne oldu? (en az 10 karakter)' : 'Yorum (isteğe bağlı)',
              alignLabelWithHint: true,
            ),
          ),
          if (_hata != null)
            Padding(
              padding: const EdgeInsets.only(bottom: 12),
              child: Text(_hata!, style: const TextStyle(color: Color(0xFFB5483A))),
            ),
          FilledButton(
            onPressed: _gonderiliyor ? null : _gonder,
            child: Text(_sikayet ? 'Şikâyeti gönder' : 'Gönder'),
          ),
          const SizedBox(height: 8),
          const Text('İşletmeye adınız gösterilmez.',
              textAlign: TextAlign.center,
              style: TextStyle(fontSize: 12, color: Renkler.metinSoluk)),
        ],
      ),
    );
  }
}
