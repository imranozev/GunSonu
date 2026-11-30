/// Backend `kullanici` tablosunun mobilde gereken alanları.
class Kullanici {
  final String id;
  final String adSoyad;
  final String telefon;
  final String rol; // alici / isletme / yonetici
  final String dogrulamaDurumu; // beklemede / onayli / reddedildi
  final int ihlalSayisi;
  final DateTime? askiyaAlinmaBitis;
  final DateTime? basvuruZamani; // ihtiyaç sahibi başvurusu gönderildiyse

  const Kullanici({
    required this.id,
    required this.adSoyad,
    required this.telefon,
    required this.rol,
    required this.dogrulamaDurumu,
    this.ihlalSayisi = 0,
    this.askiyaAlinmaBitis,
    this.basvuruZamani,
  });

  factory Kullanici.fromJson(Map<String, dynamic> json) {
    final aski = json['askiya_alinma_bitis'] as String?;
    final basvuru = json['basvuru_zamani'] as String?;
    return Kullanici(
      id: json['id'] as String,
      adSoyad: json['ad_soyad'] as String? ?? '',
      telefon: json['telefon'] as String,
      rol: json['rol'] as String? ?? 'alici',
      dogrulamaDurumu: json['dogrulama_durumu'] as String? ?? 'beklemede',
      ihlalSayisi: json['ihlal_sayisi'] as int? ?? 0,
      askiyaAlinmaBitis: aski == null ? null : DateTime.parse(aski).toLocal(),
      basvuruZamani: basvuru == null ? null : DateTime.parse(basvuru).toLocal(),
    );
  }

  Map<String, dynamic> toJson() => {
        'id': id,
        'ad_soyad': adSoyad,
        'telefon': telefon,
        'rol': rol,
        'dogrulama_durumu': dogrulamaDurumu,
        'ihlal_sayisi': ihlalSayisi,
        'askiya_alinma_bitis': askiyaAlinmaBitis?.toUtc().toIso8601String(),
        'basvuru_zamani': basvuruZamani?.toUtc().toIso8601String(),
      };

  Kullanici copyWith({String? adSoyad, String? dogrulamaDurumu, DateTime? basvuruZamani}) =>
      Kullanici(
        id: id,
        adSoyad: adSoyad ?? this.adSoyad,
        telefon: telefon,
        rol: rol,
        dogrulamaDurumu: dogrulamaDurumu ?? this.dogrulamaDurumu,
        ihlalSayisi: ihlalSayisi,
        askiyaAlinmaBitis: askiyaAlinmaBitis,
        basvuruZamani: basvuruZamani ?? this.basvuruZamani,
      );

  /// Alıcı onaylı değilse ve inceleme sürmüyorsa başvuru yapabilir.
  bool get basvurabilir =>
      rol == 'alici' &&
      (dogrulamaDurumu == 'reddedildi' ||
          (dogrulamaDurumu == 'beklemede' && basvuruZamani == null));

  bool get askida =>
      askiyaAlinmaBitis != null && askiyaAlinmaBitis!.isAfter(DateTime.now());

  String get rolMetni => switch (rol) {
        'alici' => 'Alıcı',
        'isletme' => 'İşletme',
        'yonetici' => 'Yönetici',
        _ => rol,
      };

  String get dogrulamaMetni => switch (dogrulamaDurumu) {
        'onayli' => 'Kurum onaylı',
        'beklemede' => basvuruZamani == null ? 'Başvuru yapılmadı' : 'Başvuru inceleniyor',
        'reddedildi' => 'Başvuru reddedildi',
        _ => dogrulamaDurumu,
      };
}

/// "0532 123 45 67", "5321234567", "+90 532 123 45 67" → "+905321234567".
/// Türkiye cep numarası değilse null.
String? telefonuDuzenle(String girdi) {
  var rakam = girdi.replaceAll(RegExp(r'\D'), '');
  if (rakam.startsWith('90') && rakam.length == 12) rakam = rakam.substring(2);
  if (rakam.startsWith('0') && rakam.length == 11) rakam = rakam.substring(1);
  if (rakam.length != 10 || !rakam.startsWith('5')) return null;
  return '+90$rakam';
}
