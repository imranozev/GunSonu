import 'package:flutter/foundation.dart';
import 'package:flutter/material.dart';
import 'package:flutter_map/flutter_map.dart';
import 'package:latlong2/latlong.dart';

import '../../core/bilesenler.dart';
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
            initialChildSize: 0.42,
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
            for (final ilan in _ilanlar)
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
            const SizedBox(height: 14),
            BolumBasligi(
              'Gün sonu ürünleri',
              sag: _yukleniyor
                  ? const SizedBox(
                      width: 18,
                      height: 18,
                      child: CircularProgressIndicator(strokeWidth: 2.5))
                  : Rozet('${_ilanlar.length} ilan',
                      arkaPlan: Renkler.turuncuAcik, renk: Renkler.turuncu),
            ),
            if (!_yukleniyor && _ilanlar.isEmpty)
              const BosDurum(
                ikon: Icons.bakery_dining_outlined,
                baslik: 'Şu an 3 km içinde paylaşılan ürün yok',
                aciklama: 'Yeni ilanlar bildirimle duyurulacak.',
              )
            else
              for (final ilan in _ilanlar)
                IlanKarti(ilan: ilan, onTap: () => _detayaGit(ilan)),
          ],
        ),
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
    return Stack(
      clipBehavior: Clip.none,
      alignment: Alignment.topCenter,
      children: [
        Positioned(
          bottom: 2,
          child: Transform.rotate(
            angle: 0.785398,
            child: Container(width: 14, height: 14, color: Renkler.turuncu),
          ),
        ),
        Container(
          width: 48,
          height: 48,
          decoration: BoxDecoration(
            color: Colors.white,
            shape: BoxShape.circle,
            border: Border.all(color: Renkler.turuncu, width: 3),
            boxShadow: const [
              BoxShadow(
                  color: Color(0x33000000), blurRadius: 8, offset: Offset(0, 3)),
            ],
          ),
          alignment: Alignment.center,
          child: Icon(kategoriIkonu(ilan.kategori),
              color: Renkler.turuncu, size: 24),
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
