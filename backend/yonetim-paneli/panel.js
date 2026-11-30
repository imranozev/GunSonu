// GünSonu yönetim paneli: derleme gerektirmeyen tek sayfa. API ile aynı sunucudan sunulur.
// Kullanıcıdan gelen her metin `kac()` ile kaçışlanır (ad, işletme adı, adres: XSS).
'use strict';

const API = '/api';
const durum = { token: sessionStorage.getItem('token'), sekme: 'bekleyenler', sayfa: 1, filtre: {} };
const $ = (s) => document.querySelector(s);

const kac = (deger) =>
  String(deger ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const tarih = (t) => (t ? new Date(t).toLocaleString('tr-TR', { dateStyle: 'short', timeStyle: 'short' }) : '—');
const etiket = (metin, sinif = metin) => `<span class="etiket ${kac(sinif)}">${kac(metin)}</span>`;

function bildir(mesaj, hata = false) {
  const kutu = $('#bildirim');
  kutu.textContent = mesaj;
  kutu.className = `bildirim${hata ? ' hata' : ''}`;
  kutu.hidden = false;
  clearTimeout(bildir.zaman);
  bildir.zaman = setTimeout(() => (kutu.hidden = true), 4000);
}

async function istek(yol, { yontem = 'GET', govde } = {}) {
  const yanit = await fetch(API + yol, {
    method: yontem,
    headers: {
      'content-type': 'application/json',
      ...(durum.token && { authorization: `Bearer ${durum.token}` }),
    },
    body: govde && JSON.stringify(govde),
  });
  if (yanit.status === 401 && durum.token) {
    cikisYap();
    throw new Error('Oturum süresi doldu, tekrar giriş yapın');
  }
  const veri = yanit.status === 204 ? null : await yanit.json().catch(() => null);
  if (!yanit.ok) throw new Error(veri?.message ?? `Sunucu hatası (${yanit.status})`);
  return veri;
}

// ---------- Giriş ----------

let girisTelefonu = '';

$('#telefon-formu').addEventListener('submit', async (e) => {
  e.preventDefault();
  girisTelefonu = $('#telefon').value;
  try {
    await istek('/auth/sms', { yontem: 'POST', govde: { telefon: girisTelefonu } });
    $('#telefon-formu').hidden = true;
    $('#kod-formu').hidden = false;
    $('#kod').focus();
    bildir('Kod gönderildi');
  } catch (h) {
    bildir(h.message, true);
  }
});

$('#kod-formu').addEventListener('submit', async (e) => {
  e.preventDefault();
  try {
    const { token, kullanici } = await istek('/auth/sms/dogrula', {
      yontem: 'POST',
      govde: { telefon: girisTelefonu, kod: $('#kod').value },
    });
    if (kullanici.rol !== 'yonetici') throw new Error('Bu hesap yönetici değil');
    durum.token = token;
    sessionStorage.setItem('token', token);
    sessionStorage.setItem('telefon', kullanici.telefon);
    panelAc();
  } catch (h) {
    bildir(h.message, true);
  }
});

$('#numara-degistir').addEventListener('click', () => {
  $('#kod-formu').hidden = true;
  $('#telefon-formu').hidden = false;
});

function cikisYap() {
  durum.token = null;
  sessionStorage.clear();
  $('#panel').hidden = true;
  $('#oturum').hidden = true;
  $('#giris').hidden = false;
  $('#kod-formu').hidden = true;
  $('#telefon-formu').hidden = false;
}
$('#cikis').addEventListener('click', cikisYap);

// ---------- Panel ----------

async function panelAc() {
  $('#giris').hidden = true;
  $('#panel').hidden = false;
  $('#oturum').hidden = false;
  $('#oturum-telefon').textContent = sessionStorage.getItem('telefon') ?? '';
  await yenile();
}

async function yenile() {
  try {
    await Promise.all([ozetCiz(), sekmeCiz()]);
  } catch (h) {
    bildir(h.message, true);
  }
}

async function ozetCiz() {
  const o = await istek('/yonetim/ozet');
  $('#ozet').innerHTML = [
    ['Onay bekleyen kullanıcı', o.bekleyen_kullanici, o.bekleyen_kullanici > 0],
    ['Onay bekleyen işletme', o.bekleyen_isletme, o.bekleyen_isletme > 0],
    ['Aktif ilan', o.aktif_ilan],
    ['Bugünkü rezervasyon', o.bugunku_rezervasyon],
    ['Kurtarılan ürün', o.kurtarilan_urun],
    ['Açık şikâyet', o.acik_sikayet, o.acik_sikayet > 0],
  ]
    .map(([ad, sayi, dikkat]) => `<div class="${dikkat ? 'dikkat' : ''}"><b>${kac(sayi)}</b>${kac(ad)}</div>`)
    .join('');
}

document.querySelectorAll('.sekmeler button').forEach((b) =>
  b.addEventListener('click', () => {
    document.querySelectorAll('.sekmeler button').forEach((x) => x.classList.toggle('secili', x === b));
    Object.assign(durum, { sekme: b.dataset.sekme, sayfa: 1, filtre: {} });
    sekmeCiz().catch((h) => bildir(h.message, true));
  }),
);

const sorgu = (nesne) =>
  new URLSearchParams(Object.entries(nesne).filter(([, d]) => d !== '' && d != null)).toString();

async function sekmeCiz() {
  const ciz = {
    bekleyenler: bekleyenlerCiz,
    kullanicilar: kullanicilarCiz,
    isletmeler: isletmelerCiz,
    ilanlar: ilanlarCiz,
    sikayetler: sikayetlerCiz,
  };
  await ciz[durum.sekme]();
}

function sayfaGezgini(veri) {
  const son = Math.max(1, Math.ceil(veri.toplam / veri.adet));
  return `<div class="sayfalar">
    <button class="ikincil kucuk" data-sayfa="${veri.sayfa - 1}" ${veri.sayfa <= 1 ? 'disabled' : ''}>‹ Önceki</button>
    <span>${kac(veri.sayfa)} / ${kac(son)} · toplam ${kac(veri.toplam)}</span>
    <button class="ikincil kucuk" data-sayfa="${veri.sayfa + 1}" ${veri.sayfa >= son ? 'disabled' : ''}>Sonraki ›</button>
  </div>`;
}

function tablo(basliklar, satirlar, bosMesaj) {
  if (satirlar.length === 0) return `<div class="bos">${kac(bosMesaj)}</div>`;
  return `<table><thead><tr>${basliklar.map((b) => `<th>${kac(b)}</th>`).join('')}</tr></thead>
    <tbody>${satirlar.join('')}</tbody></table>`;
}

const kullaniciDurumu = (k) =>
  k.askiya_alinma_bitis && new Date(k.askiya_alinma_bitis) > new Date()
    ? etiket(`askıda (${tarih(k.askiya_alinma_bitis)})`, 'askida')
    : etiket(k.dogrulama_durumu);

const KURUMLAR = {
  gida_bankasi: 'Gıda bankası',
  belediye: 'Belediye',
  sydv: 'SYDV',
  muhtarlik: 'Muhtarlık',
};

// İhtiyaç sahibi başvurusu: onay kararı için kurum, ilçe ve referans
function basvuruBilgisi(k) {
  if (k.basvuru_zamani) {
    const parcalar = [KURUMLAR[k.basvuru_kurumu] || k.basvuru_kurumu, k.basvuru_ilce];
    if (k.basvuru_referans_no) parcalar.push(`ref. ${k.basvuru_referans_no}`);
    return `<br><small>Başvuru: ${parcalar.map(kac).join(' · ')} · ${tarih(k.basvuru_zamani)}</small>`;
  }
  return k.rol === 'alici' && k.dogrulama_durumu === 'beklemede' ? '<br><small>Başvuru yapılmadı</small>' : '';
}

function kullaniciSatiri(k) {
  const askida = k.askiya_alinma_bitis && new Date(k.askiya_alinma_bitis) > new Date();
  const islemler = [
    // Başvurusu olmayan alıcı onaylanamaz (sunucu da 409 döner)
    k.dogrulama_durumu !== 'onayli' && (k.rol !== 'alici' || k.basvuru_zamani) && `<button class="kucuk" data-islem="onayla" data-id="${kac(k.id)}">Onayla</button>`,
    k.dogrulama_durumu === 'beklemede' && `<button class="kucuk tehlike" data-islem="reddet" data-id="${kac(k.id)}">Reddet</button>`,
    k.rol !== 'yonetici' && !askida && `<button class="kucuk ikincil" data-islem="askiya-al" data-id="${kac(k.id)}">7 gün askıya al</button>`,
    askida && `<button class="kucuk ikincil" data-islem="askiyi-kaldir" data-id="${kac(k.id)}">Askıyı kaldır</button>`,
  ].filter(Boolean);
  return `<tr>
    <td>${kac(k.ad_soyad || '(ad girilmemiş)')}<br><small>${kac(k.telefon)}</small></td>
    <td>${etiket(k.rol)}</td>
    <td>${kullaniciDurumu(k)}${basvuruBilgisi(k)}</td>
    <td>${kac(k.ihlal_sayisi)}/3</td>
    <td>${tarih(k.olusturulma_zamani)}</td>
    <td><div class="islemler">${islemler.join('')}</div></td>
  </tr>`;
}

function isletmeSatiri(i) {
  return `<tr>
    <td><b>${kac(i.ad)}</b><br><small>${kac(i.tur)} · kapanış ${kac(String(i.kapanis_saati).slice(0, 5))}</small></td>
    <td>${kac(i.adres)}<br><small>${kac(i.enlem)}, ${kac(i.boylam)}</small></td>
    <td>${kac(i.sahip.ad_soyad || '—')}<br><small>${kac(i.sahip.telefon)}</small></td>
    <td>${i.onayli_mi ? etiket('onayli') : etiket('beklemede')}</td>
    <td><div class="islemler">${
      i.onayli_mi
        ? `<button class="kucuk ikincil" data-islem="isletme-onay-kaldir" data-id="${kac(i.id)}">Onayı kaldır</button>`
        : `<button class="kucuk" data-islem="isletme-onayla" data-id="${kac(i.id)}">Onayla</button>`
    }</div></td>
  </tr>`;
}

async function bekleyenlerCiz() {
  const [kullanicilar, isletmeler] = await Promise.all([
    istek(`/yonetim/kullanicilar?${sorgu({ dogrulama: 'beklemede', rol: 'alici', basvuru: 'var', adet: 50 })}`),
    istek(`/yonetim/isletmeler?${sorgu({ onayli: 'false', adet: 50 })}`),
  ]);
  $('#icerik').innerHTML = `
    <h2>Başvurusu kurum onayı bekleyen ihtiyaç sahipleri</h2>
    ${tablo(['Kişi', 'Rol', 'Durum', 'İhlal', 'Kayıt', 'İşlem'], kullanicilar.kayitlar.map(kullaniciSatiri), 'Bekleyen başvuru yok')}
    <h2>Onay bekleyen işletmeler</h2>
    ${tablo(['İşletme', 'Adres', 'Sahibi', 'Durum', 'İşlem'], isletmeler.kayitlar.map(isletmeSatiri), 'Bekleyen işletme yok')}`;
}

async function kullanicilarCiz() {
  const f = durum.filtre;
  const veri = await istek(`/yonetim/kullanicilar?${sorgu({ ...f, sayfa: durum.sayfa })}`);
  $('#icerik').innerHTML = `
    <form class="filtre" id="filtre">
      <input name="ara" placeholder="Ad ya da telefon" value="${kac(f.ara)}">
      <select name="rol">${['', 'alici', 'isletme', 'yonetici'].map((r) => `<option value="${r}" ${f.rol === r ? 'selected' : ''}>${r || 'Tüm roller'}</option>`).join('')}</select>
      <select name="dogrulama">${['', 'beklemede', 'onayli', 'reddedildi'].map((d) => `<option value="${d}" ${f.dogrulama === d ? 'selected' : ''}>${d || 'Tüm durumlar'}</option>`).join('')}</select>
      <button>Filtrele</button>
    </form>
    ${tablo(['Kişi', 'Rol', 'Durum', 'İhlal', 'Kayıt', 'İşlem'], veri.kayitlar.map(kullaniciSatiri), 'Kullanıcı bulunamadı')}
    ${sayfaGezgini(veri)}`;
}

async function isletmelerCiz() {
  const veri = await istek(`/yonetim/isletmeler?${sorgu({ sayfa: durum.sayfa })}`);
  $('#icerik').innerHTML = `
    ${tablo(['İşletme', 'Adres', 'Sahibi', 'Durum', 'İşlem'], veri.kayitlar.map(isletmeSatiri), 'İşletme yok')}
    ${sayfaGezgini(veri)}`;
}

async function ilanlarCiz() {
  const f = { durum: 'aktif', ...durum.filtre };
  const veri = await istek(`/yonetim/ilanlar?${sorgu({ ...f, sayfa: durum.sayfa })}`);
  const satirlar = veri.kayitlar.map(
    (i) => `<tr>
      <td><b>${kac(i.urun_adi)}</b><br><small>${kac(i.kategori)}</small></td>
      <td>${kac(i.isletme_adi)}</td>
      <td>${kac(i.kalan_adet)}/${kac(i.toplam_adet)}</td>
      <td>${kac(i.son_tuketim_tarihi)}<br><small>teslim ${tarih(i.teslim_bitis)}'e kadar</small></td>
      <td>${i.kaldirilma_zamani ? etiket('kaldırıldı', 'kaldirildi') : etiket('aktif')}<br><small>${kac(i.bekleyen_rezervasyon)} bekleyen rezervasyon</small></td>
      <td>${i.kaldirilma_zamani ? '' : `<button class="kucuk tehlike" data-islem="ilan-kaldir" data-id="${kac(i.id)}" data-bekleyen="${kac(i.bekleyen_rezervasyon)}">Yayından kaldır</button>`}</td>
    </tr>`,
  );
  $('#icerik').innerHTML = `
    <form class="filtre" id="filtre">
      <select name="durum">${[['aktif', 'Aktif'], ['kaldirilan', 'Kaldırılan'], ['tumu', 'Tümü']].map(([d, ad]) => `<option value="${d}" ${f.durum === d ? 'selected' : ''}>${ad}</option>`).join('')}</select>
      <button>Göster</button>
    </form>
    ${tablo(['Ürün', 'İşletme', 'Stok', 'Tarih', 'Durum', 'İşlem'], satirlar, 'İlan yok')}
    ${sayfaGezgini(veri)}`;
}

async function sikayetlerCiz() {
  const f = { durum: 'acik', ...durum.filtre };
  const veri = await istek(`/yonetim/sikayetler?${sorgu({ ...f, sayfa: durum.sayfa })}`);
  const satirlar = veri.kayitlar.map(
    (s) => `<tr>
      <td>${tarih(s.olusturulma_zamani)}<br><small>${kac(s.alici_telefon)}</small></td>
      <td><b>${kac(s.isletme_adi)}</b><br><small>${kac(s.adet)} × ${kac(s.urun_adi)} · ${kac(s.rezervasyon_durumu)}</small></td>
      <td>${kac(s.yorum)}<br><small>puan ${kac(s.puan)}/5</small></td>
      <td>${kac(s.isletme_sikayet_sayisi)}</td>
      <td>${s.inceleme_zamani ? etiket('incelendi', 'onayli') : etiket('açık', 'beklemede')}</td>
      <td><div class="islemler">${[
        !s.inceleme_zamani && `<button class="kucuk" data-islem="sikayet-incelendi" data-id="${kac(s.id)}">İncelendi</button>`,
        s.isletme_onayli_mi && `<button class="kucuk tehlike" data-islem="isletme-onay-kaldir" data-id="${kac(s.isletme_id)}">İşletme onayını kaldır</button>`,
      ].filter(Boolean).join('')}</div></td>
    </tr>`,
  );
  $('#icerik').innerHTML = `
    <form class="filtre" id="filtre">
      <select name="durum">${[['acik', 'Açık'], ['incelendi', 'İncelenen'], ['tumu', 'Tümü']].map(([d, ad]) => `<option value="${d}" ${f.durum === d ? 'selected' : ''}>${ad}</option>`).join('')}</select>
      <button>Göster</button>
    </form>
    ${tablo(['Tarih', 'İşletme', 'Şikâyet', 'İşletmenin şikâyetleri', 'Durum', 'İşlem'], satirlar, 'Şikâyet yok')}
    ${sayfaGezgini(veri)}`;
}

// Filtre, sayfalama ve satır işlemleri (olay delegasyonu: tablo her çizimde yenilenir)
$('#icerik').addEventListener('submit', (e) => {
  if (e.target.id !== 'filtre') return;
  e.preventDefault();
  durum.filtre = Object.fromEntries(new FormData(e.target));
  durum.sayfa = 1;
  sekmeCiz().catch((h) => bildir(h.message, true));
});

$('#icerik').addEventListener('click', async (e) => {
  const dugme = e.target.closest('button[data-sayfa], button[data-islem]');
  if (!dugme) return;
  if (dugme.dataset.sayfa) {
    durum.sayfa = Number(dugme.dataset.sayfa);
    return sekmeCiz().catch((h) => bildir(h.message, true));
  }
  const { islem, id } = dugme.dataset;
  const yedi = new Date(Date.now() + 7 * 864e5).toISOString();
  const islemler = {
    onayla: () => istek(`/yonetim/kullanicilar/${id}`, { yontem: 'PATCH', govde: { dogrulama_durumu: 'onayli' } }),
    reddet: () => istek(`/yonetim/kullanicilar/${id}`, { yontem: 'PATCH', govde: { dogrulama_durumu: 'reddedildi' } }),
    'askiya-al': () => istek(`/yonetim/kullanicilar/${id}`, { yontem: 'PATCH', govde: { askiya_alinma_bitis: yedi } }),
    'askiyi-kaldir': () => istek(`/yonetim/kullanicilar/${id}`, { yontem: 'PATCH', govde: { askiya_alinma_bitis: null } }),
    'isletme-onayla': () => istek(`/yonetim/isletmeler/${id}`, { yontem: 'PATCH', govde: { onayli_mi: true } }),
    'isletme-onay-kaldir': () => istek(`/yonetim/isletmeler/${id}`, { yontem: 'PATCH', govde: { onayli_mi: false } }),
    'ilan-kaldir': () => istek(`/yonetim/ilanlar/${id}/kaldir`, { yontem: 'POST' }),
    'sikayet-incelendi': () => istek(`/yonetim/sikayetler/${id}/incelendi`, { yontem: 'POST' }),
  };
  if (islem === 'isletme-onay-kaldir' && !confirm('İşletmenin onayı kaldırılsın mı? Yeni ilan veremez.')) return;
  if (islem === 'ilan-kaldir') {
    const bekleyen = Number(dugme.dataset.bekleyen);
    const uyari = bekleyen ? ` ${bekleyen} bekleyen rezervasyon iptal edilecek.` : '';
    if (!confirm(`İlan yayından kaldırılsın mı?${uyari}`)) return;
  }
  dugme.disabled = true;
  try {
    await islemler[islem]();
    bildir('Kaydedildi');
    await yenile();
  } catch (h) {
    bildir(h.message, true);
    dugme.disabled = false;
  }
});

// Açılış
if (durum.token) panelAc().catch(() => cikisYap());
else $('#giris').hidden = false;
