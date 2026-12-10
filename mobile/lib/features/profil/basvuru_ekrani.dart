import 'package:flutter/foundation.dart';
import 'package:flutter/material.dart';

import '../../core/bilesenler.dart';
import '../../core/tema.dart';
import '../../data/ilan_api.dart';
import '../../data/kimlik_api.dart';
import '../../data/oturum.dart';
import '../../models/kullanici.dart';

/// İhtiyaç sahibi başvurusu. Onayı, başvuranı yönlendiren kurum verir;
/// uygulama yalnızca eşleştirme için gereken asgari bilgiyi toplar.
class BasvuruEkrani extends StatefulWidget {
  final KimlikApi? api;
  final Oturum? oturum;

  const BasvuruEkrani({super.key, this.api, this.oturum});

  @override
  State<BasvuruEkrani> createState() => _BasvuruEkraniState();
}

class _BasvuruEkraniState extends State<BasvuruEkrani> {
  late final KimlikApi _api = widget.api ?? KimlikApi();
  late final Oturum _oturum = widget.oturum ?? oturum;
  final _form = GlobalKey<FormState>();
  late final _adSoyad = TextEditingController(
      text: _oturum.kullanici?.adSoyad == 'Geliştirme Hesabı'
          ? ''
          : _oturum.kullanici?.adSoyad ?? '');
  final _ilce = TextEditingController();
  final _referans = TextEditingController();
  String? _kurum;
  bool _kvkk = false;
  bool _gonderiliyor = false;
  String? _hata;

  @override
  void dispose() {
    _adSoyad.dispose();
    _ilce.dispose();
    _referans.dispose();
    super.dispose();
  }

  Future<void> _gonder() async {
    setState(() => _hata = null);
    if (!_form.currentState!.validate()) return;
    if (!_kvkk) {
      setState(() => _hata = 'Devam etmek için aydınlatma metnini onaylayın.');
      return;
    }
    final kullanici = _oturum.kullanici;
    final token = _oturum.token;
    if (kullanici == null || token == null) return;

    final bilgi = BasvuruBilgisi(
      adSoyad: _adSoyad.text.trim(),
      kurum: _kurum!,
      ilce: _ilce.text.trim(),
      referansNo: _referans.text.trim(),
    );
    setState(() => _gonderiliyor = true);
    try {
      final guncel = token == gelistirmeTokeni
          ? _yerelBasvuru(bilgi)
          : await _api.basvuruGonder(token, bilgi);
      await _oturum.guncelle(guncel);
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(const SnackBar(
          content: Text('Başvurun alındı. Kurum onaylayınca rezervasyon yapabilirsin.')));
      Navigator.of(context).pop(true);
    } on ApiHatasi catch (hata) {
      if (mounted) setState(() => _hata = hata.mesaj);
    } finally {
      if (mounted) setState(() => _gonderiliyor = false);
    }
  }

  /// Geliştirme hesabında sunucu olmadığı için başvuru cihazda işaretlenir.
  Kullanici _yerelBasvuru(BasvuruBilgisi bilgi) {
    assert(kDebugMode);
    return _oturum.kullanici!.copyWith(
      adSoyad: bilgi.adSoyad,
      dogrulamaDurumu: 'beklemede',
      basvuruZamani: DateTime.now(),
    );
  }

  String? _bosOlmasin(String? deger, String alan) =>
      (deger == null || deger.trim().length < 2) ? '$alan gerekli' : null;

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('İhtiyaç sahibi başvurusu')),
      body: Form(
        key: _form,
        child: ListView(
          padding: const EdgeInsets.all(20),
          children: [
            Container(
              padding: const EdgeInsets.all(16),
              decoration: BoxDecoration(
                color: Renkler.yesilAcik,
                borderRadius: BorderRadius.circular(18),
              ),
              child: const Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Icon(Icons.shield_outlined, color: Renkler.yesil),
                  SizedBox(width: 12),
                  Expanded(
                    child: Text(
                      'Başvurunu, seni yönlendiren kurum kendi kayıtlarından kontrol edip onaylar. '
                      'Kimlik ya da gelir belgesi istemiyoruz.',
                    ),
                  ),
                ],
              ),
            ),
            const SizedBox(height: 20),
            TextFormField(
              key: const Key('adSoyad'),
              controller: _adSoyad,
              textCapitalization: TextCapitalization.words,
              decoration: const InputDecoration(
                labelText: 'Ad soyad',
                prefixIcon: Icon(Icons.badge_outlined),
              ),
              validator: (d) => _bosOlmasin(d, 'Ad soyad'),
            ),
            const SizedBox(height: 16),
            DropdownButtonFormField<String>(
              key: const Key('kurum'),
              initialValue: _kurum,
              isExpanded: true,
              decoration: const InputDecoration(
                labelText: 'Seni yönlendiren kurum',
                prefixIcon: Icon(Icons.account_balance_outlined),
              ),
              items: [
                for (final k in kurumlar.entries)
                  DropdownMenuItem(value: k.key, child: Text(k.value)),
              ],
              onChanged: (k) => setState(() => _kurum = k),
              validator: (k) => k == null ? 'Kurum seçin' : null,
            ),
            const SizedBox(height: 16),
            TextFormField(
              key: const Key('ilce'),
              controller: _ilce,
              textCapitalization: TextCapitalization.words,
              decoration: const InputDecoration(
                labelText: 'İlçe',
                prefixIcon: Icon(Icons.place_outlined),
                hintText: 'Ör. Bağcılar',
              ),
              validator: (d) => _bosOlmasin(d, 'İlçe'),
            ),
            const SizedBox(height: 16),
            TextFormField(
              key: const Key('referans'),
              controller: _referans,
              decoration: const InputDecoration(
                labelText: 'Kurum referans numarası (varsa)',
                prefixIcon: Icon(Icons.tag),
                helperText: 'Kurumun sana verdiği dosya/kayıt numarası onayı hızlandırır.',
                helperMaxLines: 2,
              ),
            ),
            const SizedBox(height: 12),
            CheckboxListTile(
              key: const Key('kvkk'),
              value: _kvkk,
              onChanged: (v) => setState(() => _kvkk = v ?? false),
              tileColor: Colors.white,
              shape: RoundedRectangleBorder(
                borderRadius: BorderRadius.circular(14),
                side: const BorderSide(color: Renkler.kenar),
              ),
              contentPadding: const EdgeInsets.symmetric(horizontal: 8),
              controlAffinity: ListTileControlAffinity.leading,
              title: const Text(
                'Bilgilerimin yalnızca başvurumun değerlendirilmesi için seçtiğim kurumla '
                'paylaşılmasını kabul ediyorum (KVKK aydınlatma metni).',
                style: TextStyle(fontSize: 14),
              ),
            ),
            if (_hata != null) ...[
              const SizedBox(height: 8),
              BilgiBandi(_hata!),
            ],
            const SizedBox(height: 20),
            FilledButton(
              onPressed: _gonderiliyor ? null : _gonder,
              child: _gonderiliyor
                  ? const SizedBox.square(
                      dimension: 22,
                      child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white),
                    )
                  : const Text('Başvuruyu gönder'),
            ),
          ],
        ),
      ),
    );
  }
}
