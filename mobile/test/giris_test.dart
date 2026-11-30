import 'dart:convert';

import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:gunsonu/data/ilan_api.dart';
import 'package:gunsonu/data/kimlik_api.dart';
import 'package:gunsonu/data/oturum.dart';
import 'package:gunsonu/features/profil/giris_ekrani.dart';
import 'package:gunsonu/features/profil/profil_ekrani.dart';
import 'package:gunsonu/models/kullanici.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:shared_preferences/shared_preferences.dart';

const _kullaniciJson = {
  'id': 'k1',
  'ad_soyad': 'Ayşe Yılmaz',
  'telefon': '+905321234567',
  'rol': 'alici',
  'dogrulama_durumu': 'onayli',
  'ihlal_sayisi': 1,
  'askiya_alinma_bitis': null,
};

http.Response _json(Object govde, int durum) =>
    http.Response.bytes(utf8.encode(jsonEncode(govde)), durum);

void main() {
  setUp(() => SharedPreferences.setMockInitialValues({}));

  group('telefonuDuzenle', () {
    test('farklı yazımları +90 biçimine çevirir', () {
      expect(telefonuDuzenle('0532 123 45 67'), '+905321234567');
      expect(telefonuDuzenle('5321234567'), '+905321234567');
      expect(telefonuDuzenle('+90 (532) 123-45-67'), '+905321234567');
    });

    test('cep numarası olmayanları reddeder', () {
      expect(telefonuDuzenle('0212 123 45 67'), isNull);
      expect(telefonuDuzenle('53212345'), isNull);
      expect(telefonuDuzenle(''), isNull);
    });
  });

  group('KimlikApi', () {
    test('kod gönderir ve doğrulayınca token + kullanıcı döner', () async {
      final istekler = <http.Request>[];
      final api = KimlikApi(
        tabanUrl: 'http://test/api',
        istemci: MockClient((req) async {
          istekler.add(req);
          if (req.url.path.endsWith('/auth/sms')) return http.Response('', 204);
          return _json({'token': 'jwt-1', 'kullanici': _kullaniciJson}, 200);
        }),
      );

      await api.kodGonder('+905321234567');
      final sonuc = await api.dogrula('+905321234567', '654321');

      expect(istekler.map((r) => r.url.path),
          ['/api/auth/sms', '/api/auth/sms/dogrula']);
      expect(jsonDecode(istekler.last.body),
          {'telefon': '+905321234567', 'kod': '654321'});
      expect(sonuc.token, 'jwt-1');
      expect(sonuc.kullanici.adSoyad, 'Ayşe Yılmaz');
      expect(sonuc.kullanici.ihlalSayisi, 1);
    });

    test('yanlış kodda sunucu mesajını iletir', () async {
      final api = KimlikApi(
        tabanUrl: 'http://test/api',
        istemci: MockClient((_) async => _json({'message': 'Kod hatalı'}, 401)),
      );
      expect(
        () => api.dogrula('+905321234567', '000000'),
        throwsA(isA<ApiHatasi>().having((h) => h.mesaj, 'mesaj', 'Kod hatalı')),
      );
    });
  });

  group('Oturum', () {
    test('açılan oturum cihazdan geri yüklenir, kapatınca silinir', () async {
      final ilk = Oturum();
      await ilk.ac('jwt-1', Kullanici.fromJson(_kullaniciJson));

      final yeni = Oturum();
      await yeni.yukle();
      expect(yeni.acik, isTrue);
      expect(yeni.token, 'jwt-1');
      expect(yeni.kullanici!.telefon, '+905321234567');

      await yeni.kapat();
      final son = Oturum();
      await son.yukle();
      expect(son.acik, isFalse);
    });
  });

  testWidgets('SMS ile giriş yapınca profil hesap bilgilerini gösterir',
      (tester) async {
    final oturum = Oturum();
    final api = KimlikApi(
      tabanUrl: 'http://test/api',
      istemci: MockClient((req) async {
        if (req.url.path.endsWith('/auth/sms')) return http.Response('', 204);
        return _json({'token': 'jwt-1', 'kullanici': _kullaniciJson}, 200);
      }),
    );
    await tester.pumpWidget(
        MaterialApp(home: ProfilEkrani(oturum: oturum, api: api)));

    expect(find.text('Henüz giriş yapmadın'), findsOneWidget);
    await tester.tap(find.text('SMS ile giriş yap'));
    await tester.pumpAndSettle();

    // Geçersiz numara
    await tester.enterText(find.byKey(const Key('telefon')), '0212 123 45 67');
    await tester.tap(find.text('Kod gönder'));
    await tester.pump();
    expect(find.textContaining('Geçerli bir cep telefonu'), findsOneWidget);

    await tester.enterText(find.byKey(const Key('telefon')), '0532 123 45 67');
    await tester.tap(find.text('Kod gönder'));
    await tester.pump();
    await tester.pump();
    expect(find.textContaining('+905321234567 numarasına'), findsOneWidget);
    expect(find.textContaining('Tekrar gönder (60 sn)'), findsOneWidget);

    await tester.enterText(find.byKey(const Key('kod')), '654321');
    await tester.tap(find.text('Doğrula ve giriş yap'));
    await tester.pumpAndSettle();

    expect(oturum.token, 'jwt-1');
    expect(find.text('Ayşe Yılmaz'), findsOneWidget);
    expect(find.text('Kurum onaylı'), findsOneWidget);
    expect(find.textContaining('1/3'), findsOneWidget);
  });

  testWidgets('sunucu yokken debug modda geliştirme koduyla girilir',
      (tester) async {
    final oturum = Oturum();
    final api = KimlikApi(
      tabanUrl: 'http://test/api',
      istemci: MockClient((_) async => throw Exception('bağlantı yok')),
    );
    await tester.pumpWidget(MaterialApp(home: GirisEkrani(oturum: oturum, api: api)));

    await tester.enterText(find.byKey(const Key('telefon')), '5321234567');
    await tester.tap(find.text('Kod gönder'));
    await tester.pump();
    await tester.pump();
    expect(find.textContaining('Geliştirme girişi için kod: 123456'), findsOneWidget);

    await tester.enterText(find.byKey(const Key('kod')), '111111');
    await tester.tap(find.text('Doğrula ve giriş yap'));
    await tester.pump();
    expect(find.text('Kod hatalı.'), findsOneWidget);
    expect(oturum.acik, isFalse);

    await tester.enterText(find.byKey(const Key('kod')), '123456');
    await tester.tap(find.text('Doğrula ve giriş yap'));
    await tester.pumpAndSettle();
    expect(oturum.acik, isTrue);
    expect(oturum.kullanici!.adSoyad, 'Geliştirme Hesabı');
  });
}
