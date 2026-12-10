import 'package:flutter/material.dart';

import '../../core/bilesenler.dart';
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
          padding: const EdgeInsets.fromLTRB(16, 4, 16, 24),
          children: [
            Row(children: [
              Expanded(
                child: _EylemKutusu(
                  ikon: Icons.add_circle_outline,
                  metin: 'Ürün ekle',
                  renk: Renkler.turuncu,
                  onTap: () => _git(IlanEkleEkrani(api: widget.api)),
                ),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: _EylemKutusu(
                  ikon: Icons.qr_code_scanner,
                  metin: 'QR okut',
                  renk: Renkler.yesil,
                  onTap: () => _git(QrOkutEkrani(api: widget.api)),
                ),
              ),
            ]),
            const SizedBox(height: 18),
            if (_yukleniyor && _rapor == null)
              const Padding(
                padding: EdgeInsets.all(32),
                child: Center(child: CircularProgressIndicator()),
              )
            else if (_hata != null)
              BilgiBandi(_hata!)
            else ...[
              if (_rapor != null) _RaporKarti(rapor: _rapor!),
              const SizedBox(height: 10),
              BolumBasligi('İlanlarım',
                  sag: Rozet('${_ilanlar.length} ilan',
                      arkaPlan: Renkler.turuncuAcik, renk: Renkler.turuncu)),
              if (_ilanlar.isEmpty)
                const BosDurum(
                  ikon: Icons.inventory_2_outlined,
                  baslik: 'Henüz ilan yok.',
                  aciklama: 'Gün sonunda kalan ürünlerini “Ürün ekle” ile paylaş.',
                ),
              for (final i in _ilanlar) _IlanSatiri(ilan: i),
            ],
          ],
        ),
      ),
    );
  }
}

class _EylemKutusu extends StatelessWidget {
  final IconData ikon;
  final String metin;
  final Color renk;
  final VoidCallback onTap;

  const _EylemKutusu(
      {required this.ikon,
      required this.metin,
      required this.renk,
      required this.onTap});

  @override
  Widget build(BuildContext context) {
    return Material(
      color: renk,
      borderRadius: BorderRadius.circular(20),
      child: InkWell(
        borderRadius: BorderRadius.circular(20),
        onTap: onTap,
        child: Padding(
          padding: const EdgeInsets.symmetric(vertical: 18),
          child: Column(children: [
            Icon(ikon, color: Colors.white, size: 30),
            const SizedBox(height: 6),
            Text(metin,
                style: const TextStyle(
                    color: Colors.white,
                    fontWeight: FontWeight.w800,
                    fontSize: 15)),
          ]),
        ),
      ),
    );
  }
}

class _IlanSatiri extends StatelessWidget {
  final IsletmeIlani ilan;

  const _IlanSatiri({required this.ilan});

  @override
  Widget build(BuildContext context) {
    final yayinda = ilan.durum == 'yayinda';
    final oran = ilan.toplamAdet == 0
        ? 0.0
        : (ilan.toplamAdet - ilan.kalanAdet) / ilan.toplamAdet;
    return Padding(
      padding: const EdgeInsets.only(bottom: 10),
      child: Kutu(
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(children: [
              Expanded(
                child: Text(ilan.urunAdi,
                    style: const TextStyle(
                        fontWeight: FontWeight.w800, fontSize: 16)),
              ),
              Rozet(ilan.durumMetni,
                  arkaPlan: yayinda ? Renkler.yesilAcik : const Color(0xFFEDEAE3),
                  renk: yayinda ? Renkler.yesil : Renkler.metinSoluk),
            ]),
            const SizedBox(height: 10),
            LinearProgressIndicator(
              value: oran.clamp(0, 1).toDouble(),
              minHeight: 8,
              borderRadius: BorderRadius.circular(4),
            ),
            const SizedBox(height: 8),
            Text(
                '${ilan.kalanAdet}/${ilan.toplamAdet} kaldı · '
                '${ilan.bekleyenAdet} bekliyor · ${ilan.teslimEdilenAdet} teslim',
                style: const TextStyle(color: Renkler.metinSoluk, fontSize: 13)),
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
          child: Container(
            padding: const EdgeInsets.symmetric(vertical: 12),
            decoration: BoxDecoration(
              color: const Color(0x1FFFFFFF),
              borderRadius: BorderRadius.circular(14),
            ),
            child: Column(children: [
              Text(deger,
                  style: const TextStyle(
                      fontSize: 24,
                      fontWeight: FontWeight.w800,
                      color: Colors.white)),
              const SizedBox(height: 2),
              Text(ad,
                  textAlign: TextAlign.center,
                  style: const TextStyle(fontSize: 12, color: Colors.white70)),
            ]),
          ),
        );
    return Container(
      padding: const EdgeInsets.all(18),
      decoration: BoxDecoration(
        gradient: const LinearGradient(
          colors: [Renkler.yesil, Renkler.yesilKoyu],
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
        ),
        borderRadius: BorderRadius.circular(22),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(children: [
            const Icon(Icons.insights, color: Colors.white, size: 20),
            const SizedBox(width: 8),
            Text('Bu ay (${rapor.ay})',
                style: const TextStyle(
                    color: Colors.white,
                    fontWeight: FontWeight.w800,
                    fontSize: 16)),
          ]),
          const SizedBox(height: 14),
          Row(children: [
            kutu('${rapor.teslimEdilenUrun}', 'bağışlanan\nürün'),
            const SizedBox(width: 8),
            kutu('%${rapor.kurtarmaOrani.toStringAsFixed(0)}', 'kurtarma\noranı'),
            const SizedBox(width: 8),
            kutu(rapor.ortalamaPuan?.toStringAsFixed(1) ?? '–', 'ortalama\npuan'),
          ]),
          const SizedBox(height: 14),
          Text(
            '${rapor.ilanSayisi} ilan · ${rapor.paylasilanUrun} ürün paylaşıldı · '
            '${rapor.gelinmeyenUrun} gelinmedi · ${rapor.kalanUrun} kimse almadı'
            '${rapor.sikayetSayisi > 0 ? ' · ${rapor.sikayetSayisi} şikâyet' : ''}',
            style: const TextStyle(fontSize: 13, color: Colors.white70),
          ),
        ],
      ),
    );
  }
}
