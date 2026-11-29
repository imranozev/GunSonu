import 'dart:convert';

import 'package:http/http.dart' as http;

import '../core/ayarlar.dart';
import '../models/kullanici.dart';
import 'ilan_api.dart';

class GirisSonucu {
  final String token;
  final Kullanici kullanici;
  const GirisSonucu(this.token, this.kullanici);
}

/// SMS ile giriş. Önerilen sözleşme (backend'de "JWT + SMS doğrulama" görevi):
///   POST /auth/sms           { telefon }        → 204
///   POST /auth/sms/dogrula   { telefon, kod }   → 200 { token, kullanici }
///   GET  /kullanicilar/ben   Authorization: Bearer <token> → 200 kullanici
class KimlikApi {
  final http.Client _istemci;
  final String _tabanUrl;

  KimlikApi({http.Client? istemci, String? tabanUrl})
      : _istemci = istemci ?? http.Client(),
        _tabanUrl = tabanUrl ?? apiTabanUrl;

  Future<http.Response> _istek(Future<http.Response> Function() gonder) async {
    try {
      return await gonder().timeout(const Duration(seconds: 8));
    } catch (_) {
      throw const ApiHatasi('Sunucuya ulaşılamadı');
    }
  }

  Map<String, dynamic> _govde(http.Response yanit) =>
      jsonDecode(utf8.decode(yanit.bodyBytes)) as Map<String, dynamic>;

  Future<void> kodGonder(String telefon) async {
    final yanit = await _istek(() => _istemci.post(
          Uri.parse('$_tabanUrl/auth/sms'),
          headers: {'content-type': 'application/json'},
          body: jsonEncode({'telefon': telefon}),
        ));
    if (yanit.statusCode != 204 && yanit.statusCode != 200 && yanit.statusCode != 201) {
      throw yanittanHata(yanit);
    }
  }

  Future<GirisSonucu> dogrula(String telefon, String kod) async {
    final yanit = await _istek(() => _istemci.post(
          Uri.parse('$_tabanUrl/auth/sms/dogrula'),
          headers: {'content-type': 'application/json'},
          body: jsonEncode({'telefon': telefon, 'kod': kod}),
        ));
    if (yanit.statusCode != 200 && yanit.statusCode != 201) throw yanittanHata(yanit);
    final govde = _govde(yanit);
    return GirisSonucu(
      govde['token'] as String,
      Kullanici.fromJson(govde['kullanici'] as Map<String, dynamic>),
    );
  }

  Future<Kullanici> ben(String token) async {
    final yanit = await _istek(() => _istemci.get(
          Uri.parse('$_tabanUrl/kullanicilar/ben'),
          headers: {'authorization': 'Bearer $token'},
        ));
    if (yanit.statusCode != 200) throw yanittanHata(yanit);
    return Kullanici.fromJson(_govde(yanit));
  }
}

/// Backend'de giriş yokken debug modda kullanılan sabit kod ve hesap.
const gelistirmeKodu = '123456';
const gelistirmeTokeni = 'gelistirme';

Kullanici gelistirmeHesabi(String telefon) => Kullanici(
      id: aliciKimligi,
      adSoyad: 'Geliştirme Hesabı',
      telefon: telefon,
      rol: 'alici',
      dogrulamaDurumu: 'onayli',
    );
