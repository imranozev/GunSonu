import 'package:flutter/foundation.dart';
import 'package:flutter/material.dart';
import 'package:flutter_map/flutter_map.dart';
import 'package:latlong2/latlong.dart';

import '../../core/bilesenler.dart';
import '../../core/kategori.dart';
import '../../core/tema.dart';
import '../../data/ilan_api.dart';
import '../../data/konum_servisi.dart';
import '../../data/ornek_veri.dart';
import '../../models/ilan.dart';
import '../ilan/ilan_detay_ekrani.dart';
import '../ilan/widgets/ilan_karti.dart';

class HaritaEkrani extends StatefulWidget {
  final IlanApi? api;

  const HaritaEkrani({super.key, this.api});

  @override
  State<HaritaEkrani> createState() => _HaritaEkraniState();
}

class _HaritaEkraniState extends State<HaritaEkrani> {
  static const _yaricapMetre = 3000;
  static const _yakinlik = 15.0;

  late final IlanApi _api = widget.api ?? IlanApi();
  final _harita = MapController();
  bool _haritaHazir = false;

  LatLng _benimKonumum = varsayilanKonum;
  LatLng _aramaMerkezi = varsayilanKonum;
  LatLng _haritaMerkezi = varsayilanKonum;
  List<Ilan> _ilanlar = const [];
  String? _kategori; // null: tümü

  List<Ilan> get _gorunen => _kategori == null
      ? _ilanlar
      : _ilanlar.where((i) => i.kategori == _kategori).toList();
  bool _yukleniyor = true;
  bool _bolgeDegisti = false;
  String? _konumUyarisi;
  String? _sunucuUyarisi;

  @override
  void initState() {
    super.initState();
    _baslat();
  }

  Future<void> _baslat() async {
    final konum = await KonumServisi.mevcutKonum();
    if (!mounted) return;
    setState(() {
      if (konum != null) _benimKonumum = konum;
      _konumUyarisi =
          konum == null ? 'Konum alınamadı, varsayılan bölge gösteriliyor.' : null;
      _aramaMerkezi = _benimKonumum;
    });
    if (_haritaHazir) _harita.move(_benimKonumum, _yakinlik);
    await _ilanlariGetir();
  }

  Future<void> _ilanlariGetir() async {
    setState(() {
      _yukleniyor = true;
      _bolgeDegisti = false;
    });
    try {
      final ilanlar =
          await _api.yakindakiler(_aramaMerkezi, yaricapMetre: _yaricapMetre);
      if (!mounted) return;
      setState(() {
        _ilanlar = ilanlar;
        _sunucuUyarisi = null;
      });
    } on ApiHatasi catch (hata) {
      if (!mounted) return;
      setState(() {
        _ilanlar = kDebugMode ? ornekIlanlar() : const [];
        _sunucuUyarisi =
            kDebugMode ? '$hata. Örnek veri gösteriliyor.' : hata.toString();
      });
    } finally {
      if (mounted) setState(() => _yukleniyor = false);
    }
  }

  void _buBolgedeAra() {
    _aramaMerkezi = _haritaMerkezi;
    _ilanlariGetir();
  }

  void _konumumaDon() {
    _harita.move(_benimKonumum, _yakinlik);
    if (_aramaMerkezi != _benimKonumum) {
      _aramaMerkezi = _benimKonumum;
      _ilanlariGetir();
    }
  }

  void _detayaGit(Ilan ilan) {
    Navigator.of(context).push(
      MaterialPageRoute(builder: (_) => IlanDetayEkrani(ilan: ilan)),
    );
  }

  @override
  Widget build(BuildContext context) {
    final uyari = _sunucuUyarisi ?? _konumUyarisi;
    return Scaffold(
      body: Stack(
        children: [
          Positioned.fill(child: _haritaKatmani()),
          SafeArea(
            child: Padding(
              padding: const EdgeInsets.fromLTRB(16, 12, 16, 0),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  _UstBaslik(
                    ilanSayisi: _ilanlar.length,
                    yukleniyor: _yukleniyor,
                    onYenile: _ilanlariGetir,
                  ),
                  if (uyari != null) ...[
                    const SizedBox(height: 8),
                    _UyariBandi(uyari),
                  ],
                  const SizedBox(height: 10),
                  Row(
                    children: [
                      const Spacer(),
                      if (_bolgeDegisti)
                        FilledButton.icon(
                          style: FilledButton.styleFrom(
                            minimumSize: const Size(0, 42),
                            shape: const StadiumBorder(),
                            elevation: 4,
                          ),
                          onPressed: _yukleniyor ? null : _buBolgedeAra,
                          icon: const Icon(Icons.search, size: 18),
                          label: const Text('Bu bölgede ara'),
                        ),
                      const Spacer(),
                      _YuvarlakDugme(
                        ikon: Icons.my_location,
                        ipucu: 'Konumuma dön',
                        onTap: _konumumaDon,
                      ),
                    ],
                  ),
                ],
              ),
            ),
          ),
          DraggableScrollableSheet(
            initialChildSize: 0.5,
            minChildSize: 0.16,
            maxChildSize: 0.88,
            snap: true,
            builder: (context, kaydirma) => _altPanel(kaydirma),
          ),
        ],
      ),
    );
  }

  Widget _haritaKatmani() {
    return FlutterMap(
      mapController: _harita,
      options: MapOptions(
        initialCenter: _benimKonumum,
        initialZoom: _yakinlik,
        onMapReady: () {
          _haritaHazir = true;
          _harita.move(_benimKonumum, _yakinlik);
        },
        onPositionChanged: (kamera, kullaniciHareketi) {
          _haritaMerkezi = kamera.center;
          if (!kullaniciHareketi || _bolgeDegisti) return;
          final kayma =
              const Distance().as(LengthUnit.Meter, _aramaMerkezi, kamera.center);
          if (kayma > _yaricapMetre / 3) {
            setState(() => _bolgeDegisti = true);
          }
        },
      ),
      children: [
        TileLayer(
          urlTemplate: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
          userAgentPackageName: 'com.gunsonu.app',
        ),
        CircleLayer(circles: [
          CircleMarker(
            point: _aramaMerkezi,
            radius: _yaricapMetre.toDouble(),
            useRadiusInMeter: true,
            color: const Color(0x121E5C45),
            borderColor: const Color(0x661E5C45),
            borderStrokeWidth: 1.5,
          ),
        ]),
        MarkerLayer(
          markers: [
            Marker(
              point: _benimKonumum,
              width: 34,
              height: 34,
              child: Container(
                decoration: const BoxDecoration(
                  color: Color(0x332F80ED),
                  shape: BoxShape.circle,
                ),
                alignment: Alignment.center,
                child: Container(
                  width: 18,
                  height: 18,
                  decoration: BoxDecoration(
                    color: const Color(0xFF2F80ED),
                    shape: BoxShape.circle,
                    border: Border.all(color: Colors.white, width: 3),
                  ),
                ),
              ),
            ),
            for (final ilan in _gorunen)
              Marker(
                point: ilan.konum,
                width: 54,
                height: 62,
                alignment: Alignment.topCenter,
                child: GestureDetector(
                  onTap: () => _detayaGit(ilan),
                  child: _IlanIgnesi(ilan: ilan),
                ),
              ),
          ],
        ),
        const RichAttributionWidget(
          attributions: [TextSourceAttribution('OpenStreetMap katkıcıları')],
        ),
      ],
    );
  }

  Widget _altPanel(ScrollController kaydirma) {
    return Container(
      decoration: const BoxDecoration(
        color: Renkler.zemin,
        borderRadius: BorderRadius.vertical(top: Radius.circular(28)),
        boxShadow: [
          BoxShadow(color: Color(0x26000000), blurRadius: 24, offset: Offset(0, -4)),
        ],
      ),
      child: ClipRRect(
        borderRadius: const BorderRadius.vertical(top: Radius.circular(28)),
        child: ListView(
          controller: kaydirma,
          padding: const EdgeInsets.fromLTRB(16, 10, 16, 24),
          children: [
            Center(
              child: Container(
                width: 44,
                height: 5,
                decoration: BoxDecoration(
                  color: const Color(0xFFD5CEC0),
                  borderRadius: BorderRadius.circular(3),
                ),
              ),
            ),
            const SizedBox(height: 12),
            const Text('Bugün kurtarmaya hazır',
                style: TextStyle(
                    fontSize: 22,
                    fontWeight: FontWeight.w800,
                    color: Renkler.yesilKoyu,
                    letterSpacing: -0.4)),
            const SizedBox(height: 2),
            Text(
              _yukleniyor
                  ? 'İlanlar yükleniyor…'
                  : '${_ilanlar.length} ilan · israf olmadan sofraya',
              style: const TextStyle(color: Renkler.metinSoluk),
            ),
            const SizedBox(height: 14),
            _KategoriSeridi(
              secili: _kategori,
              sayilar: {
                for (final k in kategoriler)
                  k.kod: _ilanlar.where((i) => i.kategori == k.kod).length,
              },
              toplam: _ilanlar.length,
              onSec: (k) => setState(() => _kategori = k),
            ),
            if (_yukleniyor && _ilanlar.isEmpty)
              const Padding(
                padding: EdgeInsets.all(32),
                child: Center(child: CircularProgressIndicator()),
              )
            else if (_gorunen.isEmpty)
              BosDurum(
                ikon: Icons.bakery_dining_outlined,
                baslik: _kategori == null
                    ? 'Şu an 3 km içinde paylaşılan ürün yok'
                    : 'Bu kategoride şu an ilan yok',
                aciklama: 'Yeni ilanlar bildirimle duyurulacak.',
              )
            else ...[
              if (_gorunen.length > 1) ...[
                const SizedBox(height: 18),
                const BolumBasligi('Yakında bitiyor',
                    sag: Icon(Icons.local_fire_department,
                        color: Renkler.turuncu)),
                SizedBox(
                  height: 150,
                  child: ListView.separated(
                    scrollDirection: Axis.horizontal,
                    clipBehavior: Clip.none,
                    itemCount: _gorunen.length.clamp(0, 4),
                    separatorBuilder: (_, __) => const SizedBox(width: 12),
                    itemBuilder: (_, i) {
                      final sirali = [..._gorunen]
                        ..sort((a, b) => a.teslimBitis.compareTo(b.teslimBitis));
                      return Belirme(
                        sira: i,
                        child: OneCikanKart(
                          ilan: sirali[i],
                          onTap: () => _detayaGit(sirali[i]),
                        ),
                      );
                    },
                  ),
                ),
              ],
              const SizedBox(height: 18),
              BolumBasligi('Yakınındaki ürünler',
                  sag: Rozet('${_gorunen.length} ilan',
                      arkaPlan: Renkler.turuncuAcik, renk: Renkler.turuncu)),
              for (final (i, ilan) in _gorunen.indexed)
                Belirme(
                  key: ValueKey('${_kategori}_${ilan.id}'),
                  sira: i,
                  child: IlanKarti(ilan: ilan, onTap: () => _detayaGit(ilan)),
                ),
            ],
          ],
        ),
      ),
    );
  }
}

class _KategoriSeridi extends StatelessWidget {
  final String? secili;
  final Map<String, int> sayilar;
  final int toplam;
  final ValueChanged<String?> onSec;

  const _KategoriSeridi(
      {required this.secili,
      required this.sayilar,
      required this.toplam,
      required this.onSec});

  @override
  Widget build(BuildContext context) {
    Widget cip(String? kod, String ad, IconData ikon, Color renk, Color acik,
        int adet) {
      final aktif = secili == kod;
      return GestureDetector(
        onTap: () => onSec(kod),
        child: AnimatedContainer(
          duration: const Duration(milliseconds: 220),
          curve: Curves.easeOut,
          width: 84,
          padding: const EdgeInsets.symmetric(vertical: 10),
          decoration: BoxDecoration(
            color: aktif ? renk : Colors.white,
            borderRadius: BorderRadius.circular(20),
            border: Border.all(color: aktif ? renk : Renkler.kenar),
            boxShadow: aktif
                ? [
                    BoxShadow(
                        color: renk.withValues(alpha: 0.35),
                        blurRadius: 12,
                        offset: const Offset(0, 5))
                  ]
                : null,
          ),
          child: Column(children: [
            Container(
              width: 40,
              height: 40,
              decoration: BoxDecoration(
                color: aktif ? Colors.white.withValues(alpha: 0.25) : acik,
                shape: BoxShape.circle,
              ),
              child: Icon(ikon, size: 22, color: aktif ? Colors.white : renk),
            ),
            const SizedBox(height: 6),
            Text(ad,
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: TextStyle(
                    fontSize: 11.5,
                    fontWeight: FontWeight.w800,
                    color: aktif ? Colors.white : Renkler.metin)),
            Text('$adet ilan',
                style: TextStyle(
                    fontSize: 10.5,
                    color: aktif ? Colors.white70 : Renkler.metinSoluk)),
          ]),
        ),
      );
    }

    return SizedBox(
      height: 104,
      child: ListView(
        scrollDirection: Axis.horizontal,
        clipBehavior: Clip.none,
        children: [
          cip(null, 'Tümü', Icons.apps, Renkler.yesil, Renkler.yesilAcik,
              toplam),
          for (final k in kategoriler) ...[
            const SizedBox(width: 10),
            cip(k.kod, k.ad.split(' ').first, k.ikon, k.renk, k.acik,
                sayilar[k.kod] ?? 0),
          ],
        ],
      ),
    );
  }
}

class _UstBaslik extends StatelessWidget {
  final int ilanSayisi;
  final bool yukleniyor;
  final VoidCallback onYenile;

  const _UstBaslik(
      {required this.ilanSayisi,
      required this.yukleniyor,
      required this.onYenile});

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.fromLTRB(14, 10, 6, 10),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(20),
        boxShadow: yumusakGolge,
      ),
      child: Row(
        children: [
          Container(
            width: 42,
            height: 42,
            decoration: BoxDecoration(
              gradient: const LinearGradient(
                colors: [Renkler.yesil, Renkler.yesilKoyu],
                begin: Alignment.topLeft,
                end: Alignment.bottomRight,
              ),
              borderRadius: BorderRadius.circular(13),
            ),
            child: const Icon(Icons.eco, color: Colors.white, size: 22),
          ),
          const SizedBox(width: 12),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const Text('Yakınımdaki ürünler',
                    style: TextStyle(
                        fontSize: 17,
                        fontWeight: FontWeight.w800,
                        color: Renkler.yesilKoyu)),
                Text(
                  yukleniyor ? 'Aranıyor…' : '3 km içinde $ilanSayisi ilan',
                  style: const TextStyle(fontSize: 13, color: Renkler.metinSoluk),
                ),
              ],
            ),
          ),
          IconButton(
            tooltip: 'Yenile',
            icon: const Icon(Icons.refresh, color: Renkler.yesil),
            onPressed: yukleniyor ? null : onYenile,
          ),
        ],
      ),
    );
  }
}

class _YuvarlakDugme extends StatelessWidget {
  final IconData ikon;
  final String ipucu;
  final VoidCallback onTap;

  const _YuvarlakDugme(
      {required this.ikon, required this.ipucu, required this.onTap});

  @override
  Widget build(BuildContext context) {
    return Tooltip(
      message: ipucu,
      child: Material(
        color: Colors.white,
        shape: const CircleBorder(),
        elevation: 3,
        shadowColor: const Color(0x55000000),
        child: InkWell(
          customBorder: const CircleBorder(),
          onTap: onTap,
          child: Padding(
            padding: const EdgeInsets.all(11),
            child: Icon(ikon, color: Renkler.yesil, size: 22),
          ),
        ),
      ),
    );
  }
}

/// Haritadaki ilan iğnesi: emoji + kalan adet.
class _IlanIgnesi extends StatelessWidget {
  final Ilan ilan;

  const _IlanIgnesi({required this.ilan});

  @override
  Widget build(BuildContext context) {
    final renk = kategoriStili(ilan.kategori).renk;
    return Stack(
      clipBehavior: Clip.none,
      alignment: Alignment.topCenter,
      children: [
        Positioned(
          bottom: 2,
          child: Transform.rotate(
            angle: 0.785398,
            child: Container(width: 14, height: 14, color: renk),
          ),
        ),
        Container(
          width: 48,
          height: 48,
          decoration: BoxDecoration(
            color: Colors.white,
            shape: BoxShape.circle,
            border: Border.all(color: renk, width: 3),
            boxShadow: const [
              BoxShadow(
                  color: Color(0x33000000), blurRadius: 8, offset: Offset(0, 3)),
            ],
          ),
          alignment: Alignment.center,
          child: Icon(kategoriIkonu(ilan.kategori), color: renk, size: 24),
        ),
        Positioned(
          top: -4,
          right: -2,
          child: Container(
            padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
            decoration: BoxDecoration(
              color: Renkler.yesil,
              borderRadius: BorderRadius.circular(10),
              border: Border.all(color: Colors.white, width: 2),
            ),
            child: Text('${ilan.kalanAdet}',
                style: const TextStyle(
                    color: Colors.white,
                    fontSize: 11,
                    fontWeight: FontWeight.w800)),
          ),
        ),
      ],
    );
  }
}

class _UyariBandi extends StatelessWidget {
  final String metin;

  const _UyariBandi(this.metin);

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
      decoration: BoxDecoration(
        color: Renkler.turuncuAcik,
        borderRadius: BorderRadius.circular(14),
        border: Border.all(color: const Color(0xFFF1CDA6)),
      ),
      child: Row(children: [
        const Icon(Icons.info_outline, size: 18, color: Renkler.turuncu),
        const SizedBox(width: 8),
        Expanded(
          child: Text(metin,
              style: const TextStyle(color: Renkler.metin, fontSize: 13)),
        ),
      ]),
    );
  }
}
