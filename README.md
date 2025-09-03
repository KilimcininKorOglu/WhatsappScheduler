# 📱 WhatsApp Mesaj Zamanlayıcısı

[![Node.js](https://img.shields.io/badge/Node.js-18+-green.svg)](https://nodejs.org/)
[![Express](https://img.shields.io/badge/Express-4.19+-blue.svg)](https://expressjs.com/)
[![License](https://img.shields.io/badge/License-ISC-yellow.svg)](LICENSE)
[![WhatsApp Web.js](https://img.shields.io/badge/WhatsApp-Web.js-25D366.svg)](https://github.com/pedroslopez/whatsapp-web.js)

Modern ve güvenli WhatsApp mesaj zamanlayıcısı. JWT kimlik doğrulama, tekrarlayan mesajlar, grup desteği ve kapsamlı saat dilimi yönetimi ile WhatsApp kişilerinize ve gruplarınıza gelişmiş tekrarlama seçenekleri (günlük, haftalık, aylık) ile mesaj zamanlayın.

## 📸 Ekran Görüntüleri

### 🔐 Giriş Sayfası
Modern karanlık tema ile güvenli JWT kimlik doğrulama arayüzü:

![Login Sayfası](screenshot/1.png)

### 📱 Ana Uygulama Arayüzü  
Mesaj zamanlama formu ve WhatsApp bağlantı durumu:

![Ana Arayüz](screenshot/2.png)

## ✨ Özellikler

### 🔐 **Güvenli Kimlik Doğrulama Sistemi**

- **JWT Tabanlı Web Kimlik Doğrulama** - Güvenli token tabanlı giriş sistemi
- **WhatsApp QR Kod Entegrasyonu** - Sorunsuz WhatsApp Web kimlik doğrulama
- **Çevre Değişkeni Tabanlı Yapılandırma** - Güvenli kimlik bilgisi yönetimi
- **Otomatik Token Yenileme** - Kalıcı giriş oturumları

### 📨 **Gelişmiş Mesaj Zamanlama**

- **Bireysel ve Grup Mesajlaşma** - Kişilere veya WhatsApp gruplarına mesaj gönderimi
- **Tekrarlayan Mesajlar** - Günlük, haftalık ve aylık zamanlama seçenekleri
- **Uluslararası Telefon Desteği** - Otomatik ülke kodu algılama ve doğrulama
- **Dinamik Grup Yükleme** - WhatsApp gruplarınızı otomatik olarak getirin
- **Mesaj Yönetimi** - Zamanlanmış mesajları düzenleyin, silin ve görüntüleyin

### 🌍 **Saat Dilimi ve Yerelleştirme**

- **Yapılandırılabilir Saat Dilimi Desteği** - Varsayılan GMT+3 (Europe/Istanbul)
- **Yaz Saati Uygulaması** - Otomatik yaz saati geçişi ayarlamaları
- **Türkçe Arayüz** - Tamamen Türkçe kullanıcı arayüzü ve mesajlar
- **İstemci-Sunucu Senkronizasyonu** - Platformlar arası tutarlı saat dilimi işleme

### 🛡️ **Güvenlik ve Güvenilirlik**

- **Girdi Doğrulama** - Kapsamlı telefon numarası ve mesaj doğrulama
- **Hata Yönetimi** - Detaylı günlük kaydıyla sağlam hata yönetimi
- **Bellek Sızıntısı Önleme** - Uygun kaynak temizliği ve iş yönetimi
- **Dosya Kalıcılığı** - Yedekleme kurtarmalı JSON tabanlı mesaj depolama

### 🎨 **Modern Karanlık Tema**

- **Tam Karanlık Mod** - Göz yorucu olmayan karanlık arayüz
- **Mor Vurgu Renkleri** - Modern ve şık renk paleti
- **Bootstrap 5 Dark Theme** - Responsive ve erişilebilir tasarım
- **Manuel WhatsApp Bağlantısı** - Kullanıcı kontrolünde QR kod görüntüleme

## 🚀 Hızlı Başlangıç

### Gereksinimler

- Node.js 18 veya üzeri
- npm paket yöneticisi

### Kurulum

#### 🪟 Windows Kullanıcıları İçin (Önerilen)

1. **Depoyu klonlayın**

```bash
git clone https://github.com/KilimcininKorOglu/WhatsappScheduler.git
cd WhatsappScheduler
```

2. **Tek tıkla kurulum**

```bash
# Tam kurulum ve yapılandırma
install.bat

# Uygulamayı başlatma
start.bat
```

#### 🐧 Manuel Kurulum (Tüm Platformlar)

1. **Depoyu klonlayın**

```bash
git clone https://github.com/KilimcininKorOglu/WhatsappScheduler.git
cd WhatsappScheduler
```

2. **Bağımlılıkları yükleyin**

```bash
npm install
```

3. **Çevre değişkenlerini yapılandırın**

```bash
cp .env.example .env
```

`.env` dosyasını yapılandırmanızla düzenleyin:

```env
# Zorunlu - Uygulama bunlar olmadan başlamaz
LOGIN_USERNAME=admin_kullanici_adiniz
LOGIN_PASSWORD=guvenli_sifreniz
JWT_SECRET=en-az-32-karakter-uzunlugunda-gizli-anahtariniz

# İsteğe Bağlı
JWT_EXPIRES_IN=24h
PORT=3000
TZ=Europe/Istanbul
```

4. **Uygulamayı başlatın**

```bash
npm start
```

5. **Uygulamaya erişin**

- Tarayıcınızı açın ve `http://localhost:3000` adresine gidin
- Yapılandırdığınız kimlik bilgileriyle giriş yapın
- WhatsApp QR kodunu tarayarak kimlik doğrulama yapın

## 📖 Kullanım Kılavuzu

### WhatsApp Kimlik Doğrulama Kurulumu

1. Uygulamayı başlatın ve web arayüzüne giriş yapın
2. "WhatsApp'a Bağlan" butonuna tıklayın
3. Görüntülenen QR kodu WhatsApp mobil uygulamanızla tarayın
4. Kimlik doğrulama tamamlandıktan sonra mesaj zamanlayabilirsiniz

### Mesaj Zamanlama

#### **Bireysel Kişilere:**

- "Kişi" seçeneğini seçin
- Telefon numarasını ülke koduyla birlikte girin (örn: 905551234567)
- Mesajınızı yazın
- Tarih ve saat seçin
- Gerekirse tekrarlama seçeneği belirleyin

#### **Gruplara:**

- "Grup" seçeneğini seçin
- WhatsApp gruplarınızdan birini seçin (otomatik yüklenir)
- Mesajınızı yazın
- Tarih ve saat seçin
- Gerekirse tekrarlama seçeneği belirleyin

#### **Tekrarlayan Mesajlar:**

- **Tek seferlik**: Belirtilen saatte bir kez gönder
- **Günlük**: Her gün tekrarla
- **Haftalık**: Her hafta tekrarla
- **Aylık**: Her ay tekrarla
- Tekrarlayan zamanlamalar için isteğe bağlı bitiş tarihi belirleyin

## 🏗️ Mimari

### Backend Bileşenleri

- **Express.js Sunucu** - JWT kimlik doğrulamalı RESTful API
- **WhatsApp Web.js** - WhatsApp Web API entegrasyonu
- **Node Schedule** - Saat dilimi destekli gelişmiş iş zamanlama
- **Moment Timezone** - Uygun saat dilimi ve yaz saati işleme
- **UUID v4** - Benzersiz mesaj ID oluşturma
- **libphonenumber-js** - Uluslararası telefon numarası doğrulama

### Frontend Bileşenleri

- **Bootstrap 5 Dark Theme** - Modern responsive karanlık UI framework
- **Font Awesome 6** - İkon kütüphanesi
- **Vanilla JavaScript** - Framework bağımlılığı yok
- **JWT Token Yönetimi** - Güvenli istemci tarafı kimlik doğrulama

### Veri Depolama

- **JSON Dosya Kalıcılığı** - Mesaj depolama için `scheduledMessages.json`
- **WhatsApp Oturumu** - `.wwebjs_auth/` aracılığıyla kalıcı kimlik doğrulama
- **Uygulama Günlükleri** - `log.txt` içinde detaylı günlük kaydı

## 🔧 API Uç Noktaları

### Kimlik Doğrulama

- `POST /login` - JWT token oluşturma
- `GET /login-status` - Token doğrulama
- `POST /web-logout` - Web oturum çıkışı

### WhatsApp Entegrasyonu

- `GET /qr-code` - WhatsApp kimlik doğrulama için QR kod
- `GET /status` - WhatsApp bağlantı durumu
- `GET /groups` - Kullanıcının WhatsApp grupları

### Mesaj Yönetimi

- `POST /schedule-message` - Yeni mesaj zamanla
- `GET /scheduled-messages` - Tüm zamanlanmış mesajları listele
- `POST /edit-scheduled-message/:id` - Mesaj içeriğini düzenle
- `DELETE /delete-message/:id` - Zamanlanmış mesajı sil

## 🛠️ Geliştirme

### Proje Yapısı

```bash
WhatsappScheduler/
├── app.js                 # Ana sunucu dosyası
├── package.json          # Bağımlılıklar ve scriptler
├── .env.example          # Çevre değişkenleri şablonu
├── scheduledMessages.json # Mesaj depolama (otomatik oluşturulur)
├── install.bat           # Windows kurulum scripti
├── start.bat             # Windows başlatma scripti
├── reset.bat             # Windows sıfırlama scripti
├── public/               # Frontend varlıkları
│   ├── index.html       # Ana uygulama arayüzü
│   ├── login.html       # Kimlik doğrulama sayfası
│   ├── scripts.js       # Frontend JavaScript
│   └── styles.css       # Özel karanlık tema stilleri
└── .wwebjs_auth/        # WhatsApp oturum verisi (otomatik oluşturulur)
```

### Çevre Değişkenleri

| Değişken         | Zorunlu | Varsayılan        | Açıklama                                |
| ---------------- | ------- | ----------------- | --------------------------------------- |
| `LOGIN_USERNAME` | ✅      | -                 | Web arayüz kullanıcı adı                |
| `LOGIN_PASSWORD` | ✅      | -                 | Web arayüz şifresi                      |
| `JWT_SECRET`     | ✅      | -                 | JWT imzalama anahtarı (min 32 karakter) |
| `JWT_EXPIRES_IN` | ❌      | `24h`             | Token geçerlilik süresi                 |
| `PORT`           | ❌      | `3000`            | Sunucu portu                            |
| `TZ`             | ❌      | `Europe/Istanbul` | Zamanlama için saat dilimi              |

### Güvenlik Özellikleri

- **Çevre Değişkeni Doğrulama** - Gerekli değişkenler olmadan uygulama başlamaz
- **JWT Token Güvenliği** - Yapılandırılabilir geçerlilik süresiyle güvenli kimlik doğrulama
- **Girdi Sanitizasyonu** - Tüm girdiler için kapsamlı doğrulama
- **Hata Yönetimi** - Hassas verileri açığa çıkarmadan detaylı hata günlüğü

## 🪟 Windows Araçları

Proje Windows kullanıcıları için özel batch dosyaları içerir:

- **`install.bat`** - Tam kurulum ve yapılandırma sihirbazı
- **`start.bat`** - Bağımlılık kontrolü ve otomatik .env kurulumu ile uygulama başlatma
- **`reset.bat`** - Uygulamayı temiz duruma sıfırla (.env ve node_modules korunur)

## 🐛 Sorun Giderme

### Yaygın Sorunlar

**Uygulama başlamıyor**

- Tüm gerekli çevre değişkenlerinin ayarlandığını doğrulayın
- JWT_SECRET'in en az 32 karakter uzunluğunda olduğunu kontrol edin

**WhatsApp kimlik doğrulama başarısız**

- Yeniden kimlik doğrulama için `.wwebjs_auth/` klasörünü silin
- QR kod tararken telefonunuzun internet bağlantısı olduğundan emin olun

**Mesajlar gönderilmiyor**

- WhatsApp Web istemcisinin bağlı olduğunu doğrulayın
- Alıcı telefon numaralarının ülke kodlarını içerdiğini kontrol edin
- Zamanlanan saatin gelecekte olduğundan emin olun

**Saat dilimi sorunları**

- Doğru `TZ` çevre değişkenini ayarlayın
- Saat dilimi değişikliklerinden sonra uygulamayı yeniden başlatın

## 🤝 Katkı Sağlama

Katkılar memnuniyetle karşılanır! Nasıl yardım edebilirsiniz:

1. **Depoyu fork edin**
2. **Özellik dalı oluşturun** (`git checkout -b feature/harika-ozellik`)
3. **Değişikliklerinizi commit edin** (`git commit -m 'Harika özellik eklendi'`)
4. **Dala push edin** (`git push origin feature/harika-ozellik`)
5. **Pull Request açın**

### Geliştirme Kuralları

- Mevcut kod stilini ve kalıplarını takip edin
- Karmaşık mantık için yorumlar ekleyin
- Değişikliklerinizi kapsamlı bir şekilde test edin
- Gerektiğinde belgeleri güncelleyin

## 📜 Lisans

Bu proje ISC Lisansı altında lisanslanmıştır - detaylar için [LICENSE](LICENSE) dosyasına bakın.

## ⚠️ Sorumluluk Reddi

Bu uygulama resmi olmayan bir kütüphane olan WhatsApp Web.js kullanır. Kendi sorumluluğunuzda kullanın ve WhatsApp'ın Hizmet Şartları'na uygunluğu sağlayın. Geliştiriciler bu uygulamanın kullanımından kaynaklanabilecek hesap kısıtlamaları veya yasaklamalardan sorumlu değildir.

## 🙏 Teşekkürler

- [whatsapp-web.js](https://github.com/pedroslopez/whatsapp-web.js) - WhatsApp Web API
- [node-schedule](https://github.com/node-schedule/node-schedule) - İş zamanlama
- [moment-timezone](https://momentjs.com/timezone/) - Saat dilimi işleme
- [Bootstrap](https://getbootstrap.com/) - UI framework
- [libphonenumber-js](https://github.com/catamphetamine/libphonenumber-js) - Telefon doğrulama

---

<p align="center">
  Otomatik WhatsApp mesajlaşma için ❤️ ile yapıldı
</p>
