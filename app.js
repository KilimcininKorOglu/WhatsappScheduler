// Load environment variables from .env file
require('dotenv').config();

const express = require('express');
const { Client, LocalAuth } = require('whatsapp-web.js');
const qrcode = require('qrcode');
const fs = require('fs');
const path = require('path');
const schedule = require('node-schedule');
const rimraf = require('rimraf');
const jwt = require('jsonwebtoken');
const moment = require('moment-timezone');
const { v4: uuidv4 } = require('uuid');
const { parsePhoneNumber, isValidPhoneNumber } = require('libphonenumber-js');

// Saat dilimi ayarı (.env'den çekiliyor, yoksa varsayılan)
if (!process.env.TZ) {
    process.env.TZ = 'Europe/Istanbul';
}

const app = express();
const port = 3000;

// Middleware
app.use(express.json());

// JWT ve login ayarları - environment variables'dan al (güvenlik için zorunlu)
if (!process.env.LOGIN_USERNAME || !process.env.LOGIN_PASSWORD) {
    console.error('❌ HATA: LOGIN_USERNAME ve LOGIN_PASSWORD çevre değişkenleri tanımlanmalı!');
    console.error('Örnek: LOGIN_USERNAME=admin LOGIN_PASSWORD=güçlü_şifre npm start');
    process.exit(1);
}

if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
    console.error('❌ HATA: JWT_SECRET çevre değişkeni en az 32 karakter olmalı!');
    console.error('Örnek: JWT_SECRET=very-long-and-secure-secret-key-for-production npm start');
    process.exit(1);
}

const LOGIN_USERNAME = process.env.LOGIN_USERNAME;
const LOGIN_PASSWORD = process.env.LOGIN_PASSWORD;
const JWT_SECRET = process.env.JWT_SECRET;
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '24h';
const TIMEZONE = process.env.TZ || 'Europe/Istanbul';

const MESSAGES_FILE = path.join(__dirname, 'scheduledMessages.json');

// Initialize WhatsApp client
const client = new Client({
    authStrategy: new LocalAuth()
});
const jobs = {};
let qrCodeImage = '';
let isAuthenticated = false;
let scheduledMessages = [];

// Event listeners
client.on('qr', async (qr) => {
    try {
        qrCodeImage = await qrcode.toDataURL(qr);
        // QR kodunu PNG dosyası olarak kaydet (buffer formatında)
        const qrBuffer = await qrcode.toBuffer(qr);
        fs.writeFileSync(path.join(__dirname, 'public', 'qr-code.png'), qrBuffer);
    } catch (err) {
        console.error('QR kod oluşturma hatası:', err);
    }
});

client.on('authenticated', () => {
    isAuthenticated = true;
    logToFile('Başarıyla kimlik doğrulandı');
});

client.on('auth_failure', (msg) => {
    isAuthenticated = false;
    logToFile('Kimlik doğrulama başarısız: ' + msg);
});

client.on('ready', () => {
    // logToFile('İstemci hazır!');
    rescheduleAllMessages(); // İstemci hazır olduğunda mesajları yeniden zamanla
});

// Initialize WhatsApp client
client.initialize();


// JWT token doğrulama middleware
function requireLogin(req, res, next) {
    try {
        const authHeader = req.headers.authorization;

        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            return res.status(401).json({ error: 'Token bulunamadı' });
        }

        const token = authHeader.substring(7); // "Bearer " kısmını kaldır
        const decoded = jwt.verify(token, JWT_SECRET);

        req.user = decoded;
        next();
    } catch (error) {
        if (error.name === 'TokenExpiredError') {
            return res.status(401).json({ error: 'Token süresi dolmuş' });
        } else if (error.name === 'JsonWebTokenError') {
            return res.status(401).json({ error: 'Geçersiz token' });
        } else {
            return res.status(401).json({ error: 'Token doğrulama hatası' });
        }
    }
}

// Login endpoints
app.post('/login', (req, res) => {
    try {
        const { username, password } = req.body;

        if (username === LOGIN_USERNAME && password === LOGIN_PASSWORD) {
            // JWT token oluştur
            const token = jwt.sign(
                { username, loginTime: Date.now() },
                JWT_SECRET,
                { expiresIn: JWT_EXPIRES_IN }
            );

            logToFile(`Başarılı giriş: ${username}`);
            res.json({
                success: true,
                message: 'Başarıyla giriş yapıldı',
                token: token
            });
        } else {
            logToFile(`Başarısız giriş denemesi: ${username}`);
            res.status(401).json({ success: false, message: 'Yanlış kullanıcı adı veya şifre' });
        }
    } catch (error) {
        logToFile('Login hatası: ' + error);
        res.status(500).json({ success: false, message: 'Sunucu hatası' });
    }
});

app.get('/login-status', (req, res) => {
    try {
        const authHeader = req.headers.authorization;

        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            return res.json({ loggedIn: false });
        }

        const token = authHeader.substring(7);
        jwt.verify(token, JWT_SECRET);

        res.json({ loggedIn: true });
    } catch (error) {
        res.json({ loggedIn: false });
    }
});

app.post('/web-logout', requireLogin, (req, res) => {
    try {
        logToFile(`Web çıkış yapıldı: ${req.user.username}`);
        res.json({ success: true, message: 'Başarıyla çıkış yapıldı' });
    } catch (error) {
        logToFile('Web logout hatası: ' + error);
        res.status(500).json({ success: false, message: 'Sunucu hatası' });
    }
});

// Ana sayfa - login kontrolü ile
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'login.html'));
});

app.get('/app', (req, res) => {
    // Browser GET request'lerde Authorization header kontrol edemeyiz
    // Frontend JavaScript'te token kontrolü yapılacak
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Endpoints
app.get('/qr-code', requireLogin, (req, res) => {
    if (qrCodeImage) {
        res.send(`<h2>Kimlik Doğrulama için QR Kodu Tarayın</h2><img src="${qrCodeImage}" alt="QR Kodu">`);
    } else {
        res.status(404).send('Lütfen bekleyin...');
    }
});

app.get('/status', requireLogin, (req, res) => {
    res.json({ authenticated: isAuthenticated });
});

// Load scheduled messages from file (if any)
function loadScheduledMessages() {
    try {
        if (fs.existsSync(MESSAGES_FILE)) {
            const data = fs.readFileSync(MESSAGES_FILE, 'utf8');
            if (data.trim()) {
                scheduledMessages = JSON.parse(data);
            } else {
                scheduledMessages = [];
            }
        } else {
            scheduledMessages = [];
        }
    } catch (error) {
        logToFile('JSON dosyası yükleme hatası: ' + error);
        scheduledMessages = [];
        // Bozuk dosyayı yedekle ve yenisini oluştur
        if (fs.existsSync(MESSAGES_FILE)) {
            fs.renameSync(MESSAGES_FILE, MESSAGES_FILE + '.backup-' + Date.now());
        }
    }
}

// Save scheduled messages to file
function saveScheduledMessages() {
    try {
        fs.writeFileSync(MESSAGES_FILE, JSON.stringify(scheduledMessages, null, 2), 'utf8');
    } catch (error) {
        logToFile('Dosya kaydetme hatası: ' + error);
    }
}

// Reschedule all messages on startup
function rescheduleAllMessages() {
    const messagesToReschedule = [];
    const expiredMessageIds = [];

    scheduledMessages.forEach(({ id, messageType, phoneNumber, groupId, message, datetime, recurring, isRecurring }) => {
        const scheduleTime = new Date(datetime);
        const currentTime = new Date();
        // Only reschedule if the time hasn't passed
        if (scheduleTime > currentTime) {
            let chatId;
            if (messageType === 'group') {
                chatId = `${groupId}@g.us`;
            } else {
                // Varsayılan olarak contact kabul et (geriye uyumluluk)
                chatId = `${phoneNumber}@c.us`;
            }
            messagesToReschedule.push({ datetime, chatId, message, id });
        } else {
            // Süresi geçmiş mesaj ID'lerini topla
            expiredMessageIds.push(id);
        }
    });

    // Süresi geçmiş mesajları kaldır
    if (expiredMessageIds.length > 0) {
        scheduledMessages = scheduledMessages.filter(msg => !expiredMessageIds.includes(msg.id));
        saveScheduledMessages();
        logToFile(`${expiredMessageIds.length} süresi geçmiş mesaj temizlendi`);
    }

    // Geçerli mesajları yeniden zamanla
    messagesToReschedule.forEach(({ datetime, chatId, message, id }) => {
        scheduleJob(datetime, chatId, message, id);
    });
}

// Telefon numarası doğrulama fonksiyonu (Uluslararası format desteği)
function validatePhoneNumber(phoneNumber) {
    try {
        // Boş değer kontrolü
        if (!phoneNumber || phoneNumber.trim().length === 0) {
            return { valid: false, error: 'Telefon numarası boş olamaz' };
        }

        // Uluslararası telefon numarası doğrulama
        if (!isValidPhoneNumber(phoneNumber)) {
            return { valid: false, error: 'Geçersiz telefon numarası formatı' };
        }

        // Numarayı parse et
        const parsedNumber = parsePhoneNumber(phoneNumber);

        // E.164 formatında almak (örn: +905551234567)
        const formattedNumber = parsedNumber.format('E.164').replace('+', '');

        // WhatsApp formatına çevir (ülke kodu dahil, + işareti olmadan)
        return { valid: true, formattedNumber };

    } catch (error) {
        // Parse hatası durumunda eski validasyonu kullan
        const cleanNumber = phoneNumber.replace(/\D/g, '');

        if (cleanNumber.length < 10 || cleanNumber.length > 15) {
            return { valid: false, error: 'Telefon numarası 10-15 haneli olmalıdır' };
        }

        let formattedNumber = cleanNumber;
        if (formattedNumber.startsWith('0')) {
            formattedNumber = '90' + formattedNumber.slice(1); // Türkiye için varsayılan
        }

        return { valid: true, formattedNumber };
    }
}

// Grup ID doğrulama fonksiyonu
function validateGroupId(groupId) {
    // Grup ID formatı: 120363123456789@g.us veya sadece sayısal kısmı
    const cleanGroupId = groupId.replace(/[^0-9]/g, '');

    // WhatsApp grup ID'leri genellikle 18-19 haneli
    if (cleanGroupId.length < 15 || cleanGroupId.length > 20) {
        return { valid: false, error: 'Grup ID geçersiz format (15-20 haneli olmalı)' };
    }

    return { valid: true, formattedGroupId: cleanGroupId };
}

// Schedule Message Function
app.post('/schedule-message', requireLogin, async (req, res) => {
    try {
        const { phoneNumber, groupId, messageType, message, datetime, recurring, recurringEnd } = req.body;

        if (!message || !datetime || !messageType) {
            return res.status(400).send('Lütfen mesaj, zamanlama ve mesaj türü bilgilerini giriniz.');
        }

        let chatId, recipient;

        if (messageType === 'contact') {
            if (!phoneNumber) {
                return res.status(400).send('Kişi mesajı için telefon numarası gereklidir.');
            }

            // Validate phone number
            const phoneValidation = validatePhoneNumber(phoneNumber);
            if (!phoneValidation.valid) {
                return res.status(400).send(phoneValidation.error);
            }

            chatId = `${phoneValidation.formattedNumber}@c.us`;
            recipient = phoneValidation.formattedNumber;
        } else if (messageType === 'group') {
            if (!groupId) {
                return res.status(400).send('Grup mesajı için grup ID gereklidir.');
            }

            // Validate group ID
            const groupValidation = validateGroupId(groupId);
            if (!groupValidation.valid) {
                return res.status(400).send(groupValidation.error);
            }

            chatId = `${groupValidation.formattedGroupId}@g.us`;
            recipient = groupValidation.formattedGroupId;
        } else {
            return res.status(400).send('Geçersiz mesaj türü.');
        }

        // Validate datetime
        const scheduleTime = new Date(datetime);
        if (isNaN(scheduleTime.getTime())) {
            return res.status(400).send('Geçersiz tarih formatı.');
        }

        const currentTime = new Date();
        if (scheduleTime <= currentTime) {
            return res.status(400).send('Zamanlama tarihi gelecekte olmalıdır.');
        }

        // Mesaj uzunluğu kontrolü
        if (message.length > 4096) {
            return res.status(400).send('Mesaj çok uzun. Maksimum 4096 karakter.');
        }

        // Grup adını da kaydet
        let groupName = null;
        if (messageType === 'group') {
            try {
                const chats = await client.getChats();
                const group = chats.find(chat => chat.id._serialized === `${recipient}@g.us`);
                groupName = group ? group.name : null;
            } catch (error) {
                logToFile('Grup adı alınırken hata: ' + error);
            }
        }

        const newMessage = {
            id: uuidv4(), // Unique ID for the message
            messageType: messageType,
            phoneNumber: messageType === 'contact' ? recipient : null,
            groupId: messageType === 'group' ? recipient : null,
            groupName: groupName,
            message,
            datetime,
            recurring: recurring || 'none',
            recurringEnd: recurringEnd || null,
            isRecurring: recurring && recurring !== 'none'
        };

        scheduledMessages.push(newMessage);
        saveScheduledMessages(); // Save messages to file
        scheduleJob(datetime, chatId, message, newMessage.id);

        res.send('Mesaj başarıyla zamanlandı!');
    } catch (error) {
        logToFile('Mesaj zamanlama hatası: ' + error);
        res.status(500).send('Mesaj zamanlarken sunucu hatası.');
    }
});

// scheduled messages
app.get('/scheduled-messages', requireLogin, async (req, res) => {
    try {
        res.json(scheduledMessages);
    } catch (err) {
        logToFile('Zamanlanmış mesajları getirirken hata: ' + err);
        res.status(500).json({ error: 'Zamanlanmış mesajlar getirilemedi' });
    }
});

// Update a scheduled message
app.post('/edit-scheduled-message/:id', requireLogin, (req, res) => {
    try {
        const { newMessage } = req.body;
        const messageId = req.params.id; // UUID olarak al, parseInt kullanma

        const messageIndex = scheduledMessages.findIndex(msg => msg.id === messageId);
        if (messageIndex !== -1) {
            scheduledMessages[messageIndex].message = newMessage;
            saveScheduledMessages(); // Save to file
            res.json({ success: true });
        } else {
            res.json({ success: false, message: 'Mesaj bulunamadı' });
        }
    } catch (error) {
        logToFile('Mesaj güncelleme hatası: ' + error);
        res.status(500).json({ success: false, message: 'Sunucu hatası' });
    }
});

// Delete message endpoint
app.delete('/delete-message/:id', requireLogin, (req, res) => {
    try {
        const messageId = req.params.id; // UUID olarak al, parseInt kullanma

        // Find the index of the message
        const index = scheduledMessages.findIndex(msg => msg.id === messageId);
        if (index !== -1) {
            // Cancel the scheduled job if it exists
            if (jobs[messageId]) {
                jobs[messageId].cancel();
                delete jobs[messageId];
            }

            // Remove the message from the list
            scheduledMessages.splice(index, 1);
            saveScheduledMessages(); // Save to file

            res.send('Mesaj başarıyla silindi!');
        } else {
            res.status(404).send('Mesaj bulunamadı.');
        }
    } catch (error) {
        logToFile('Mesaj silme hatası: ' + error);
        res.status(500).send('Sunucu hatası');
    }
});

// Logout endpoint
app.post('/logout', requireLogin, async (req, res) => {
    try {
        // Check if client is in ready state before logging out
        if (!client.info || !client.info.wid) {
            throw new Error('İstemci hazır değil, çıkış yapılamıyor');
        }

        // Attempt to log out
        await client.logout();

        // Kimlik doğrulama klasörlerini sil (wwebjs_auth ve wwebjs_cache)
        const authDir = path.join(__dirname, '.wwebjs_auth');
        const cacheDir = path.join(__dirname, '.wwebjs_cache');

        rimraf(authDir, (err) => {
            if (err) console.error('Auth klasörü silme hatası:', err);
        });

        rimraf(cacheDir, (err) => {
            if (err) console.error('Cache klasörü silme hatası:', err);
        });

        isAuthenticated = false;
        res.send('Başarıyla çıkış yapıldı ve klasörler temizlendi.');
    } catch (error) {

        // Puppeteer evaluation ile ilgili özel hatayı kontrol et
        if (error.message.includes('Evaluation failed')) {
            res.status(500).send('Puppeteer sorunu nedeniyle çıkış başarısız.');
        } else {
            res.status(500).send('Çıkış yaparken hata.');
        }
    }
});

// Tekrarlayan mesaj için bir sonraki tarihi hesapla
function calculateNextDate(currentDate, recurring) {
    const nextDate = moment(currentDate).tz(TIMEZONE);

    switch (recurring) {
        case 'daily':
            nextDate.add(1, 'day');
            break;
        case 'weekly':
            nextDate.add(1, 'week');
            break;
        case 'monthly':
            // Moment.js ay sonu tarihlerini otomatik olarak doğru şekilde işler
            // Örneğin: 31 Ocak + 1 ay = 28/29 Şubat (yıl bağımlı)
            nextDate.add(1, 'month');
            break;
        default:
            return null;
    }

    return nextDate.toDate();
}

// Mesaj işini zamanla
function scheduleJob(scheduleTime, chatId, message, messageId) {
    const job = schedule.scheduleJob(new Date(scheduleTime), async () => {
        try {
            const messageData = scheduledMessages.find(msg => msg.id === messageId);

            if (!messageData) {
                logToFile(`${messageId} ID'li mesaj gönderilmeden önce silindi.`);
                delete jobs[messageId];
                return;
            }

            await client.sendMessage(chatId, message);
            logToFile(`${chatId} adresine mesaj gönderildi: ${message}`);

            // Eğer tekrarlayan mesajsa, bir sonraki gönderiyi zamanla
            if (messageData.isRecurring && messageData.recurring !== 'none') {
                const nextDate = calculateNextDate(new Date(messageData.datetime), messageData.recurring);

                // Bitiş tarihi kontrolü
                const recurringEndDate = messageData.recurringEnd ? moment.tz(messageData.recurringEnd + 'T23:59:59', TIMEZONE).toDate() : null;
                if (nextDate && (!recurringEndDate || nextDate <= recurringEndDate)) {
                    // Mesajın tarihini güncelle
                    messageData.datetime = nextDate.toISOString();
                    saveScheduledMessages();

                    // Yeni job zamanla
                    scheduleJob(nextDate.toISOString(), chatId, message, messageId);
                    logToFile(`Tekrarlayan mesaj yeniden zamanlandı: ${moment(nextDate).tz(TIMEZONE).format('DD.MM.YYYY HH:mm')}`);
                } else {
                    // Tekrar süresi doldu, mesajı sil
                    scheduledMessages = scheduledMessages.filter(msg => msg.id !== messageId);
                    saveScheduledMessages();
                    logToFile(`Tekrarlayan mesajın süresi doldu, silindi: ${messageId}`);
                }
            } else {
                // Tek seferlik mesaj, listeden kaldır
                scheduledMessages = scheduledMessages.filter(msg => msg.id !== messageId);
                saveScheduledMessages();
            }

            delete jobs[messageId];
        } catch (err) {
            logToFile('Mesaj gönderme başarısız: ' + err);
            // Hata durumunda da job referansını temizle
            delete jobs[messageId];
        }
    });

    // Eğer aynı messageId ile job varsa önce onu iptal et (çakışma önleme)
    if (jobs[messageId]) {
        jobs[messageId].cancel();
        delete jobs[messageId];
        logToFile(`Çakışan job iptal edildi: ${messageId}`);
    }

    jobs[messageId] = job;
}

// Log kaydetme fonksiyonu
function logToFile(message) {
    const timestamp = moment().tz(TIMEZONE).format('DD.MM.YYYY HH:mm:ss');
    fs.appendFile('log.txt', `${timestamp} - ${message}\n`, (err) => {
        if (err) {
            console.error('Log dosyasına yazma hatası:', err);
        }
    });
}

// WhatsApp gruplarını getir
app.get('/groups', requireLogin, async (req, res) => {
    try {
        if (!isAuthenticated) {
            return res.status(401).json({ error: 'WhatsApp kimlik doğrulaması gerekli' });
        }

        const chats = await client.getChats();
        const groups = chats
            .filter(chat => chat.isGroup)
            .map(group => ({
                id: group.id._serialized.replace('@g.us', ''),
                name: group.name,
                participantCount: group.participants ? group.participants.length : 0
            }));

        res.json(groups);
    } catch (error) {
        logToFile('Grupları getirme hatası: ' + error);
        res.status(500).json({ error: 'Gruplar getirilemedi' });
    }
});

app.get('/logs', requireLogin, (req, res) => {
    try {
        fs.readFile('log.txt', 'utf8', (err, data) => {
            if (err) {
                logToFile('Log dosyası okuma hatası: ' + err);
                res.status(500).send('Log dosyası okunamadı');
            } else {
                res.send(data || 'Henüz log kaydı bulunmuyor');
            }
        });
    } catch (error) {
        logToFile('Log endpoint hatası: ' + error);
        res.status(500).send('Sunucu hatası');
    }
});

// Static dosyalar - en sona koy ki route'lar öncelik alsın
app.use(express.static('public'));

// Sunucuyu başlat
app.listen(port, () => {
    console.log(`Sunucu çalışıyor: http://localhost:${port}`);
    loadScheduledMessages(); // Sunucu başladığında mesajları yükle
});
