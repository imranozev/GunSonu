import 'package:flutter/material.dart';

import '../../core/tema.dart';
import '../../data/ilan_api.dart';
import '../../data/isletme_api.dart';
import '../../models/isletme.dart';
import 'ilan_ekle_ekrani.dart';
import 'qr_okut_ekrani.dart';

/// İşletmenin ana ekranı: bu ayın raporu, ilanları, ürün ekleme ve QR okutma.
class IsletmePaneliEkrani extends StatefulWidget {
  final IsletmeApi? api;

  const IsletmePaneliEkrani({super.key, this.api});

  @override
  State<IsletmePaneliEkrani> createState() => _IsletmePaneliEkraniState();
}

class _IsletmePaneliEkraniState extends State<IsletmePaneliEkrani> {
  late final IsletmeApi _api = widget.api ?? IsletmeApi();
  AylikRapor? _rapor;
  List<IsletmeIlani> _ilanlar = const [];
  String? _hata;
  bool _yukleniyor = true;

  @override
  void initState() {
    super.initState();
    _yukle();
  }

  Future<void> _yukle() async {
    setState(() {
      _yukleniyor = true;
      _hata = null;
    });
    try {
      final sonuc = await Future.wait([_api.rapor(), _api.ilanlarim()]);
      if (!mounted) return;
      setState(() {
        _rapor = sonuc[0] as AylikRapor;
        _ilanlar = sonuc[1] as List<IsletmeIlani>;
      });
    } on ApiHatasi catch (h) {
      if (mounted) setState(() => _hata = h.mesaj);
    } finally {
      if (mounted) setState(() => _yukleniyor = false);
    }
  }

  Future<void> _git(Widget ekran) async {
    await Navigator.of(context).push(MaterialPageRoute(builder: (_) => ekran));
    _yukle();
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('İşletme paneli')),
      body: RefreshIndicator(
        onRefresh: _yukle,
        child: ListView(
          padding: const EdgeInsets.all(20),
          children: [
            Row(children: [
              Expanded(
                child: FilledButton.icon(
                  style: FilledButton.styleFrom(backgroundColor: Renkler.turuncu),
                  onPressed: () => _git(IlanEkleEkrani(api: widget.api)),
                  icon: const Icon(Icons.add),
                  label: const Text('Ürün ekle'),
                ),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: FilledButton.icon(
                  onPressed: () => _git(QrOkutEkrani(api: widget.api)),
                  icon: const Icon(Icons.qr_code_scanner),
                  label: const Text('QR okut'),
                ),
              ),
            ]),
            const SizedBox(height: 20),
            if (_yukleniyor && _rapor == null)
              const Center(child: CircularProgressIndicator())
            else if (_hata != null)
              Text(_hata!, style: const TextStyle(color: Color(0xFFB5483A)))
            else ...[
              if (_rapor != null) _RaporKarti(rapor: _rapor!),
              const SizedBox(height: 20),
              const Text('İlanlarım',
                  style: TextStyle(fontSize: 18, fontWeight: FontWeight.w800)),
              const SizedBox(height: 8),
              if (_ilanlar.isEmpty)
                const Text('Henüz ilan yok.',
                    style: TextStyle(color: Renkler.metinSoluk)),
              for (final i in _ilanlar)
                Card(
                  child: ListTile(
                    title: Text(i.urunAdi,
                        style: const TextStyle(fontWeight: FontWeight.w700)),
                    subtitle: Text(
                        '${i.durumMetni} · ${i.kalanAdet}/${i.toplamAdet} kaldı · '
                        '${i.bekleyenAdet} bekliyor · ${i.teslimEdilenAdet} teslim'),
                    trailing: Icon(Icons.circle,
                        size: 12,
                        color: i.durum == 'yayinda'
                            ? Renkler.yesil
                            : Renkler.metinSoluk),
                  ),
                ),
            ],
          ],
        ),
      ),
    );
  }
}

class _RaporKarti extends StatelessWidget {
  final AylikRapor rapor;

  const _RaporKarti({required this.rapor});

  @override
  Widget build(BuildContext context) {
    Widget kutu(String deger, String ad) => Expanded(
          child: Column(children: [
            Text(deger,
                style: const TextStyle(
                    fontSize: 22, fontWeight: FontWeight.w800, color: Renkler.yesil)),
            Text(ad,
                textAlign: TextAlign.center,
                style: const TextStyle(fontSize: 12, color: Renkler.metinSoluk)),
          ]),
        );
    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: Renkler.yesilAcik,
        borderRadius: BorderRadius.circular(16),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text('Bu ay (${rapor.ay})',
              style: const TextStyle(fontWeight: FontWeight.w700)),
          const SizedBox(height: 12),
          Row(children: [
            kutu('${rapor.teslimEdilenUrun}', 'bağışlanan\nürün'),
            kutu('%${rapor.kurtarmaOrani.toStringAsFixed(0)}', 'kurtarma\noranı'),
            kutu(rapor.ortalamaPuan?.toStringAsFixed(1) ?? '–', 'ortalama\npuan'),
          ]),
          const SizedBox(height: 12),
          Text(
            '${rapor.ilanSayisi} ilan · ${rapor.paylasilanUrun} ürün paylaşıldı · '
            '${rapor.gelinmeyenUrun} gelinmedi · ${rapor.kalanUrun} kimse almadı'
            '${rapor.sikayetSayisi > 0 ? ' · ${rapor.sikayetSayisi} şikâyet' : ''}',
            style: const TextStyle(fontSize: 13, color: Renkler.metinSoluk),
          ),
        ],
      ),
    );
  }
}
