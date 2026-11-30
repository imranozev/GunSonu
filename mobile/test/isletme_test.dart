import 'dart:convert';
import 'dart:typed_data';

import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:gunsonu/data/ilan_api.dart';
import 'package:gunsonu/data/isletme_api.dart';
import 'package:gunsonu/data/rezervasyon_api.dart';
import 'package:gunsonu/features/degerlendirme/degerlendirme_ekrani.dart';
import 'package:gunsonu/features/isletme/isletme_paneli_ekrani.dart';
import 'package:gunsonu/features/isletme/qr_okut_ekrani.dart';
import 'package:gunsonu/models/rezervasyon.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';

http.Response _json(Object govde, [int kod = 200]) =>
    http.Response.bytes(utf8.encode(jsonEncode(govde)), kod,
        headers: {'content-type': 'application/json'});

const _rapor = {
  'ay': '2026-11',
  'ilan_sayisi': 4,
  'paylasilan_urun': 40,
  'teslim_edilen_urun': 25,
  'gelinmeyen_urun': 3,
  'kalan_urun': 12,
  'kurtarma_orani': 62.5,
  'ortalama_puan': 4.6,
  'sikayet_sayisi': 1,
};

const _ilanlar = {
  'toplam': 1,
  'sayfa': 1,
  'adet': 50,
  'kayitlar': [
    {
      'id': 'i1',
      'urun_adi': 'Kepekli Ekmek',
      'kategori': 'unlu_mamul',
      'toplam_adet': 10,
      'kalan_adet': 4,
      'son_tuketim_tarihi': '2026-11-30',
      'teslim_baslangic': '2026-11-30T15:00:00.000Z',
      'teslim_bitis': '2026-11-30T17:00:00.000Z',
      'isletme_adi': 'Yener Fırını',
      'foto_url': null,
      'durum': 'yayinda',
      'bekleyen_adet': 2,
      'teslim_edilen_adet': 4,
    }
  ],
};

void main() {
  test('ilanEkle kimliği döner, fotoğraf multipart yüklenir', () async {
    final istekler = <http.BaseRequest>[];
    final api = IsletmeApi(
      tabanUrl: 'http://test/api',
      kullaniciId: 'k1',
      istemci: MockClient.streaming((req, govde) async {
        istekler.add(req);
        final yanit = req.url.path.endsWith('/fotograf')
            ? {'id': 'i9', 'foto_url': '/yuklemeler/x.jpg'}
            : {'id': 'i9'};
        return http.StreamedResponse(
            Stream.value(utf8.encode(jsonEncode(yanit))),
            req.url.path.endsWith('/fotograf') ? 200 : 201);
      }),
    );
    expect(await api.ilanEkle({'urun_adi': 'Simit'}), 'i9');
    await api.fotografYukle('i9', Uint8List.fromList([0xFF, 0xD8, 0xFF]), 'a.jpg');
    final foto = istekler.last;
    expect(foto.url.path, '/api/ilanlar/i9/fotograf');
    expect(foto.headers['content-type'], startsWith('multipart/form-data'));
    expect(foto.headers['x-kullanici-id'], 'k1');
  });

  test('teslimAl hatalı kodda sunucu mesajını verir', () async {
    final api = IsletmeApi(
      tabanUrl: 'http://test/api',
      kullaniciId: 'k1',
      istemci: MockClient((req) async {
        final kod = jsonDecode(req.body)['qr_kodu'];
        return kod == 'GECERLI'
            ? _json({'id': 'r1', 'adet': 2, 'urun_adi': 'Simit'})
            : _json({'message': 'Geçersiz ya da kullanılmış kod'}, 404);
      }),
    );
    expect(await api.teslimAl(' GECERLI '), '2 × Simit');
    expect(() => api.teslimAl('YANLIS'),
        throwsA(isA<ApiHatasi>().having((h) => h.mesaj, 'mesaj', contains('Geçersiz'))));
  });

  testWidgets('işletme paneli raporu ve ilanları gösterir', (tester) async {
    final api = IsletmeApi(
      tabanUrl: 'http://test/api',
      kullaniciId: 'k1',
      istemci: MockClient((req) async =>
          req.url.path.endsWith('/rapor') ? _json(_rapor) : _json(_ilanlar)),
    );
    await tester.pumpWidget(MaterialApp(home: IsletmePaneliEkrani(api: api)));
    await tester.pumpAndSettle();
    expect(find.text('25'), findsOneWidget);
    expect(find.text('%63'), findsOneWidget);
    expect(find.text('Kepekli Ekmek'), findsOneWidget);
    expect(find.textContaining('2 bekliyor · 4 teslim'), findsOneWidget);
  });

  testWidgets('QR ekranında kod elle girilip teslim edilir', (tester) async {
    final api = IsletmeApi(
      tabanUrl: 'http://test/api',
      kullaniciId: 'k1',
      istemci: MockClient(
          (_) async => _json({'id': 'r1', 'adet': 1, 'urun_adi': 'Poğaça'})),
    );
    await tester.pumpWidget(
        MaterialApp(home: QrOkutEkrani(api: api, kameraKullan: false)));
    await tester.enterText(find.byType(TextField), 'ABC123');
    await tester.tap(find.text('Teslim et'));
    await tester.pumpAndSettle();
    expect(find.text('Teslim edildi: 1 × Poğaça'), findsOneWidget);
  });

  testWidgets('süresi dolan rezervasyonda yalnız şikâyet gönderilir', (tester) async {
    late Map<String, dynamic> gonderilen;
    final api = RezervasyonApi(
      tabanUrl: 'http://test/api',
      kullaniciId: 'a1',
      istemci: MockClient((req) async {
        gonderilen = jsonDecode(req.body) as Map<String, dynamic>;
        return _json({'id': 'd1'}, 201);
      }),
    );
    final r = Rezervasyon(
      id: 'r1',
      adet: 1,
      qrKodu: 'Q',
      durum: 'suresi_doldu',
      sonGecerlilik: DateTime(2026),
      urunAdi: 'Simit',
      isletmeAdi: 'Yener Fırını',
    );
    await tester.pumpWidget(MaterialApp(
        home: Scaffold(
            body: Builder(
                builder: (c) => TextButton(
                    onPressed: () => Navigator.of(c).push(MaterialPageRoute(
                        builder: (_) =>
                            DegerlendirmeEkrani(rezervasyon: r, api: api))),
                    child: const Text('aç'))))));
    await tester.tap(find.text('aç'));
    await tester.pumpAndSettle();
    expect(find.byType(SwitchListTile), findsNothing);
    expect(find.byIcon(Icons.star), findsNothing);
    await tester.enterText(find.byType(TextField), 'İşletme ürünü vermedi');
    await tester.tap(find.text('Şikâyeti gönder'));
    await tester.pumpAndSettle();
    expect(gonderilen['sikayet_mi'], true);
    expect(gonderilen['yorum'], 'İşletme ürünü vermedi');
  });
}
