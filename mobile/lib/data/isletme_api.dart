import 'dart:convert';
import 'dart:typed_data';

import 'package:http/http.dart' as http;

import '../core/ayarlar.dart';
import '../models/isletme.dart';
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

  Map<String, String> get _basliklar => kimlikBasliklari(_kullaniciId ??
      (oturum.kullanici?.rol == 'isletme' ? oturum.kullanici!.id : isletmeKimligi));

  Future<http.Response> _istek(Future<http.Response> Function() gonder,
      {Duration sure = const Duration(seconds: 8)}) async {
    try {
      return await gonder().timeout(sure);
    } catch (_) {
      throw const ApiHatasi('Sunucuya ulaşılamadı');
    }
  }

  dynamic _json(http.Response y) => jsonDecode(utf8.decode(y.bodyBytes));

  /// POST /ilanlar — sunucudaki kural motorundan geçmezse ApiHatasi
  /// tüm kural ihlallerini satır satır içerir. Oluşan ilanın kimliğini döner.
  Future<String> ilanEkle(Map<String, dynamic> govde) async {
    final yanit = await _istek(() => _istemci.post(Uri.parse('$_tabanUrl/ilanlar'),
        headers: _basliklar, body: jsonEncode(govde)));
    if (yanit.statusCode != 201) throw yanittanHata(yanit);
    return (_json(yanit) as Map<String, dynamic>)['id'] as String;
  }

  /// POST /ilanlar/:id/fotograf (multipart, alan adı `fotograf`).
  Future<void> fotografYukle(String ilanId, Uint8List bayt, String dosyaAdi) async {
    final basliklar = Map.of(_basliklar)..remove('content-type');
    final istek = http.MultipartRequest(
        'POST', Uri.parse('$_tabanUrl/ilanlar/$ilanId/fotograf'))
      ..headers.addAll(basliklar)
      ..files.add(http.MultipartFile.fromBytes('fotograf', bayt, filename: dosyaAdi));
    final yanit = await _istek(
        () async => http.Response.fromStream(await _istemci.send(istek)),
        sure: const Duration(seconds: 30));
    if (yanit.statusCode != 200 && yanit.statusCode != 201) {
      throw yanittanHata(yanit);
    }
  }

  /// GET /ilanlar/benim
  Future<List<IsletmeIlani>> ilanlarim() async {
    final yanit = await _istek(() =>
        _istemci.get(Uri.parse('$_tabanUrl/ilanlar/benim?adet=50'), headers: _basliklar));
    if (yanit.statusCode != 200) throw yanittanHata(yanit);
    final kayitlar = (_json(yanit) as Map<String, dynamic>)['kayitlar'] as List;
    return kayitlar
        .map((e) => IsletmeIlani.fromJson(e as Map<String, dynamic>))
        .toList();
  }

  /// GET /isletmeler/benim/rapor — bu ayın israf/bağış raporu.
  Future<AylikRapor> rapor() async {
    final yanit = await _istek(() => _istemci
        .get(Uri.parse('$_tabanUrl/isletmeler/benim/rapor'), headers: _basliklar));
    if (yanit.statusCode != 200) throw yanittanHata(yanit);
    return AylikRapor.fromJson(_json(yanit) as Map<String, dynamic>);
  }

  /// POST /rezervasyonlar/teslim — alıcının QR kodu okutulur.
  /// Dönen metin: "2 × Günlük Ekmek".
  Future<String> teslimAl(String qrKodu) async {
    final yanit = await _istek(() => _istemci.post(
        Uri.parse('$_tabanUrl/rezervasyonlar/teslim'),
        headers: _basliklar,
        body: jsonEncode({'qr_kodu': qrKodu.trim()})));
    if (yanit.statusCode != 200 && yanit.statusCode != 201) {
      throw yanittanHata(yanit);
    }
    final j = _json(yanit) as Map<String, dynamic>;
    return '${j['adet']} × ${j['urun_adi']}';
  }
}
