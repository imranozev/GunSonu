import 'dart:async';

import 'package:flutter/foundation.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

import '../../core/tema.dart';
import '../../data/ilan_api.dart';
import '../../data/kimlik_api.dart';
import '../../data/oturum.dart';
import '../../models/kullanici.dart';

/// İki adımlı SMS girişi: telefon → 6 haneli kod. Başarılıysa `true` ile kapanır.
class GirisEkrani extends StatefulWidget {
  final KimlikApi? api;
  final Oturum? oturum;

  const GirisEkrani({super.key, this.api, this.oturum});

  @override
  State<GirisEkrani> createState() => _GirisEkraniState();
}

class _GirisEkraniState extends State<GirisEkrani> {
  static const _tekrarSuresi = 60;

  late final KimlikApi _api = widget.api ?? KimlikApi();
  late final Oturum _oturum = widget.oturum ?? oturum;
  final _telefonKontrol = TextEditingController();
  final _kodKontrol = TextEditingController();

  String? _telefon; // kod gönderildiyse +90… biçiminde
  String? _hata;
  bool _bekliyor = false;
  bool _gelistirmeModu = false; // sunucu yokken debug girişi
  int _kalanSaniye = 0;
  Timer? _sayac;

  @override
  void dispose() {
    _sayac?.cancel();
    _telefonKontrol.dispose();
    _kodKontrol.dispose();
    super.dispose();
  }

  void _sayaciBaslat() {
    _sayac?.cancel();
    setState(() => _kalanSaniye = _tekrarSuresi);
    _sayac = Timer.periodic(const Duration(seconds: 1), (t) {
      if (!mounted) return t.cancel();
      setState(() => _kalanSaniye--);
      if (_kalanSaniye <= 0) t.cancel();
    });
  }

  Future<void> _kodGonder() async {
    final telefon = telefonuDuzenle(_telefonKontrol.text);
    if (telefon == null) {
      setState(() => _hata = 'Geçerli bir cep telefonu numarası girin (5XX XXX XX XX).');
      return;
    }
    setState(() {
      _bekliyor = true;
      _hata = null;
    });
    try {
      await _api.kodGonder(telefon);
      _gelistirmeModu = false;
    } on ApiHatasi catch (hata) {
      if (!(kDebugMode && hata.mesaj == 'Sunucuya ulaşılamadı')) {
        if (mounted) setState(() => _hata = hata.mesaj);
        return;
      }
      _gelistirmeModu = true;
    } finally {
      if (mounted) setState(() => _bekliyor = false);
    }
    if (!mounted) return;
    setState(() => _telefon = telefon);
    _kodKontrol.clear();
    _sayaciBaslat();
  }

  Future<void> _dogrula() async {
    final kod = _kodKontrol.text.trim();
    if (kod.length != 6) {
      setState(() => _hata = 'SMS ile gelen 6 haneli kodu girin.');
      return;
    }
    setState(() {
      _bekliyor = true;
      _hata = null;
    });
    try {
      final GirisSonucu sonuc;
      if (_gelistirmeModu) {
        if (kod != gelistirmeKodu) throw const ApiHatasi('Kod hatalı.');
        sonuc = GirisSonucu(gelistirmeTokeni, gelistirmeHesabi(_telefon!));
      } else {
        sonuc = await _api.dogrula(_telefon!, kod);
      }
      await _oturum.ac(sonuc.token, sonuc.kullanici);
      if (mounted) Navigator.of(context).pop(true);
    } on ApiHatasi catch (hata) {
      if (mounted) setState(() => _hata = hata.mesaj);
    } finally {
      if (mounted) setState(() => _bekliyor = false);
    }
  }

  void _numarayiDegistir() {
    _sayac?.cancel();
    setState(() {
      _telefon = null;
      _hata = null;
      _kalanSaniye = 0;
    });
  }

  @override
  Widget build(BuildContext context) {
    final kodAdimi = _telefon != null;
    return Scaffold(
      appBar: AppBar(title: const Text('Giriş yap')),
      body: ListView(
        padding: const EdgeInsets.all(20),
        children: [
          Text(
            kodAdimi ? 'Doğrulama kodu' : 'Telefon numaran',
            style: const TextStyle(fontSize: 22, fontWeight: FontWeight.w700),
          ),
          const SizedBox(height: 8),
          Text(
            kodAdimi
                ? '$_telefon numarasına gönderilen 6 haneli kodu gir.'
                : 'Numarana tek kullanımlık bir doğrulama kodu göndereceğiz.',
            style: const TextStyle(color: Renkler.metinSoluk),
          ),
          if (kodAdimi && _gelistirmeModu) ...[
            const SizedBox(height: 12),
            Container(
              padding: const EdgeInsets.all(12),
              decoration: BoxDecoration(
                color: Renkler.turuncuAcik,
                borderRadius: BorderRadius.circular(12),
              ),
              child: const Text(
                'Sunucuya ulaşılamadı. Geliştirme girişi için kod: $gelistirmeKodu',
              ),
            ),
          ],
          const SizedBox(height: 24),
          if (!kodAdimi)
            TextField(
              key: const Key('telefon'),
              controller: _telefonKontrol,
              keyboardType: TextInputType.phone,
              autofillHints: const [AutofillHints.telephoneNumber],
              inputFormatters: [
                FilteringTextInputFormatter.allow(RegExp(r'[\d +]')),
                LengthLimitingTextInputFormatter(17),
              ],
              decoration: const InputDecoration(
                prefixText: '+90 ',
                hintText: '5XX XXX XX XX',
                border: OutlineInputBorder(),
              ),
              onSubmitted: (_) => _bekliyor ? null : _kodGonder(),
            )
          else
            TextField(
              key: const Key('kod'),
              controller: _kodKontrol,
              keyboardType: TextInputType.number,
              autofillHints: const [AutofillHints.oneTimeCode],
              inputFormatters: [
                FilteringTextInputFormatter.digitsOnly,
                LengthLimitingTextInputFormatter(6),
              ],
              textAlign: TextAlign.center,
              style: const TextStyle(fontSize: 24, letterSpacing: 8),
              decoration: const InputDecoration(
                hintText: '••••••',
                border: OutlineInputBorder(),
              ),
              onSubmitted: (_) => _bekliyor ? null : _dogrula(),
            ),
          if (_hata != null) ...[
            const SizedBox(height: 12),
            Text(_hata!, style: TextStyle(color: Theme.of(context).colorScheme.error)),
          ],
          const SizedBox(height: 24),
          FilledButton(
            onPressed: _bekliyor ? null : (kodAdimi ? _dogrula : _kodGonder),
            child: _bekliyor
                ? const SizedBox.square(
                    dimension: 22,
                    child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white),
                  )
                : Text(kodAdimi ? 'Doğrula ve giriş yap' : 'Kod gönder'),
          ),
          if (kodAdimi) ...[
            const SizedBox(height: 8),
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                TextButton(
                  onPressed: _bekliyor ? null : _numarayiDegistir,
                  child: const Text('Numarayı değiştir'),
                ),
                TextButton(
                  onPressed: _bekliyor || _kalanSaniye > 0 ? null : _kodGonder,
                  child: Text(_kalanSaniye > 0
                      ? 'Tekrar gönder ($_kalanSaniye sn)'
                      : 'Kodu tekrar gönder'),
                ),
              ],
            ),
          ],
        ],
      ),
    );
  }
}
