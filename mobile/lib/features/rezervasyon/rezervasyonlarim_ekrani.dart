import 'package:flutter/material.dart';

import '../../core/bilesenler.dart';
import '../../core/tema.dart';
import '../../data/ilan_api.dart';
import '../../data/rezervasyon_api.dart';
import '../../models/rezervasyon.dart';
import '../degerlendirme/degerlendirme_ekrani.dart';
import 'qr_ekrani.dart';

class RezervasyonlarimEkrani extends StatefulWidget {
  final RezervasyonApi? api;

  const RezervasyonlarimEkrani({super.key, this.api});

  @override
  State<RezervasyonlarimEkrani> createState() => _RezervasyonlarimEkraniState();
}

class _RezervasyonlarimEkraniState extends State<RezervasyonlarimEkrani> {
  late final RezervasyonApi _api = widget.api ?? RezervasyonApi();
  List<Rezervasyon> _liste = const [];
  String? _hata;
  bool _yukleniyor = true;

  @override
  void initState() {
    super.initState();
    _yukle();
  }

  Future<void> _yukle() async {
    setState(() => _yukleniyor = true);
    try {
      final liste = await _api.benimkiler();
      if (!mounted) return;
      setState(() {
        _liste = liste;
        _hata = null;
      });
    } on ApiHatasi catch (hata) {
      if (mounted) setState(() => _hata = hata.mesaj);
    } finally {
      if (mounted) setState(() => _yukleniyor = false);
    }
  }

  Future<void> _ac(Rezervasyon r) async {
    await Navigator.of(context)
        .push(MaterialPageRoute(builder: (_) => QrEkrani(rezervasyon: r)));
    _yukle(); // iptal edilmiş olabilir
  }

  Future<void> _degerlendir(Rezervasyon r) async {
    await Navigator.of(context).push(MaterialPageRoute(
        builder: (_) => DegerlendirmeEkrani(rezervasyon: r, api: widget.api)));
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('Rezervasyonlarım'),
        actions: [
          IconButton(
            tooltip: 'Yenile',
            icon: const Icon(Icons.refresh),
            onPressed: _yukleniyor ? null : _yukle,
          ),
        ],
      ),
      body: RefreshIndicator(onRefresh: _yukle, child: _icerik()),
    );
  }

  Widget _icerik() {
    if (_yukleniyor && _liste.isEmpty) {
      return const Center(child: CircularProgressIndicator());
    }
    if (_hata != null || _liste.isEmpty) {
      return ListView(children: [
        BosDurum(
          ikon: _hata != null
              ? Icons.cloud_off_outlined
              : Icons.confirmation_number_outlined,
          baslik: _hata ?? 'Henüz rezervasyonun yok.',
          aciklama: _hata != null
              ? 'Aşağı çekerek yeniden deneyebilirsin.'
              : 'Haritadan yakınındaki bir ürünü ayırttığında burada görünür.',
        ),
      ]);
    }
    final aktifler = _liste.where((r) => r.aktif).toList();
    final gecmis = _liste.where((r) => !r.aktif).toList();
    return ListView(
      padding: const EdgeInsets.fromLTRB(16, 4, 16, 24),
      children: [
        if (aktifler.isNotEmpty) ...[
          const BolumBasligi('Teslim bekleyenler'),
          for (final r in aktifler) _AktifKart(r: r, onTap: () => _ac(r)),
        ],
        if (gecmis.isNotEmpty) ...[
          const BolumBasligi('Geçmiş'),
          for (final r in gecmis)
            _GecmisKart(
              r: r,
              onDegerlendir: () => _degerlendir(r),
            ),
        ],
      ],
    );
  }
}

class _AktifKart extends StatelessWidget {
  final Rezervasyon r;
  final VoidCallback onTap;

  const _AktifKart({required this.r, required this.onTap});

  @override
  Widget build(BuildContext context) {
    final kalan = r.sonGecerlilik.difference(DateTime.now()).inMinutes;
    return Padding(
      padding: const EdgeInsets.only(bottom: 12),
      child: Material(
        borderRadius: BorderRadius.circular(20),
        clipBehavior: Clip.antiAlias,
        child: Ink(
          decoration: const BoxDecoration(
            gradient: LinearGradient(
              colors: [Renkler.yesil, Renkler.yesilKoyu],
              begin: Alignment.topLeft,
              end: Alignment.bottomRight,
            ),
          ),
          child: InkWell(
            onTap: onTap,
            child: Padding(
              padding: const EdgeInsets.all(16),
              child: Row(children: [
                Container(
                  width: 52,
                  height: 52,
                  decoration: BoxDecoration(
                    color: Colors.white,
                    borderRadius: BorderRadius.circular(14),
                  ),
                  child: const Icon(Icons.qr_code_2,
                      color: Renkler.yesil, size: 32),
                ),
                const SizedBox(width: 14),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text('${r.adet} × ${r.urunAdi}',
                          style: const TextStyle(
                              color: Colors.white,
                              fontWeight: FontWeight.w800,
                              fontSize: 16)),
                      Text('${r.isletmeAdi} · ${r.durumMetni}',
                          style: const TextStyle(color: Colors.white70)),
                      const SizedBox(height: 6),
                      Rozet('$kalan dk kaldı · Kodu göster',
                          arkaPlan: const Color(0x33FFFFFF),
                          renk: Colors.white,
                          ikon: Icons.timer_outlined),
                    ],
                  ),
                ),
                const Icon(Icons.chevron_right, color: Colors.white),
              ]),
            ),
          ),
        ),
      ),
    );
  }
}

class _GecmisKart extends StatelessWidget {
  final Rezervasyon r;
  final VoidCallback onDegerlendir;

  const _GecmisKart({required this.r, required this.onDegerlendir});

  @override
  Widget build(BuildContext context) {
    final (arka, renk, ikon) = switch (r.durum) {
      'teslim' => (Renkler.yesilAcik, Renkler.yesil, Icons.check_circle_outline),
      'iptal' => (const Color(0xFFEDEAE3), Renkler.metinSoluk, Icons.block),
      _ => (Renkler.kirmiziAcik, Renkler.kirmizi, Icons.timer_off_outlined),
    };
    final eylem = switch (r.durum) {
      'teslim' => 'Değerlendir',
      'suresi_doldu' => 'Şikâyet',
      _ => null,
    };
    return Padding(
      padding: const EdgeInsets.only(bottom: 10),
      child: Kutu(
        padding: const EdgeInsets.fromLTRB(14, 12, 8, 12),
        child: Row(children: [
          IkonBalonu(ikon, arkaPlan: arka, renk: renk),
          const SizedBox(width: 12),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text('${r.adet} × ${r.urunAdi}',
                    style: const TextStyle(
                        fontWeight: FontWeight.w800, fontSize: 15)),
                Text('${r.isletmeAdi} · ${r.durumMetni}',
                    style: const TextStyle(
                        color: Renkler.metinSoluk, fontSize: 13)),
              ],
            ),
          ),
          if (eylem != null)
            TextButton(
              style: TextButton.styleFrom(
                foregroundColor:
                    r.durum == 'teslim' ? Renkler.yesil : Renkler.kirmizi,
              ),
              onPressed: onDegerlendir,
              child: Text(eylem),
            ),
        ]),
      ),
    );
  }
}
