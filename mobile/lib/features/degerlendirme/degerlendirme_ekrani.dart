import 'package:flutter/material.dart';

import '../../core/bilesenler.dart';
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
        padding: const EdgeInsets.fromLTRB(20, 4, 20, 24),
        children: [
          Kutu(
            child: Row(children: [
              IkonBalonu(
                  _sikayet ? Icons.report_gmailerrorred : Icons.shopping_bag_outlined,
                  arkaPlan: _sikayet ? Renkler.kirmiziAcik : Renkler.turuncuAcik,
                  renk: _sikayet ? Renkler.kirmizi : Renkler.turuncu,
                  boyut: 52),
              const SizedBox(width: 14),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text('${r.adet} × ${r.urunAdi}',
                        style: const TextStyle(
                            fontSize: 18, fontWeight: FontWeight.w800)),
                    Text('${r.isletmeAdi} · ${r.durumMetni}',
                        style: const TextStyle(color: Renkler.metinSoluk)),
                  ],
                ),
              ),
            ]),
          ),
          const SizedBox(height: 16),
          if (!_yalnizSikayet)
            Kutu(
              padding: const EdgeInsets.symmetric(horizontal: 6),
              child: SwitchListTile(
                value: _sikayet,
                onChanged: (v) => setState(() => _sikayet = v),
                title: const Text('Bir sorun yaşadım (şikâyet)',
                    style: TextStyle(fontWeight: FontWeight.w600)),
              ),
            ),
          if (!_sikayet) ...[
            const SizedBox(height: 16),
            Kutu(
              child: Column(children: [
                const Text('Puanınız',
                    style: TextStyle(
                        fontWeight: FontWeight.w800,
                        fontSize: 16,
                        color: Renkler.yesilKoyu)),
                const SizedBox(height: 6),
                Row(
                  mainAxisAlignment: MainAxisAlignment.center,
                  children: [
                    for (var i = 1; i <= 5; i++)
                      IconButton(
                        tooltip: '$i yıldız',
                        onPressed: () => setState(() => _puan = i),
                        icon: Icon(i <= _puan ? Icons.star : Icons.star_border,
                            color: Renkler.turuncu, size: 38),
                      ),
                  ],
                ),
                Text(
                    const ['', 'Kötü', 'İdare eder', 'İyi', 'Çok iyi', 'Harika!'][_puan],
                    style: const TextStyle(
                        color: Renkler.turuncu, fontWeight: FontWeight.w700)),
              ]),
            ),
          ],
          const SizedBox(height: 16),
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
              child: BilgiBandi(_hata!),
            ),
          FilledButton.icon(
            style: _sikayet
                ? FilledButton.styleFrom(backgroundColor: Renkler.kirmizi)
                : null,
            onPressed: _gonderiliyor ? null : _gonder,
            icon: Icon(_sikayet ? Icons.flag_outlined : Icons.send_outlined),
            label: Text(_sikayet ? 'Şikâyeti gönder' : 'Gönder'),
          ),
          const SizedBox(height: 10),
          const Row(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              Icon(Icons.visibility_off_outlined,
                  size: 14, color: Renkler.metinSoluk),
              SizedBox(width: 6),
              Text('İşletmeye adınız gösterilmez.',
                  style: TextStyle(fontSize: 12, color: Renkler.metinSoluk)),
            ],
          ),
        ],
      ),
    );
  }
}
