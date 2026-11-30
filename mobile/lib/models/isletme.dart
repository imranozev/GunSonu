/// GET /ilanlar/benim kaydı: işletmenin kendi ilanı ve durumu.
class IsletmeIlani {
  final String id;
  final String urunAdi;
  final int toplamAdet;
  final int kalanAdet;
  final int bekleyenAdet;
  final int teslimEdilenAdet;
  final String durum; // yayinda / tukendi / bitti / kaldirildi
  final DateTime teslimBitis;
  final String? fotoUrl;

  const IsletmeIlani({
    required this.id,
    required this.urunAdi,
    required this.toplamAdet,
    required this.kalanAdet,
    required this.bekleyenAdet,
    required this.teslimEdilenAdet,
    required this.durum,
    required this.teslimBitis,
    this.fotoUrl,
  });

  factory IsletmeIlani.fromJson(Map<String, dynamic> j) => IsletmeIlani(
        id: j['id'] as String,
        urunAdi: j['urun_adi'] as String,
        toplamAdet: (j['toplam_adet'] as num).toInt(),
        kalanAdet: (j['kalan_adet'] as num).toInt(),
        bekleyenAdet: (j['bekleyen_adet'] as num? ?? 0).toInt(),
        teslimEdilenAdet: (j['teslim_edilen_adet'] as num? ?? 0).toInt(),
        durum: j['durum'] as String,
        teslimBitis: DateTime.parse(j['teslim_bitis'] as String).toLocal(),
        fotoUrl: j['foto_url'] as String?,
      );

  String get durumMetni => switch (durum) {
        'yayinda' => 'Yayında',
        'tukendi' => 'Tükendi',
        'bitti' => 'Süresi bitti',
        'kaldirildi' => 'Kaldırıldı',
        _ => durum,
      };
}

/// GET /isletmeler/benim/rapor
class AylikRapor {
  final String ay;
  final int ilanSayisi;
  final int paylasilanUrun;
  final int teslimEdilenUrun;
  final int gelinmeyenUrun;
  final int kalanUrun;
  final double kurtarmaOrani;
  final double? ortalamaPuan;
  final int sikayetSayisi;

  const AylikRapor({
    required this.ay,
    required this.ilanSayisi,
    required this.paylasilanUrun,
    required this.teslimEdilenUrun,
    required this.gelinmeyenUrun,
    required this.kalanUrun,
    required this.kurtarmaOrani,
    required this.ortalamaPuan,
    required this.sikayetSayisi,
  });

  factory AylikRapor.fromJson(Map<String, dynamic> j) => AylikRapor(
        ay: j['ay'] as String,
        ilanSayisi: (j['ilan_sayisi'] as num).toInt(),
        paylasilanUrun: (j['paylasilan_urun'] as num).toInt(),
        teslimEdilenUrun: (j['teslim_edilen_urun'] as num).toInt(),
        gelinmeyenUrun: (j['gelinmeyen_urun'] as num).toInt(),
        kalanUrun: (j['kalan_urun'] as num).toInt(),
        kurtarmaOrani: (j['kurtarma_orani'] as num).toDouble(),
        ortalamaPuan: (j['ortalama_puan'] as num?)?.toDouble(),
        sikayetSayisi: (j['sikayet_sayisi'] as num? ?? 0).toInt(),
      );
}
