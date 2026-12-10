import 'package:flutter/material.dart';

import '../../core/ayarlar.dart';
import '../../core/bilesenler.dart';
import '../../core/tema.dart';
import '../../data/ilan_api.dart';
import '../../data/rezervasyon_api.dart';
import '../../models/ilan.dart';
import '../rezervasyon/qr_ekrani.dart';
import 'widgets/ilan_karti.dart';

class IlanDetayEkrani extends StatefulWidget {
  final Ilan ilan;
  final RezervasyonApi? api;

  const IlanDetayEkrani({super.key, required this.ilan, this.api});

  @override
  State<IlanDetayEkrani> createState() => _IlanDetayEkraniState();
}

class _IlanDetayEkraniState extends State<IlanDetayEkrani> {
  late final RezervasyonApi _api = widget.api ?? RezervasyonApi();
  int _adet = 1;
  bool _gonderiliyor = false;

  int get _ustSinir => widget.ilan.kisiBasiLimit < widget.ilan.kalanAdet
      ? widget.ilan.kisiBasiLimit
      : widget.ilan.kalanAdet;

  Future<void> _ayirt() async {
    setState(() => _gonderiliyor = true);
    try {
      final rezervasyon = await _api.olustur(widget.ilan, _adet);
      if (!mounted) return;
      Navigator.of(context).pushReplacement(
        MaterialPageRoute(builder: (_) => QrEkrani(rezervasyon: rezervasyon)),
      );
    } on ApiHatasi catch (hata) {
      if (!mounted) return;
      // Sunucunun cevabı: ör. "Ürün tükendi", "Günlük rezervasyon limiti (2) doldu"
      ScaffoldMessenger.of(context)
          .showSnackBar(SnackBar(content: Text(hata.mesaj)));
    } finally {
      if (mounted) setState(() => _gonderiliyor = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final ilan = widget.ilan;
    return Scaffold(
      extendBodyBehindAppBar: true,
      appBar: AppBar(
        backgroundColor: Colors.transparent,
        leading: Padding(
          padding: const EdgeInsets.all(8),
          child: Material(
            color: Colors.white,
            shape: const CircleBorder(),
            child: BackButton(onPressed: () => Navigator.of(context).maybePop()),
          ),
        ),
      ),
      body: ListView(
        padding: EdgeInsets.zero,
        children: [
          SizedBox(
            height: 260,
            child: Stack(fit: StackFit.expand, children: [
              Container(
                decoration: const BoxDecoration(
                  gradient: LinearGradient(
                    colors: [Renkler.turuncuAcik, Color(0xFFF6D3AE)],
                    begin: Alignment.topLeft,
                    end: Alignment.bottomRight,
                  ),
                ),
                alignment: Alignment.center,
                child: ilan.fotoUrl == null
                    ? Icon(kategoriIkonu(ilan.kategori),
                        size: 110, color: Renkler.turuncu)
                    : Image.network(
                        sunucuAdresi(ilan.fotoUrl!),
                        height: 260,
                        width: double.infinity,
                        fit: BoxFit.cover,
                        errorBuilder: (_, __, ___) => Icon(
                            kategoriIkonu(ilan.kategori),
                            size: 110,
                            color: Renkler.turuncu),
                      ),
              ),
            ]),
          ),
          Transform.translate(
            offset: const Offset(0, -24),
            child: Container(
              decoration: const BoxDecoration(
                color: Renkler.zemin,
                borderRadius: BorderRadius.vertical(top: Radius.circular(28)),
              ),
              padding: const EdgeInsets.fromLTRB(20, 24, 20, 8),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Rozet('${ilan.kalanAdet} adet kaldı',
                      arkaPlan: Renkler.turuncuAcik,
                      renk: Renkler.turuncu,
                      ikon: Icons.local_fire_department_outlined),
                  const SizedBox(height: 10),
                  Text(ilan.urunAdi,
                      style: const TextStyle(
                          fontSize: 26,
                          fontWeight: FontWeight.w800,
                          color: Renkler.yesilKoyu,
                          letterSpacing: -0.4)),
                  const SizedBox(height: 14),
                  Kutu(
                    padding: const EdgeInsets.all(14),
                    child: Row(children: [
                      const IkonBalonu(Icons.storefront_outlined),
                      const SizedBox(width: 12),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(ilan.isletmeAdi,
                                style: const TextStyle(
                                    fontWeight: FontWeight.w800, fontSize: 15)),
                            Text('${ilan.mesafeMetni} · ${ilan.adres}',
                                style: const TextStyle(
                                    color: Renkler.metinSoluk, fontSize: 13)),
                          ],
                        ),
                      ),
                    ]),
                  ),
                  const SizedBox(height: 12),
                  Row(children: [
                    Expanded(
                      child: _BilgiKutusu(
                          ikon: Icons.schedule,
                          baslik: 'Teslim saati',
                          deger:
                              '${saatMetni(ilan.teslimBaslangic)} – ${saatMetni(ilan.teslimBitis)}'),
                    ),
                    const SizedBox(width: 10),
                    Expanded(
                      child: _BilgiKutusu(
                          ikon: Icons.person_outline,
                          baslik: 'Kişi başı en fazla',
                          deger: '${ilan.kisiBasiLimit} adet'),
                    ),
                    const SizedBox(width: 10),
                    Expanded(
                      child: _BilgiKutusu(
                          ikon: Icons.event_outlined,
                          baslik: 'Son tüketim',
                          deger: tarihMetni(ilan.sonTuketimTarihi)),
                    ),
                  ]),
                  const SizedBox(height: 12),
                  const Row(children: [
                    Icon(Icons.lock_clock_outlined,
                        size: 16, color: Renkler.metinSoluk),
                    SizedBox(width: 6),
                    Expanded(
                      child: Text(
                          'Ayırdığın ürün 60 dakika senin adına saklanır.',
                          style: TextStyle(
                              color: Renkler.metinSoluk, fontSize: 13)),
                    ),
                  ]),
                ],
              ),
            ),
          ),
        ],
      ),
      bottomNavigationBar: Container(
        decoration: const BoxDecoration(
          color: Colors.white,
          border: Border(top: BorderSide(color: Renkler.kenar)),
        ),
        padding: const EdgeInsets.fromLTRB(20, 12, 20, 12),
        child: SafeArea(
          top: false,
          child: Row(children: [
            _AdetDugmesi(
              ikon: Icons.remove,
              onTap: _adet > 1 ? () => setState(() => _adet--) : null,
            ),
            SizedBox(
              width: 40,
              child: Text('$_adet',
                  textAlign: TextAlign.center,
                  style: const TextStyle(
                      fontSize: 20, fontWeight: FontWeight.w800)),
            ),
            _AdetDugmesi(
              ikon: Icons.add,
              onTap: _adet < _ustSinir ? () => setState(() => _adet++) : null,
            ),
            const SizedBox(width: 14),
            Expanded(
              child: FilledButton.icon(
                onPressed:
                    ilan.kalanAdet > 0 && !_gonderiliyor ? _ayirt : null,
                icon: _gonderiliyor
                    ? const SizedBox(
                        width: 18,
                        height: 18,
                        child: CircularProgressIndicator(
                            strokeWidth: 2.5, color: Colors.white))
                    : const Icon(Icons.bookmark_add_outlined),
                label: const Text('Ayırt (60 dk)'),
              ),
            ),
          ]),
        ),
      ),
    );
  }
}

class _BilgiKutusu extends StatelessWidget {
  final IconData ikon;
  final String baslik;
  final String deger;

  const _BilgiKutusu(
      {required this.ikon, required this.baslik, required this.deger});

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: Renkler.kenar),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Icon(ikon, size: 20, color: Renkler.turuncu),
          const SizedBox(height: 8),
          Text(baslik,
              style: const TextStyle(fontSize: 11, color: Renkler.metinSoluk)),
          const SizedBox(height: 2),
          Text(deger,
              style: const TextStyle(fontWeight: FontWeight.w800, fontSize: 13)),
        ],
      ),
    );
  }
}

class _AdetDugmesi extends StatelessWidget {
  final IconData ikon;
  final VoidCallback? onTap;

  const _AdetDugmesi({required this.ikon, this.onTap});

  @override
  Widget build(BuildContext context) {
    return IconButton.filledTonal(
      style: IconButton.styleFrom(
        backgroundColor: Renkler.yesilAcik,
        foregroundColor: Renkler.yesil,
        disabledBackgroundColor: const Color(0xFFEDEAE3),
      ),
      icon: Icon(ikon),
      onPressed: onTap,
    );
  }
}
