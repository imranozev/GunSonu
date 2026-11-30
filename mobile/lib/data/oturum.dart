import 'dart:convert';

import 'package:flutter/foundation.dart';
import 'package:shared_preferences/shared_preferences.dart';

import '../models/kullanici.dart';

/// Giriş yapan kullanıcı ve JWT. Uygulama kapanıp açılınca cihazdan geri yüklenir.
class Oturum extends ChangeNotifier {
  static const _tokenAnahtari = 'oturum_token';
  static const _kullaniciAnahtari = 'oturum_kullanici';

  String? _token;
  Kullanici? _kullanici;

  String? get token => _token;
  Kullanici? get kullanici => _kullanici;
  bool get acik => _kullanici != null;

  Future<void> yukle() async {
    final tercihler = await SharedPreferences.getInstance();
    final kayit = tercihler.getString(_kullaniciAnahtari);
    _token = tercihler.getString(_tokenAnahtari);
    try {
      _kullanici = kayit == null
          ? null
          : Kullanici.fromJson(jsonDecode(kayit) as Map<String, dynamic>);
    } catch (_) {
      _kullanici = null; // bozuk kayıt: çıkış yapılmış say
    }
    notifyListeners();
  }

  Future<void> ac(String token, Kullanici kullanici) async {
    _token = token;
    _kullanici = kullanici;
    notifyListeners();
    final tercihler = await SharedPreferences.getInstance();
    await tercihler.setString(_tokenAnahtari, token);
    await tercihler.setString(_kullaniciAnahtari, jsonEncode(kullanici.toJson()));
  }

  /// Sunucudan gelen güncel profil (ör. onay durumu değişti).
  Future<void> guncelle(Kullanici kullanici) async {
    if (_token == null) return;
    await ac(_token!, kullanici);
  }

  Future<void> kapat() async {
    _token = null;
    _kullanici = null;
    notifyListeners();
    final tercihler = await SharedPreferences.getInstance();
    await tercihler.remove(_tokenAnahtari);
    await tercihler.remove(_kullaniciAnahtari);
  }
}

/// Uygulama genelinde tek oturum.
final oturum = Oturum();

/// Backend JWT'ye geçene kadar `x-kullanici-id` de gönderilir.
Map<String, String> kimlikBasliklari(String kullaniciId) => {
      'content-type': 'application/json',
      'x-kullanici-id': kullaniciId,
      if (oturum.token != null && oturum.token != 'gelistirme')
        'authorization': 'Bearer ${oturum.token}',
    };
