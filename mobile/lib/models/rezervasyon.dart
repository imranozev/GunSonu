class Rezervasyon {
  final String id;
  final int adet;
  final String qrKodu;
  final String durum; // bekliyor / teslim / iptal / suresi_doldu
  final DateTime sonGecerlilik;
  final String urunAdi;
  final String isletmeAdi;

  const Rezervasyon({
    required this.id,
    required this.adet,
    required this.qrKodu,
    required this.durum,
    required this.sonGecerlilik,
    required this.urunAdi,
    required this.isletmeAdi,
  });

  /// POST yanıtında ürün/işletme adı yok; ayırtılan ilandan verilir.
  factory Rezervasyon.fromJson(Map<String, dynamic> json,
      {String? urunAdi, String? isletmeAdi}) {
    return Rezervasyon(
      id: json['id'] as String,
      adet: json['adet'] as int,
      qrKodu: json['qr_kodu'] as String,
      durum: json['durum'] as String,
      sonGecerlilik: DateTime.parse(json['son_gecerlilik'] as String).toLocal(),
      urunAdi: urunAdi ?? json['urun_adi'] as String,
      isletmeAdi: isletmeAdi ?? json['isletme_adi'] as String,
    );
  }

  bool get aktif => durum == 'bekliyor' && sonGecerlilik.isAfter(DateTime.now());

  String get durumMetni => switch (durum) {
        'bekliyor' => aktif ? 'Teslim bekleniyor' : 'Süresi doluyor',
        'teslim' => 'Teslim alındı',
        'iptal' => 'İptal edildi',
        'suresi_doldu' => 'Süresi doldu',
        _ => durum,
      };
}
