import 'dart:convert';

import 'package:http/http.dart' as http;

import '../core/ayarlar.dart';
import 'ilan_api.dart';
import 'oturum.dart';

class IsletmeApi {
  final http.Client _istemci;
  final String _tabanUrl;
  final String? _kullaniciId;

  IsletmeApi({http.Client? istemci, String? tabanUrl, String? kullaniciId})
      : _istemci = istemci ?? http.Client(),
        _tabanUrl = tabanUrl ?? apiTabanUrl,
        _kullaniciId = kullaniciId;

  /// POST /ilanlar — sunucudaki kural motorundan geçmezse ApiHatasi
  /// tüm kural ihlallerini satır satır içerir.
  Future<void> ilanEkle(Map<String, dynamic> govde) async {
    final http.Response yanit;
    try {
      yanit = await _istemci
          .post(
            Uri.parse('$_tabanUrl/ilanlar'),
            headers: kimlikBasliklari(_kullaniciId ??
                (oturum.kullanici?.rol == 'isletme' ? oturum.kullanici!.id : isletmeKimligi)),
            body: jsonEncode(govde),
          )
          .timeout(const Duration(seconds: 8));
    } catch (_) {
      throw const ApiHatasi('Sunucuya ulaşılamadı');
    }
    if (yanit.statusCode != 201) throw yanittanHata(yanit);
  }
}
