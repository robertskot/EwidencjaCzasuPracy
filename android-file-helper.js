// Pomocnik do odczytu i zapisu plikow (.xlsx i .pdf) w aplikacji Android APK (Capacitor)
window.AndroidFileHelper = {
  isNative() {
    return Boolean(
      window.Capacitor &&
      typeof window.Capacitor.isNativePlatform === 'function' &&
      window.Capacitor.isNativePlatform()
    );
  },

  arrayBufferToBase64(bufferOrTypedArray) {
    const bytes = bufferOrTypedArray instanceof Uint8Array
      ? bufferOrTypedArray
      : new Uint8Array(bufferOrTypedArray);
    const chunkSize = 0x8000;
    let binary = '';
    for (let i = 0; i < bytes.length; i += chunkSize) {
      const sub = bytes.subarray(i, i + chunkSize);
      binary += String.fromCharCode.apply(null, sub);
    }
    return btoa(binary);
  },

  /**
   * Zapisuje plik (XLSX lub PDF) do pamieci urzadzenia (Dokumenty) i otwiera systemowe okno udostepniania/zapisu.
   * @param {string} fileName - np. "Ewidencja_2026.xlsx" lub "Wykaz_po_16.pdf"
   * @param {string|ArrayBuffer|Uint8Array} data - dane w Base64 (lub data URI) albo ArrayBuffer/Uint8Array
   * @param {string} mimeType - np. "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" lub "application/pdf"
   */
  async saveFile(fileName, data, mimeType) {
    let cleanBase64 = '';
    if (typeof data === 'string') {
      cleanBase64 = data.includes(',') ? data.split(',')[1] : data;
    } else if (data instanceof ArrayBuffer || ArrayBuffer.isView(data)) {
      cleanBase64 = this.arrayBufferToBase64(data);
    } else {
      throw new Error('Nieobslugiwany format danych pliku');
    }

    if (this.isNative() && window.Capacitor.Plugins && window.Capacitor.Plugins.Filesystem) {
      const { Filesystem, Share } = window.Capacitor.Plugins;

      try {
        await Filesystem.requestPermissions();
      } catch (e) {
        // Na Androidzie 13+ zapis do katalogu DOCUMENTS przez FileProvider nie wymaga starszych uprawnien
      }

      const saved = await Filesystem.writeFile({
        path: fileName,
        data: cleanBase64,
        directory: 'DOCUMENTS',
        recursive: true
      });

      if (Share) {
        await Share.share({
          title: fileName,
          url: saved.uri,
          dialogTitle: 'Zapisz lub otworz plik'
        });
      }

      return saved.uri;
    }

    // Fallback dla przegladarki internetowej (PWA)
    const link = document.createElement('a');
    link.href = `data:${mimeType};base64,${cleanBase64}`;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    return null;
  },

  /**
   * Otwiera systemowy selektor plikow Androida do wczytania arkusza .xlsx / .xls jako ArrayBuffer.
   * @returns {Promise<{name: string, buffer: ArrayBuffer} | null>}
   */
  pickExcelFile() {
    return new Promise((resolve) => {
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = '.xlsx,.xls,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel';
      input.style.display = 'none';

      input.addEventListener('change', () => {
        const file = input.files && input.files[0];
        document.body.removeChild(input);
        if (!file) {
          resolve(null);
          return;
        }
        const reader = new FileReader();
        reader.onload = () => resolve({ name: file.name, buffer: reader.result });
        reader.onerror = () => resolve(null);
        reader.readAsArrayBuffer(file);
      });

      document.body.appendChild(input);
      input.click();
    });
  }
};
