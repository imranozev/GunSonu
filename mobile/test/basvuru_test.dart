import 'dart:convert';

import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:gunsonu/data/kimlik_api.dart';
import 'package:gunsonu/data/oturum.dart';
import 'package:gunsonu/features/profil/profil_ekrani.dart';
import 'package:gunsonu/models/kullanici.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:shared_preferences/shared_preferences.dart';

Map<String, dynamic> _kullanici({String durum = 'beklemede', String? basvuru}) => {
      'id': 'k1',
      'ad_soyad': '',
      'telefon': '+905321234567',
      'rol': 'alici',
      'dogrulama_durumu': durum,
      'ihlal_sayisi': 0,
      'basvuru_zamani': basvuru,
    };

void main() {
  setUp(() => SharedPreferences.setMockInitialValues({}));

  group('basvurabilir', () {
    test('yalnızca onaysız ve incelemesi sürmeyen alıcı başvurabilir', () {
      expect(Kullanici.fromJson(_kullanici()).basvurabilir, isTrue);
      expect(Kullanici.fromJson(_kullanici(durum: 'reddedildi')).basvurabilir, isTrue);
      expect(
          Kullanici.fromJson(_kullanici(basvuru: '2026-11-29T10:00:00.000Z')).basvurabilir,
          isFalse);
      expect(Kullanici.fromJson(_kullanici(durum: 'onayli')).basvurabilir, isFalse);
      expect(
          Kullanici.fromJson({..._kullanici(), 'rol': 'isletme'}).basvurabilir, isFalse);
    });
  });

  test('başvuru token ile gönderilir, boş referans gönderilmez', () async {
    late http.Request istek;
    final api = KimlikApi(
      tabanUrl: 'http://test/api',
      istemci: MockClient((req) async {
        istek = req;
        return http.Response.bytes(
            utf8.encode(jsonEncode(
                _kullanici(basvuru: '2026-11-29T10:00:00.000Z'))),
            200);
      }),
    );
    final sonuc = await api.basvuruGonder(
      'jwt-1',
      const BasvuruBilgisi(
          adSoyad: 'Ayşe Yılmaz', kurum: 'muhtarlik', ilce: 'Bağcılar', referansNo: ''),
    );

    expect(istek.url.path, '/api/kullanicilar/ben/basvuru');
    expect(istek.headers['authorization'], 'Bearer jwt-1');
    expect(jsonDecode(istek.body),
        {'ad_soyad': 'Ayşe Yılmaz', 'kurum': 'muhtarlik', 'ilce': 'Bağcılar'});
    expect(sonuc.dogrulamaMetni, 'Başvuru inceleniyor');
  });

  testWidgets('onaysız alıcı formu doldurup başvurunca inceleme durumuna geçer',
      (tester) async {
    tester.view.physicalSize = const Size(800, 1600);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.reset);

    final oturum = Oturum();
    await oturum.ac('jwt-1', Kullanici.fromJson(_kullanici()));
    Map<String, dynamic>? gonderilen;
    final api = KimlikApi(
      tabanUrl: 'http://test/api',
      istemci: MockClient((req) async {
        gonderilen = jsonDecode(req.body) as Map<String, dynamic>;
        return http.Response.bytes(
            utf8.encode(jsonEncode({
              ..._kullanici(basvuru: '2026-11-29T10:00:00.000Z'),
              'ad_soyad': 'Ayşe Yılmaz',
            })),
            200);
      }),
    );
    await tester.pumpWidget(MaterialApp(home: ProfilEkrani(oturum: oturum, api: api)));

    expect(find.text('Başvuru yapılmadı'), findsOneWidget);
    await tester.tap(find.text('Başvuru yap'));
    await tester.pumpAndSettle();

    // Boş form gönderilmez
    await tester.tap(find.text('Başvuruyu gönder'));
    await tester.pump();
    expect(find.text('Ad soyad gerekli'), findsOneWidget);
    expect(find.text('Kurum seçin'), findsOneWidget);
    expect(gonderilen, isNull);

    await tester.enterText(find.byKey(const Key('adSoyad')), 'Ayşe Yılmaz');
    await tester.tap(find.byKey(const Key('kurum')));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Muhtarlık').last);
    await tester.pumpAndSettle();
    await tester.enterText(find.byKey(const Key('ilce')), 'Bağcılar');

    // KVKK onayı olmadan gönderilmez
    await tester.tap(find.text('Başvuruyu gönder'));
    await tester.pump();
    expect(find.textContaining('aydınlatma metnini onaylayın'), findsOneWidget);
    expect(gonderilen, isNull);

    await tester.tap(find.byKey(const Key('kvkk')));
    await tester.tap(find.text('Başvuruyu gönder'));
    await tester.pumpAndSettle();

    expect(gonderilen, {'ad_soyad': 'Ayşe Yılmaz', 'kurum': 'muhtarlik', 'ilce': 'Bağcılar'});
    expect(find.text('Başvuru inceleniyor'), findsOneWidget);
    expect(find.text('Başvuru yap'), findsNothing);
    expect(oturum.kullanici!.basvuruZamani, isNotNull);
  });
}
