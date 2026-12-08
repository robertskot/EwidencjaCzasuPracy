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

  async ensureStoragePermissions(Filesystem) {
    if (!Filesystem) return true;
    try {
      if (typeof Filesystem.checkPermissions === 'function') {
        const status = await Filesystem.checkPermissions();
        if (status && (status.publicStorage === 'granted' || status.storage === 'granted')) {
          return true;
        }
      }
    } catch (e) {
      // Ignoruj brak obslugi checkPermissions na niektorych wersjach
    }

    try {
      if (typeof Filesystem.requestPermissions === 'function') {
        const reqStatus = await Filesystem.requestPermissions();
        if (reqStatus && (reqStatus.publicStorage === 'denied' || reqStatus.storage === 'denied')) {
          return false;
        }
      }
      return true;
    } catch (e) {
      return true;
    }
  },

  /**
   * Zapisuje plik (XLSX lub PDF) do pamieci urzadzenia i otwiera systemowe okno udostepniania/zapisu.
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

    if (this.isNative() && window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.Filesystem) {
      const { Filesystem, Share } = window.Capacitor.Plugins;

      const hasPerm = await this.ensureStoragePermissions(Filesystem);
      if (!hasPerm) {
        alert(
          'Brak uprawnień do pamięci urządzenia!\n\n' +
          'Wejdź w: Ustawienia telefonu → Aplikacje → Ewidencja Czasu Pracy → Uprawnienia → Pliki i multimedia (lub Pamięć) i zezwól na dostęp, a następnie spróbuj ponownie.'
        );
        throw new Error('Brak uprawnien do pamieci');
      }

      const directoriesToTry = ['DOCUMENTS', 'EXTERNAL', 'DATA', 'CACHE'];
      let saved = null;
      let lastWriteErr = null;

      for (const dir of directoriesToTry) {
        try {
          saved = await Filesystem.writeFile({
            path: fileName,
            data: cleanBase64,
            directory: dir,
            recursive: true
          });
          if (saved && saved.uri) break;
        } catch (err) {
          lastWriteErr = err;
        }
      }

      if (!saved || !saved.uri) {
        alert(
          'Nie udało się zapisać pliku na urządzeniu.\n\n' +
          'Sprawdź uprawnienia aplikacji w Ustawieniach Androida (Uprawnienia → Pliki i multimedia / Pamięć).\n' +
          'Szczegóły: ' + (lastWriteErr && lastWriteErr.message ? lastWriteErr.message : 'błąd zapisu')
        );
        throw lastWriteErr || new Error('Blad zapisu pliku');
      }

      if (Share && typeof Share.share === 'function') {
        try {
          await Share.share({
            title: fileName,
            url: saved.uri,
            dialogTitle: 'Zapisz lub otwórz plik'
          });
        } catch (shareErr) {
          // Plik jest juz zapisany; anulowanie okna Share nie powinno blokowac zapisu
        }
      }

      return saved.uri;
    }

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
   */
  async pickExcelFile() {
    if (this.isNative() && window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.Filesystem) {
      await this.ensureStoragePermissions(window.Capacitor.Plugins.Filesystem);
    }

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
