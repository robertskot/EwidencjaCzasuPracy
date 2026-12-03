# Ewidencja Czasu Pracy — Wersja Podstawowa i Rozszerzona

Kompletny pakiet plików PWA gotowy do wdrożenia na GitHub Pages lub uruchomienia lokalnie.

## Zawartość archiwum
- `index.html` — struktura interfejsu (wybór roku/miesiąca, wczytywanie pliku `.xlsx`, przełącznik wersji aplikacji, przyciski eksportu).
- `style.css` — responsywne style dostosowane do urządzeń mobilnych (Android PWA) oraz desktopowych.
- `app.js` — logika wczytywania arkuszy Excel oraz generowania plików `.xlsx` (SheetJS) i `.pdf` (jsPDF + AutoTable).
- `manifest.json` — manifest Progressive Web App.
- `sw.js` — Service Worker umożliwiający pracę offline.

## Zakres funkcji obu wersji
1. **Wersja podstawowa (`basic`):**
   - Eksport podsumowania miesiąca do **Excel (`.xlsx`)** oraz **PDF (`.pdf`)** zawierający **wyłącznie** dane z zakładki **`Podsum. i Wykaz`** z wybranego miesiąca.
2. **Wersja rozszerzona (`extended`):**
   - Eksport obu wariantów podsumowania miesiąca do **Excel (`.xlsx`)** oraz **PDF (`.pdf`)**:
     - **Wariant 1:** tylko zakładka **`Podsum. i Wykaz`**.
     - **Wariant 2:** komplet zakładek **`Podsum. i Wykaz`** oraz **`Tabela`**.
