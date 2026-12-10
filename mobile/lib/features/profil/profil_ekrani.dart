import 'package:flutter/material.dart';

import '../../core/bilesenler.dart';
import '../../core/tema.dart';
import '../../data/ilan_api.dart';
import '../../data/kimlik_api.dart';
import '../../data/oturum.dart';
import '../../models/kullanici.dart';
import '../isletme/ilan_ekle_ekrani.dart';
import '../isletme/isletme_paneli_ekrani.dart';
import 'basvuru_ekrani.dart';
import 'giris_ekrani.dart';

class ProfilEkrani extends StatefulWidget {
  final Oturum? oturum;
  final KimlikApi? api;

  const ProfilEkrani({super.key, this.oturum, this.api});

  @override
  State<ProfilEkrani> createState() => _ProfilEkraniState();
}

class _ProfilEkraniState extends State<ProfilEkrani> {
  late final Oturum _oturum = widget.oturum ?? oturum;
  late final KimlikApi _api = widget.api ?? KimlikApi();

  /// Onay durumu / ihlal sayısı sunucuda değişmiş olabilir.
  Future<void> _yenile() async {
    final token = _oturum.token;
    if (token == null || token == gelistirmeTokeni) return;
    try {
      await _oturum.guncelle(await _api.ben(token));
    } on ApiHatasi catch (hata) {
      if (!mounted) return;
      ScaffoldMessenger.of(context)
          .showSnackBar(SnackBar(content: Text(hata.mesaj)));
    }
  }

  Future<void> _cikis() async {
    final onay = await showDialog<bool>(
      context: context,
      builder: (context) => AlertDialog(
        title: const Text('Çıkış yapılsın mı?'),
        actions: [
          TextButton(
              onPressed: () => Navigator.pop(context, false),
              child: const Text('Vazgeç')),
          TextButton(
              onPressed: () => Navigator.pop(context, true),
              child: const Text('Çıkış yap')),
        ],
      ),
    );
    if (onay == true) await _oturum.kapat();
  }

  @override
  Widget build(BuildContext context) {
    return ListenableBuilder(
      listenable: _oturum,
      builder: (context, _) {
        final kullanici = _oturum.kullanici;
        return Scaffold(
          appBar: AppBar(title: const Text('Profil')),
          body: RefreshIndicator(
            onRefresh: _yenile,
            child: ListView(
              padding: const EdgeInsets.fromLTRB(16, 4, 16, 24),
              children: [
                if (kullanici == null)
                  _GirisDavet(
                    onGiris: () => Navigator.of(context).push(MaterialPageRoute(
                      builder: (_) => GirisEkrani(oturum: _oturum, api: widget.api),
                    )),
                  )
                else
                  _HesapKarti(kullanici: kullanici),
                if (kullanici != null && kullanici.basvurabilir) ...[
                  const SizedBox(height: 14),
                  _BasvuruDavet(
                    reddedildi: kullanici.dogrulamaDurumu == 'reddedildi',
                    onBasvur: () => Navigator.of(context).push(MaterialPageRoute(
                      builder: (_) => BasvuruEkrani(oturum: _oturum, api: widget.api),
                    )),
                  ),
                ],
                if (kullanici != null && kullanici.rol == 'isletme') ...[
                  const SizedBox(height: 14),
                  _IsletmeKarti(
                    baslik: 'İşletme paneli',
                    aciklama: 'Ürün ekle, QR okut, aylık raporunu gör.',
                    ikon: Icons.storefront,
                    onTap: () => Navigator.of(context).push(
                      MaterialPageRoute(builder: (_) => const IsletmePaneliEkrani()),
                    ),
                  ),
                ],
                if (kullanici == null) ...[
                  const SizedBox(height: 14),
                  _IsletmeKarti(
                    baslik: 'İşletme misiniz?',
                    aciklama: 'Gün sonu ürününüzü paylaşın, israf olmasın.',
                    eylem: 'Gün sonu ürünü ekle',
                    ikon: Icons.add_business_outlined,
                    onTap: () => Navigator.of(context).push(
                      MaterialPageRoute(builder: (_) => const IlanEkleEkrani()),
                    ),
                  ),
                ],
                if (kullanici != null) ...[
                  const SizedBox(height: 24),
                  OutlinedButton.icon(
                    style: OutlinedButton.styleFrom(
                        foregroundColor: Renkler.kirmizi),
                    onPressed: _cikis,
                    icon: const Icon(Icons.logout),
                    label: const Text('Hesaptan çık'),
                  ),
                ],
              ],
            ),
          ),
        );
      },
    );
  }
}

class _IsletmeKarti extends StatelessWidget {
  final String baslik;
  final String aciklama;
  final String? eylem;
  final IconData ikon;
  final VoidCallback onTap;

  const _IsletmeKarti(
      {required this.baslik,
      required this.aciklama,
      required this.ikon,
      required this.onTap,
      this.eylem});

  @override
  Widget build(BuildContext context) {
    return Kutu(
      onTap: onTap,
      child: Row(children: [
        IkonBalonu(ikon,
            arkaPlan: Renkler.turuncuAcik, renk: Renkler.turuncu, boyut: 50),
        const SizedBox(width: 14),
        Expanded(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(baslik,
                  style: const TextStyle(
                      fontWeight: FontWeight.w800,
                      fontSize: 16,
                      color: Renkler.yesilKoyu)),
              const SizedBox(height: 2),
              Text(aciklama,
                  style: const TextStyle(
                      color: Renkler.metinSoluk, fontSize: 13)),
              if (eylem != null) ...[
                const SizedBox(height: 6),
                Text(eylem!,
                    style: const TextStyle(
                        color: Renkler.turuncu, fontWeight: FontWeight.w800)),
              ],
            ],
          ),
        ),
        const Icon(Icons.chevron_right, color: Renkler.metinSoluk),
      ]),
    );
  }
}

class _BasvuruDavet extends StatelessWidget {
  final bool reddedildi;
  final VoidCallback onBasvur;
  const _BasvuruDavet({required this.reddedildi, required this.onBasvur});

  @override
  Widget build(BuildContext context) {
    return Kutu(
      renk: reddedildi ? Renkler.kirmiziAcik : Renkler.turuncuAcik,
      kenarRengi: reddedildi ? const Color(0xFFEFC4BD) : const Color(0xFFF1CDA6),
      padding: const EdgeInsets.all(18),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Row(children: [
            Icon(reddedildi ? Icons.error_outline : Icons.assignment_ind_outlined,
                color: reddedildi ? Renkler.kirmizi : Renkler.turuncu),
            const SizedBox(width: 10),
            Expanded(
              child: Text(
                reddedildi ? 'Başvurun onaylanmadı' : 'Rezervasyon için kurum onayı gerekli',
                style: const TextStyle(
                    fontWeight: FontWeight.w800,
                    fontSize: 16,
                    color: Renkler.metin),
              ),
            ),
          ]),
          const SizedBox(height: 8),
          Text(
            reddedildi
                ? 'Bilgilerini kontrol edip yeniden başvurabilirsin.'
                : 'Ürünler kurum tarafından doğrulanmış ihtiyaç sahiplerine ayrılıyor. '
                    'Kısa bir başvuru formunu doldur, kurum onaylayınca rezervasyon yapabilirsin.',
            style: const TextStyle(color: Renkler.metin),
          ),
          const SizedBox(height: 14),
          FilledButton.icon(
            style: FilledButton.styleFrom(
                backgroundColor: reddedildi ? Renkler.kirmizi : Renkler.turuncu),
            onPressed: onBasvur,
            icon: const Icon(Icons.assignment_outlined),
            label: Text(reddedildi ? 'Yeniden başvur' : 'Başvuru yap'),
          ),
        ],
      ),
    );
  }
}

class _GirisDavet extends StatelessWidget {
  final VoidCallback onGiris;
  const _GirisDavet({required this.onGiris});

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(24),
      decoration: BoxDecoration(
        gradient: const LinearGradient(
          colors: [Renkler.yesil, Renkler.yesilKoyu],
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
        ),
        borderRadius: BorderRadius.circular(24),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Center(
            child: Container(
              width: 76,
              height: 76,
              decoration: const BoxDecoration(
                  color: Color(0x26FFFFFF), shape: BoxShape.circle),
              child: const Icon(Icons.person_outline,
                  size: 40, color: Colors.white),
            ),
          ),
          const SizedBox(height: 16),
          const Text('Henüz giriş yapmadın',
              textAlign: TextAlign.center,
              style: TextStyle(
                  fontSize: 20, fontWeight: FontWeight.w800, color: Colors.white)),
          const SizedBox(height: 6),
          const Text(
            'Rezervasyon yapmak ve rezervasyonlarını görmek için telefon numaranla giriş yap.',
            textAlign: TextAlign.center,
            style: TextStyle(color: Colors.white70),
          ),
          const SizedBox(height: 20),
          FilledButton.icon(
            style: FilledButton.styleFrom(
              backgroundColor: Colors.white,
              foregroundColor: Renkler.yesil,
            ),
            onPressed: onGiris,
            icon: const Icon(Icons.sms_outlined),
            label: const Text('SMS ile giriş yap'),
          ),
        ],
      ),
    );
  }
}

class _HesapKarti extends StatelessWidget {
  final Kullanici kullanici;
  const _HesapKarti({required this.kullanici});

  String get _basHarfler {
    final parcalar =
        kullanici.adSoyad.trim().split(RegExp(r'\s+')).where((p) => p.isNotEmpty);
    if (parcalar.isEmpty) return '?';
    return parcalar.take(2).map((p) => p[0].toUpperCase()).join();
  }

  @override
  Widget build(BuildContext context) {
    final onayli = kullanici.dogrulamaDurumu == 'onayli';
    final reddedildi = kullanici.dogrulamaDurumu == 'reddedildi';
    final bitis = kullanici.askiyaAlinmaBitis;
    final ihlal = kullanici.ihlalSayisi;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Container(
          padding: const EdgeInsets.all(20),
          decoration: BoxDecoration(
            gradient: const LinearGradient(
              colors: [Renkler.yesil, Renkler.yesilKoyu],
              begin: Alignment.topLeft,
              end: Alignment.bottomRight,
            ),
            borderRadius: BorderRadius.circular(24),
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(children: [
                Container(
                  width: 60,
                  height: 60,
                  alignment: Alignment.center,
                  decoration: const BoxDecoration(
                      color: Colors.white, shape: BoxShape.circle),
                  child: Text(_basHarfler,
                      style: const TextStyle(
                          color: Renkler.yesil,
                          fontSize: 22,
                          fontWeight: FontWeight.w800)),
                ),
                const SizedBox(width: 14),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                          kullanici.adSoyad.isEmpty
                              ? 'İsimsiz kullanıcı'
                              : kullanici.adSoyad,
                          style: const TextStyle(
                              color: Colors.white,
                              fontSize: 20,
                              fontWeight: FontWeight.w800)),
                      const SizedBox(height: 2),
                      Text('${kullanici.telefon} · ${kullanici.rolMetni}',
                          style: const TextStyle(color: Colors.white70)),
                    ],
                  ),
                ),
              ]),
              const SizedBox(height: 16),
              Wrap(spacing: 8, runSpacing: 8, children: [
                Rozet(
                  kullanici.dogrulamaMetni,
                  arkaPlan: onayli ? Renkler.yesilAcik : Renkler.turuncuAcik,
                  renk: onayli
                      ? Renkler.yesil
                      : reddedildi
                          ? Renkler.kirmizi
                          : Renkler.turuncu,
                  ikon: onayli
                      ? Icons.verified
                      : reddedildi
                          ? Icons.cancel_outlined
                          : kullanici.basvuruZamani == null
                              ? Icons.info_outline
                              : Icons.hourglass_top,
                ),
                if (kullanici.rol == 'alici')
                  const Rozet('Günde en fazla 2 rezervasyon',
                      arkaPlan: Color(0x26FFFFFF),
                      renk: Colors.white,
                      ikon: Icons.event_available_outlined),
              ]),
            ],
          ),
        ),
        if (kullanici.rol == 'alici') ...[
          const SizedBox(height: 14),
          Kutu(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(children: [
                  const Expanded(
                    child: Text('Gelinmeyen rezervasyonlar',
                        style: TextStyle(
                            fontWeight: FontWeight.w800,
                            fontSize: 15,
                            color: Renkler.yesilKoyu)),
                  ),
                  Rozet('$ihlal/3',
                      arkaPlan:
                          ihlal >= 2 ? Renkler.turuncuAcik : Renkler.yesilAcik,
                      renk: ihlal >= 2 ? Renkler.turuncu : Renkler.yesil),
                ]),
                const SizedBox(height: 12),
                Row(children: [
                  for (var i = 0; i < 3; i++) ...[
                    if (i > 0) const SizedBox(width: 6),
                    Expanded(
                      child: Container(
                        height: 10,
                        decoration: BoxDecoration(
                          color: i < ihlal
                              ? (ihlal >= 2 ? Renkler.turuncu : Renkler.yesil)
                              : const Color(0xFFEDEAE3),
                          borderRadius: BorderRadius.circular(5),
                        ),
                      ),
                    ),
                  ],
                ]),
                const SizedBox(height: 10),
                const Text('3 olunca hesap 7 gün askıya alınır.',
                    style: TextStyle(color: Renkler.metinSoluk, fontSize: 13)),
              ],
            ),
          ),
        ],
        if (kullanici.askida && bitis != null) ...[
          const SizedBox(height: 14),
          BilgiBandi(
            'Hesabın ${bitis.day.toString().padLeft(2, '0')}.'
            '${bitis.month.toString().padLeft(2, '0')}.${bitis.year} '
            'tarihine kadar askıda; bu sürede rezervasyon yapamazsın.',
          ),
        ],
      ],
    );
  }
}
