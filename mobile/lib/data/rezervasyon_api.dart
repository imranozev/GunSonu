import 'dart:convert';

import 'package:http/http.dart' as http;

import '../core/ayarlar.dart';
import '../models/ilan.dart';
import '../models/rezervasyon.dart';
import 'ilan_api.dart';
import 'oturum.dart';

class RezervasyonApi {
  final http.Client _istemci;
  final String _tabanUrl;
  final String? _kullaniciId;

  RezervasyonApi({http.Client? istemci, String? tabanUrl, String? kullaniciId})
      : _istemci = istemci ?? http.Client(),
        _tabanUrl = tabanUrl ?? apiTabanUrl,
        _kullaniciId = kullaniciId;

  Map<String, String> get _basliklar => kimlikBasliklari(
      _kullaniciId ?? oturum.kullanici?.id ?? aliciKimligi);

  Future<http.Response> _istek(Future<http.Response> Function() gonder) async {
    try {
      return await gonder().timeout(const Duration(seconds: 8));
    } catch (_) {
      throw const ApiHatasi('Sunucuya ulaşılamadı');
    }
  }

  /// POST /rezervasyonlar — stok sunucuda atomik olarak düşer.
  Future<Rezervasyon> olustur(Ilan ilan, int adet) async {
    final yanit = await _istek(() => _istemci.post(
          Uri.parse('$_tabanUrl/rezervasyonlar'),
          headers: _basliklar,
          body: jsonEncode({'ilan_id': ilan.id, 'adet': adet}),
        ));
    if (yanit.statusCode != 201) throw yanittanHata(yanit);
    return Rezervasyon.fromJson(
      jsonDecode(utf8.decode(yanit.bodyBytes)) as Map<String, dynamic>,
      urunAdi: ilan.urunAdi,
      isletmeAdi: ilan.isletmeAdi,
    );
  }

  /// GET /rezervasyonlar/benim
  Future<List<Rezervasyon>> benimkiler() async {
    final yanit = await _istek(() => _istemci.get(
        Uri.parse('$_tabanUrl/rezervasyonlar/benim'),
        headers: _basliklar));
    if (yanit.statusCode != 200) throw yanittanHata(yanit);
    final liste = jsonDecode(utf8.decode(yanit.bodyBytes)) as List;
    return liste
        .map((e) => Rezervasyon.fromJson(e as Map<String, dynamic>))
        .toList();
  }

  /// DELETE /rezervasyonlar/:id — stok iade edilir.
  Future<void> iptal(String id) async {
    final yanit = await _istek(() => _istemci.delete(
        Uri.parse('$_tabanUrl/rezervasyonlar/$id'),
        headers: _basliklar));
    if (yanit.statusCode != 204) throw yanittanHata(yanit);
  }

  /// POST /rezervasyonlar/:id/degerlendirme — teslimde puan, süresi dolanda şikâyet.
  Future<void> degerlendir(String id,
      {required int puan, String? yorum, bool sikayet = false}) async {
    final yanit = await _istek(() => _istemci.post(
          Uri.parse('$_tabanUrl/rezervasyonlar/$id/degerlendirme'),
          headers: _basliklar,
          body: jsonEncode({
            'puan': puan,
            if (yorum != null && yorum.trim().isNotEmpty) 'yorum': yorum.trim(),
            'sikayet_mi': sikayet,
          }),
        ));
    if (yanit.statusCode != 201) throw yanittanHata(yanit);
  }
}
