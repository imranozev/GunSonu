import 'package:flutter/material.dart';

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
          appBar: AppBar(
            title: const Text('Profil'),
            actions: [
              if (kullanici != null)
                IconButton(
                  tooltip: 'Çıkış yap',
                  icon: const Icon(Icons.logout),
                  onPressed: _cikis,
                ),
            ],
          ),
          body: RefreshIndicator(
            onRefresh: _yenile,
            child: ListView(
              padding: const EdgeInsets.all(20),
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
                  const SizedBox(height: 20),
                  _BasvuruDavet(
                    reddedildi: kullanici.dogrulamaDurumu == 'reddedildi',
                    onBasvur: () => Navigator.of(context).push(MaterialPageRoute(
                      builder: (_) => BasvuruEkrani(oturum: _oturum, api: widget.api),
                    )),
                  ),
                ],
                if (kullanici != null && kullanici.rol == 'isletme') ...[
                  const Divider(height: 40),
                  FilledButton.icon(
                    style: FilledButton.styleFrom(backgroundColor: Renkler.turuncu),
                    onPressed: () => Navigator.of(context).push(
                      MaterialPageRoute(builder: (_) => const IsletmePaneliEkrani()),
                    ),
                    icon: const Icon(Icons.storefront),
                    label: const Text('İşletme paneli'),
                  ),
                ],
                if (kullanici == null) ...[
                  const Divider(height: 40),
                  const Text('İşletme misiniz?',
                      style: TextStyle(fontWeight: FontWeight.w700, fontSize: 16)),
                  const SizedBox(height: 8),
                  FilledButton.icon(
                    style: FilledButton.styleFrom(backgroundColor: Renkler.turuncu),
                    onPressed: () => Navigator.of(context).push(
                      MaterialPageRoute(builder: (_) => const IlanEkleEkrani()),
                    ),
                    icon: const Icon(Icons.add),
                    label: const Text('Gün sonu ürünü ekle'),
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

class _BasvuruDavet extends StatelessWidget {
  final bool reddedildi;
  final VoidCallback onBasvur;
  const _BasvuruDavet({required this.reddedildi, required this.onBasvur});

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: Renkler.krem,
        borderRadius: BorderRadius.circular(14),
        border: Border.all(color: Renkler.turuncuAcik),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Text(
            reddedildi ? 'Başvurun onaylanmadı' : 'Rezervasyon için kurum onayı gerekli',
            style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 16),
          ),
          const SizedBox(height: 6),
          Text(
            reddedildi
                ? 'Bilgilerini kontrol edip yeniden başvurabilirsin.'
                : 'Ürünler kurum tarafından doğrulanmış ihtiyaç sahiplerine ayrılıyor. '
                    'Kısa bir başvuru formunu doldur, kurum onaylayınca rezervasyon yapabilirsin.',
            style: const TextStyle(color: Renkler.metinSoluk),
          ),
          const SizedBox(height: 12),
          FilledButton.icon(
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
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        const CircleAvatar(
          radius: 36,
          backgroundColor: Renkler.yesilAcik,
          child: Icon(Icons.person_outline, size: 36, color: Renkler.yesil),
        ),
        const SizedBox(height: 16),
        const Text('Henüz giriş yapmadın',
            textAlign: TextAlign.center,
            style: TextStyle(fontSize: 18, fontWeight: FontWeight.w700)),
        const SizedBox(height: 6),
        const Text(
          'Rezervasyon yapmak ve rezervasyonlarını görmek için telefon numaranla giriş yap.',
          textAlign: TextAlign.center,
          style: TextStyle(color: Renkler.metinSoluk),
        ),
        const SizedBox(height: 20),
        FilledButton.icon(
          onPressed: onGiris,
          icon: const Icon(Icons.sms_outlined),
          label: const Text('SMS ile giriş yap'),
        ),
      ],
    );
  }
}

class _HesapKarti extends StatelessWidget {
  final Kullanici kullanici;
  const _HesapKarti({required this.kullanici});

  @override
  Widget build(BuildContext context) {
    final onayli = kullanici.dogrulamaDurumu == 'onayli';
    final reddedildi = kullanici.dogrulamaDurumu == 'reddedildi';
    final bitis = kullanici.askiyaAlinmaBitis;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        ListTile(
          contentPadding: EdgeInsets.zero,
          leading: const CircleAvatar(
            backgroundColor: Renkler.yesilAcik,
            child: Icon(Icons.person, color: Renkler.yesil),
          ),
          title: Text(kullanici.adSoyad.isEmpty ? 'İsimsiz kullanıcı' : kullanici.adSoyad,
              style: const TextStyle(fontWeight: FontWeight.w700)),
          subtitle: Text('${kullanici.telefon} · ${kullanici.rolMetni}'),
        ),
        const SizedBox(height: 8),
        Wrap(spacing: 8, runSpacing: 8, children: [
          Chip(
            avatar: Icon(
              onayli
                  ? Icons.verified
                  : reddedildi
                      ? Icons.cancel_outlined
                      : kullanici.basvuruZamani == null
                          ? Icons.info_outline
                          : Icons.hourglass_top,
              size: 18,
              color: onayli ? Renkler.yesil : Renkler.turuncu,
            ),
            label: Text(kullanici.dogrulamaMetni),
            backgroundColor: onayli ? Renkler.yesilAcik : Renkler.turuncuAcik,
            side: BorderSide.none,
          ),
          if (kullanici.rol == 'alici')
            const Chip(
              label: Text('Günde en fazla 2 rezervasyon'),
              side: BorderSide.none,
            ),
        ]),
        if (kullanici.rol == 'alici') ...[
          const SizedBox(height: 20),
          const Text('Gelinmeyen rezervasyonlar',
              style: TextStyle(fontWeight: FontWeight.w700)),
          const SizedBox(height: 8),
          LinearProgressIndicator(
            value: (kullanici.ihlalSayisi / 3).clamp(0, 1).toDouble(),
            minHeight: 8,
            borderRadius: BorderRadius.circular(4),
            color: kullanici.ihlalSayisi >= 2 ? Renkler.turuncu : Renkler.yesil,
            backgroundColor: Renkler.yesilAcik,
          ),
          const SizedBox(height: 6),
          Text(
            '${kullanici.ihlalSayisi}/3 · 3 olunca hesap 7 gün askıya alınır.',
            style: const TextStyle(color: Renkler.metinSoluk),
          ),
        ],
        if (kullanici.askida && bitis != null) ...[
          const SizedBox(height: 16),
          Container(
            padding: const EdgeInsets.all(12),
            decoration: BoxDecoration(
              color: Renkler.turuncuAcik,
              borderRadius: BorderRadius.circular(12),
            ),
            child: Text(
              'Hesabın ${bitis.day.toString().padLeft(2, '0')}.'
              '${bitis.month.toString().padLeft(2, '0')}.${bitis.year} '
              'tarihine kadar askıda; bu sürede rezervasyon yapamazsın.',
            ),
          ),
        ],
      ],
    );
  }
}
