document.addEventListener("DOMContentLoaded", () => {
  // Login durumunu kontrol et
  checkLoginStatus();
  let pollInterval;
  const scheduleForm = document.getElementById("scheduleForm");
  const logsTab = document.getElementById("logs-tab");
  const logoutBtn = document.getElementById("logoutBtn");
  const responseElement = document.getElementById("response");
  const messagesList = document.getElementById("scheduled-messages-list");
  const logContent = document.getElementById("logContent");

  // Tarih inputunu Türkiye saat dilimine göre ayarla
  const datetimeInput = document.getElementById("datetime");
  const now = new Date();

  // Türkiye saatini doğru hesapla (DST dahil)
  const turkeyTime = new Date(
    now.toLocaleString("en-US", { timeZone: "Europe/Istanbul" })
  );

  // Datetime-local inputu için format
  const minDateTime = turkeyTime.toISOString().slice(0, 16);
  datetimeInput.min = minDateTime;

  // Mesaj türü değişikliği için event listener
  const contactTypeRadio = document.getElementById("contactType");
  const groupTypeRadio = document.getElementById("groupType");
  const phoneNumberField = document.getElementById("phoneNumberField");
  const groupIdField = document.getElementById("groupIdField");
  const phoneNumberInput = document.getElementById("phoneNumber");
  const groupIdInput = document.getElementById("groupId");
  const recurringSelect = document.getElementById("recurring");
  const recurringEndField = document.getElementById("recurringEndField");

  // Grupları yükle - race condition koruması
  let isLoadingGroups = false;

  async function loadGroups() {
    if (isLoadingGroups) {
      return; // Zaten yükleniyor, tekrar başlatma
    }

    isLoadingGroups = true;
    const groupStatus = document.getElementById("group-status");

    try {
      groupIdInput.innerHTML =
        '<option value="">Gruplar yükleniyor...</option>';
      groupStatus.textContent = "Gruplar yükleniyor...";

      const res = await fetch("/groups", {
        headers: getAuthHeaders(),
      });
      if (res.ok) {
        const groups = await res.json();
        groupIdInput.innerHTML = '<option value="">Bir grup seçin...</option>';
        groups.forEach((group) => {
          const option = document.createElement("option");
          option.value = group.id;
          option.textContent = `${group.name} (${group.participantCount} kişi)`;
          groupIdInput.appendChild(option);
        });
        groupStatus.textContent = `${groups.length} grup başarıyla yüklendi`;
        groupStatus.className = "text-success";
      } else {
        groupIdInput.innerHTML =
          '<option value="">Gruplar yüklenemedi</option>';
        groupStatus.textContent =
          "Gruplar yüklenemedi. WhatsApp bağlantısını kontrol edin.";
        groupStatus.className = "text-danger";
      }
    } catch (error) {
      console.error("Grup yükleme hatası:", error);
      groupIdInput.innerHTML = '<option value="">Grup yükleme hatası</option>';
      groupStatus.textContent = "Grup yükleme hatası oluştu";
      groupStatus.className = "text-danger";
    } finally {
      isLoadingGroups = false;
    }
  }

  contactTypeRadio.addEventListener("change", () => {
    if (contactTypeRadio.checked) {
      phoneNumberField.style.display = "block";
      groupIdField.style.display = "none";
      phoneNumberInput.required = true;
      groupIdInput.required = false;
      groupIdInput.value = "";
    }
  });

  groupTypeRadio.addEventListener("change", () => {
    if (groupTypeRadio.checked) {
      phoneNumberField.style.display = "none";
      groupIdField.style.display = "block";
      phoneNumberInput.required = false;
      groupIdInput.required = true;
      phoneNumberInput.value = "";

      // Grup seçildiğinde grupları yükle
      if (groupIdInput.children.length <= 1 && !isLoadingGroups) {
        loadGroups();
      }
    }
  });

  // Recurring seçeneği değiştiğinde
  recurringSelect.addEventListener("change", () => {
    if (recurringSelect.value !== "none") {
      recurringEndField.style.display = "block";
    } else {
      recurringEndField.style.display = "none";
      document.getElementById("recurringEnd").value = "";
    }
  });

  // Manuel WhatsApp bağlantısı için event listener'lar
  const connectBtn = document.getElementById("connect-whatsapp-btn");
  const cancelBtn = document.getElementById("cancel-connection-btn");
  const qrContainer = document.getElementById("qr-code-container");
  const statusBar = document.getElementById("whatsapp-status");
  const statusText = document.getElementById("status-text");

  connectBtn.addEventListener("click", startWhatsAppConnection);
  cancelBtn.addEventListener("click", cancelWhatsAppConnection);

  // İlk yüklenmede WhatsApp durumunu kontrol et (polling başlatmadan)
  checkAuthenticationStatus();

  // Manuel WhatsApp bağlantısını başlat
  function startWhatsAppConnection() {
    connectBtn.disabled = true;
    connectBtn.innerHTML =
      '<i class="fas fa-spinner fa-spin"></i> Bağlanıyor...';

    // QR container'ı göster, status bar'ı gizle
    qrContainer.classList.remove("d-none");
    statusBar.classList.add("d-none");

    // QR kod yükleme animasyonunu göster
    document.getElementById("loading-code").style.display = "block";
    document.getElementById("qr-code").innerHTML = "";

    // Polling başlat
    pollInterval = setInterval(checkAuthenticationStatus, 2000);

    // QR kod getir
    fetchQRCode();
  }

  // WhatsApp bağlantısını iptal et
  function cancelWhatsAppConnection() {
    // Polling durdur
    if (pollInterval) {
      clearInterval(pollInterval);
      pollInterval = null;
    }

    // QR container'ı gizle, status bar'ı göster
    qrContainer.classList.add("d-none");
    statusBar.classList.remove("d-none");

    // Connect butonu sıfırla
    connectBtn.disabled = false;
    connectBtn.innerHTML = '<i class="fas fa-qrcode"></i> WhatsApp\'a Bağlan';
  }

  // Kimlik doğrulama durumunu kontrol et
  async function checkAuthenticationStatus() {
    try {
      const res = await fetch("/status", {
        headers: getAuthHeaders(),
      });
      const status = await res.json();

      if (status.authenticated) {
        // WhatsApp bağlı - success durumu göster
        updateConnectionStatus(true);

        if (pollInterval) {
          clearInterval(pollInterval); // Sorgulamayı durdur
          pollInterval = null;
        }

        // QR container gizle, ana arayüz göster
        qrContainer.classList.add("d-none");
        statusBar.classList.remove("d-none");
      } else {
        // WhatsApp bağlı değil - durumu güncelle
        updateConnectionStatus(false);

        // Eğer QR container açıksa QR kod yükle
        if (!qrContainer.classList.contains("d-none")) {
          loadQrCode();
        }
      }
    } catch (error) {
      console.error("Kimlik doğrulama durumu kontrol hatası:", error);
      updateConnectionStatus(false);
    }
  }

  // Bağlantı durumu UI güncellemesi
  function updateConnectionStatus(isConnected) {
    if (isConnected) {
      statusBar.className = "alert alert-success text-center mb-4";
      statusText.textContent = "Bağlı ✓";
      connectBtn.style.display = "none";
    } else {
      statusBar.className = "alert alert-secondary text-center mb-4";
      statusText.textContent = "Bağlı değil";
      connectBtn.style.display = "inline-block";
      connectBtn.disabled = false;
      connectBtn.innerHTML = '<i class="fas fa-qrcode"></i> WhatsApp\'a Bağlan';
    }
  }

  // Sayfa kapatılırken interval temizle
  window.addEventListener("beforeunload", () => {
    if (pollInterval) {
      clearInterval(pollInterval);
      pollInterval = null;
    }
  });

  // QR kodu getir ve göster
  async function fetchQRCode() {
    try {
      const res = await fetch("/qr-code", {
        headers: getAuthHeaders(),
      });
      const qrCodeHtml = await res.text();
      document.getElementById("qr-code").innerHTML = qrCodeHtml;
      document.getElementById("loading-code").style.display = "none";
    } catch (error) {
      console.error("QR kod yükleme hatası:", error);
      document.getElementById("loading-code").style.display = "none";
    }
  }

  // QR kod yükleme (polling sırasında)
  async function loadQrCode() {
    try {
      const res = await fetch("/qr-code", {
        headers: getAuthHeaders(),
      });
      const qrCodeHtml = await res.text();
      document.getElementById("qr-code").innerHTML = qrCodeHtml;
      document.getElementById("loading-code").style.display = "none";
    } catch (error) {
      console.error("QR kod yükleme hatası:", error);
    }
  }

  // Zamanlama ekranını göster

  async function fetchScheduledMessages() {
    try {
      const res = await fetch("/scheduled-messages", {
        headers: getAuthHeaders(),
      });
      const messages = await res.json();
      messagesList.innerHTML = ""; // Listeyi temizle

      messages.forEach((msg, index) => {
        const row = document.createElement("tr");
        const messageType = msg.messageType || "contact"; // Geriye uyumluluk için
        let recipient, displayName;

        if (messageType === "contact") {
          recipient = msg.phoneNumber;
          displayName = msg.phoneNumber;
        } else {
          recipient = msg.groupId;
          displayName = msg.groupName || msg.groupId; // Grup adını göster varsa
        }

        const typeIcon =
          messageType === "contact"
            ? '<i class="fas fa-user text-primary"></i>'
            : '<i class="fas fa-users text-success"></i>';
        const typeLabel = messageType === "contact" ? "Kişi" : "Grup";

        // Tekrar türünü göster
        let recurringText = "Bir kez";
        let recurringIcon = '<i class="fas fa-clock text-secondary"></i>';

        if (msg.recurring && msg.recurring !== "none") {
          switch (msg.recurring) {
            case "daily":
              recurringText = "Her gün";
              recurringIcon = '<i class="fas fa-redo text-primary"></i>';
              break;
            case "weekly":
              recurringText = "Her hafta";
              recurringIcon = '<i class="fas fa-redo text-success"></i>';
              break;
            case "monthly":
              recurringText = "Her ay";
              recurringIcon = '<i class="fas fa-redo text-info"></i>';
              break;
          }

          if (msg.recurringEnd) {
            const endDate = new Date(msg.recurringEnd).toLocaleDateString(
              "tr-TR"
            );
            recurringText += ` (${endDate}'a kadar)`;
          }
        }

        row.innerHTML = `
                    <td>${typeIcon} ${typeLabel}</td>
                    <td>${displayName}</td>
                    <td><span id="message-${index}">${msg.message}</span></td>
                    <td>${new Date(msg.datetime).toLocaleString("tr-TR", {
                      timeZone: "Europe/Istanbul",
                      day: "2-digit",
                      month: "2-digit",
                      year: "numeric",
                      hour: "2-digit",
                      minute: "2-digit",
                    })}</td>
                    <td>${recurringIcon} ${recurringText}</td>
                    <td>
                        <button type="button" class="btn btn-outline-primary" data-edit="${
                          msg.id
                        }" data-index="${index}">
                            <i class="fas fa-pencil"></i>
                        </button>
                        <button type="button" class="btn btn-outline-danger" data-delete="${
                          msg.id
                        }">
                            <i class="fas fa-trash"></i>
                        </button>
                    </td>
                `;
        messagesList.appendChild(row);
      });
    } catch (error) {
      console.error("Zamanlanmış mesajlar getirme hatası:", error);
    }
  }

  // Tıklanan butona göre mesajı düzenle veya sil
  messagesList.addEventListener("click", async (event) => {
    const target = event.target.closest("button");
    if (!target) return;

    const deleteId = target.getAttribute("data-delete");
    const editId = target.getAttribute("data-edit");
    const index = target.getAttribute("data-index");

    if (deleteId) {
      // Mesajı sil
      try {
        const res = await fetch(`/delete-message/${deleteId}`, {
          method: "DELETE",
          headers: getAuthHeaders(),
        });
        if (res.ok) {
          fetchScheduledMessages(); // Listeyi yenile
        } else {
          alert("Mesaj silinemedi");
        }
      } catch (error) {
        console.error("Mesaj silme hatası:", error);
      }
    } else if (editId) {
      // Mesajı düzenle
      editMessage(editId, index);
    }
  });

  // Mesaj düzenleme mantığı
  async function editMessage(id, index) {
    const messageElement = document.getElementById(`message-${index}`);
    const originalMessage = messageElement.innerText;
    const newMessage = prompt("Mesajınızı düzenleyin:", originalMessage);

    if (newMessage && newMessage !== originalMessage) {
      try {
        const res = await fetch(`/edit-scheduled-message/${id}`, {
          method: "POST",
          headers: { "Content-Type": "application/json", ...getAuthHeaders() },
          body: JSON.stringify({ newMessage }),
        });
        const result = await res.json();
        if (result.success) {
          messageElement.innerText = newMessage;
        } else {
          alert("Mesaj güncellenemedi.");
        }
      } catch (error) {
        console.error("Mesaj güncelleme hatası:", error);
      }
    }
  }

  // Mesaj zamanlama formu gönderimini işle
  scheduleForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const formData = new FormData(event.target);
    const data = Object.fromEntries(formData.entries());

    // İstemci tarafı doğrulama
    const isContact = data.messageType === "contact";
    const isGroup = data.messageType === "group";

    if (!data.message || !data.datetime) {
      responseElement.innerText =
        "Lütfen mesaj ve tarih alanlarını doldurunuz.";
      responseElement.className = "alert alert-danger";
      setTimeout(() => (responseElement.innerText = ""), 5000);
      return;
    }

    if (isContact && !data.phoneNumber) {
      responseElement.innerText = "Lütfen telefon numarasını giriniz.";
      responseElement.className = "alert alert-danger";
      setTimeout(() => (responseElement.innerText = ""), 5000);
      return;
    }

    if (isGroup && !data.groupId) {
      responseElement.innerText = "Lütfen grup ID'sini giriniz.";
      responseElement.className = "alert alert-danger";
      setTimeout(() => (responseElement.innerText = ""), 5000);
      return;
    }

    // Tarihin gelecekte olduğunu doğrula (server'daki timezone ile uyumlu)
    const scheduleTime = new Date(data.datetime);
    const currentTime = new Date();

    // Türkiye saatini doğru hesapla (DST dahil)
    const adjustedCurrentTime = new Date(
      currentTime.toLocaleString("en-US", { timeZone: "Europe/Istanbul" })
    );

    if (scheduleTime <= adjustedCurrentTime) {
      responseElement.innerText =
        "Lütfen gelecekteki bir tarih ve saat seçiniz. (Türkiye Saati)";
      responseElement.className = "alert alert-danger";
      setTimeout(() => (responseElement.innerText = ""), 5000);
      return;
    }

    try {
      const res = await fetch("/schedule-message", {
        method: "POST",
        headers: { "Content-Type": "application/json", ...getAuthHeaders() },
        body: JSON.stringify(data),
      });

      const result = await res.text();

      if (res.ok) {
        responseElement.innerText = result;
        responseElement.className = "alert alert-success";
        scheduleForm.reset();
        fetchScheduledMessages();
      } else {
        responseElement.innerText = result;
        responseElement.className = "alert alert-danger";
      }

      setTimeout(() => {
        responseElement.innerText = "";
        responseElement.className = "";
      }, 5000);
    } catch (error) {
      responseElement.innerText = "Ağ hatası: " + error.message;
      responseElement.className = "alert alert-danger";
      setTimeout(() => {
        responseElement.innerText = "";
        responseElement.className = "";
      }, 5000);
    }
  });

  // Loglar sekmesi aktif olduğunda logları yükle
  logsTab.addEventListener("click", async () => {
    try {
      const res = await fetch("/logs", {
        headers: getAuthHeaders(),
      });
      const data = await res.text();
      logContent.innerText = data;
    } catch (error) {
      logContent.innerText = "Bir hata oluştu: " + error;
    }
  });

  // Kullanıcı çıkışını işle
  logoutBtn.addEventListener("click", async () => {
    try {
      // Sadece web logout
      const res = await fetch("/web-logout", {
        method: "POST",
        headers: { "Content-Type": "application/json", ...getAuthHeaders() },
      });

      // Token'ı localStorage'dan kaldır
      localStorage.removeItem("authToken");
      const result = await res.json();

      // Login sayfasına yönlendir
      window.location.href = "/";
    } catch (error) {
      alert("Çıkış yapılırken hata: " + error);
    }
  });

  // API istekleri için JWT token'ı ekle
  function getAuthHeaders() {
    const token = localStorage.getItem("authToken");
    return token ? { Authorization: `Bearer ${token}` } : {};
  }

  // Login durumu kontrol fonksiyonu
  async function checkLoginStatus() {
    try {
      const token = localStorage.getItem("authToken");
      if (!token) {
        window.location.href = "/";
        return;
      }

      const response = await fetch("/login-status", {
        headers: getAuthHeaders(),
      });
      const status = await response.json();

      if (!status.loggedIn) {
        localStorage.removeItem("authToken");
        window.location.href = "/";
      }
    } catch (error) {
      console.error("Login durumu kontrol hatası:", error);
      localStorage.removeItem("authToken");
      window.location.href = "/";
    }
  }

  // Sayfa yüklenirken mesajları getir
  fetchScheduledMessages();
});
