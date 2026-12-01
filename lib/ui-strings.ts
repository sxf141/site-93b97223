// Every word this site's own code writes for a visitor comes from this file:
// chrome, tool labels, states, errors, aria-labels. Pages pass the map down to
// client tools as props; a client component never imports site-config.

export const UI_STRINGS = {
  de: {
    skipToContent: "Zum Inhalt springen",
    mainNavLabel: "Hauptnavigation",
  footerNavLabel: "Fußzeile",
    menu: "Menü",
    close: "Schließen",
    headerCta: "E-Rechnung jetzt erstellen",
    signIn: "Anmelden",
    signInNotSetUp:
      "Die Anmeldung ist auf dieser Website noch nicht eingerichtet.",
    signInNotSetUpHint:
      "Sie brauchen kein Konto: Generator und Prüfung laufen ohne Anmeldung. Nur der PDF-Import (Pro) nutzt die Anmeldung, sobald sie eingerichtet ist.",
    backHome: "Zurück zur Startseite",

    footerGroupsLabel: "Fußzeile",

    // Generator tool
    genLabel: "E-Rechnung Generator",
    genSellerSection: "Verkäufer",
    genBuyerSection: "Käufer",
    genItemSection: "Rechnungsposition",
    fldInvoiceNumber: "Rechnungsnummer",
    fldInvoiceDate: "Rechnungsdatum",
    fldSellerName: "Verkäufername",
    fldSellerVatId: "USt-IdNr. des Verkäufers",
    fldBuyerName: "Rechnungsempfänger",
    fldItemDescription: "Leistungsbeschreibung",
    fldItemQuantity: "Menge",
    fldItemUnitPrice: "Einheitspreis netto (€)",
    fldVatRate: "Umsatzsteuersatz",
    fldKleinunternehmer: "Kleinunternehmer § 19 UStG",
    fldLeitwegId: "Leitweg-ID (BT-10)",
    phInvoiceNumber: "z. B. RE-2026-001",
    phInvoiceDate: "TT.MM.JJJJ oder JJJJ-MM-TT",
    phSellerName: "z. B. Muster GmbH",
    phSellerVatId: "z. B. DE123456789",
    phBuyerName: "z. B. Kunde AG",
    phItemDescription: "z. B. Beratung",
    phItemQuantity: "z. B. 2",
    phItemUnitPrice: "z. B. 100,00",
    phLeitwegId: "z. B. 04011000-12345-67",
    vat19: "19 % (Regelsatz)",
    vat7: "7 % (reduziert)",
    vat0: "0 % (steuerfrei)",
    kleinNo: "Nein — USt. wird ausgewiesen",
    kleinYes: "Ja — keine USt. (§ 19 UStG)",
    genPrimary: "E-Rechnung erzeugen",
    genMissingNumber: "Rechnungsnummer fehlt",
    genMissingPrice: "Einheitspreis fehlt",
    genBadQuantity: "Menge ist keine gültige Zahl (BT-129).",
    errBt1: "Rechnungsnummer fehlt (BT-1). Bitte oben eintragen.",
    errBt2: "Rechnungsdatum fehlt (BT-2). Bitte eintragen.",
    errSellerName: "Verkäufername fehlt (BT-27).",
    errBuyerName: "Rechnungsempfänger fehlt (BT-44).",
    errItemDescription: "Leistungsbeschreibung fehlt (BT-153).",
    errUnitPrice: "Einheitspreis fehlt (BT-146).",
    errBadNumber: "Rechnungsnummer enthält nur ungültige Zeichen (BT-1).",
    errBadDate: "Rechnungsdatum ist kein gültiges Datum (BT-2).",
    errBadPrice: "Einheitspreis ist keine Zahl (BT-146).",
    reportTitle: "Prüfbericht und drei Dateien",
    passRow: "Bestanden",
    failRow: "Prüfen",
    hintRow: "Hinweis",
    factNumber: "Rechnungsnummer",
    factNet: "Nettobetrag",
    factVat: "Umsatzsteuer",
    factTotal: "Gesamtbetrag (brutto)",
    kleinNote:
      "Kleinunternehmer gemäß § 19 UStG: keine Umsatzsteuer ausgewiesen.",
    leitwegHint:
      "BT-10 fehlt: Für Behörden (XRechnung) ist die Leitweg-ID vorgeschrieben.",
    dlUbl: "XRechnung UBL (.xml)",
    dlCii: "XRechnung CII (.xml)",
    dlZugferd: "ZUGFeRD PDF/A-3 (.pdf)",
    dlHint: "Download ohne Anmeldung, ohne E-Mail.",
    genReset: "Formular leeren",

    // Validator tool
    valLabel: "E-Rechnung prüfen",
    valPrimary: "E-Rechnung prüfen",
    valDropTitle: "XML- oder PDF-Datei hierher ziehen",
    valDropHint: "Die Datei bleibt auf diesem Gerät — nichts wird hochgeladen.",
    valChoose: "Datei wählen",
    genExample: "Beispielrechnung laden",
    genExampleCredit: "Beispiel: eine eigene Beispielrechnung dieses Angebots (fiktive Firmen, fiktive USt-IdNr.). Lizenz: CC0 – frei verwendbar.",
    valExample: "Beispielrechnung laden",
    piExampleCredit: "Beispiel: eigene Beispielrechnung dieses Angebots (eine Seite, PDF, fiktive Firmen). Lizenz: CC0 – frei verwendbar.",
    valExampleCredit: "Beispiel: eigene Beispielrechnung dieses Angebots (eine Seite, PDF mit eingebetteter XRechnung-XML). Lizenz: CC0 – frei verwendbar.",
    valFileSelected: "Datei geladen",
    valNotInvoice:
      "Das ist keine gültige E-Rechnung (EN 16931). Erwartet wird UBL- oder CII-XML, oder ein ZUGFeRD-/Factur-X-PDF mit eingebettetem Rechnungs-XML.",
    valXmlBroken: "Die XML-Datei ist nicht wohlgeformt und kann nicht gelesen werden.",
    valNoEmbedded:
      "In diesem PDF wurde kein eingebettetes Rechnungs-XML (ZUGFeRD/Factur-X) gefunden.",
    valReadError: "Die Datei konnte nicht gelesen werden. Bitte erneut versuchen.",
    valResultTitle: "Prüfbericht",
    valInvoiceFacts: "Erkannte Rechnungsdaten",
    valRetry: "Andere Datei wählen",
    valToManual: "Im Generator von Hand eingeben",
    valPassedCount: "Regeln bestanden",
    valNoFile: "Keine Datei gewählt — bitte zuerst eine XML- oder PDF-Datei auswählen.",
    genDraftLoaded:
      "Daten aus dem PDF-Import übernommen — bitte prüfen und dann erzeugen.",
    piRetry: "Erneut versuchen",

    // PDF import tool
    piLabel: "PDF-Import",
    piConsent:
      "Mit dem Klick geben Sie diesen Upload ausdrücklich frei. Nur dieser Schritt verlässt den Browser.",
    piPrimary: "PDF importieren – Upload freigeben",
    piDropTitle: "Rechnungs-PDF hierher ziehen",
    piDropHint: "PDF mit Rechnungstext — der Inhalt wird serverseitig gelesen.",
    piStageUpload: "Hochladen",
    piStageRead: "Lesen",
    piStageCheck: "Prüfen",
    piGatePro:
      "Der PDF-Import gehört zu Pro (20 Importe/Monat). Melden Sie sich an und buchen Sie Pro, um Rechnungs-PDFs zu importieren.",
    piExample: "Beispielrechnung laden",
    piExampleNote:
      "Unsere eigene Beispielrechnung (eine Seite, PDF, frei verwendbar) — zum Ausprobieren.",
    homeMoreTools: "Prüfen, importieren, nachfragen",
    homeMoreToolsText:
      "Drei weitere Wege zur E-Rechnung, ebenfalls ohne Anmeldung: eine fertige XML- oder PDF-Rechnung prüfen, ein Rechnungs-PDF importieren (Pro, 20 Importe im Monat) oder uns eine Frage stellen.",
    piGateSoon:
      "Der PDF-Import gehört zu Pro (20 Importe im Monat). Pro ist noch nicht freigeschaltet, deshalb ist der Import derzeit nicht möglich. Geben Sie die Rechnungsdaten bitte direkt in das Formular ein.",
    piNotPdf:
      "Das ist keine lesbare Rechnung im PDF-Format. Bitte wählen Sie eine PDF-Datei (Endung .pdf, mindestens 1 KB) oder geben Sie die Rechnungsdaten von Hand ein.",
    piMissingFile: "PDF fehlt — bitte wählen Sie eine Datei.",
    piConsentShort: "Zustimmung fehlt",
    piConsentRequired:
      "Zustimmung fehlt: Bitte setzen Sie das Häkchen, damit der Upload starten darf.",
    piNoFile: "Bitte wählen Sie zuerst ein Rechnungs-PDF aus.",
    piBadFile: "Diese Datei ist kein Rechnungs-PDF (PDF bis 5 MB).",
    piNeedSignIn:
      "Der PDF-Import gehört zu Pro. Die Anmeldung ist auf dieser Instanz noch nicht eingerichtet, deshalb kann der Import nicht starten. Bitte geben Sie die Rechnungsdaten von Hand ein.",
    piToManual: "Statt dessen manuell eingeben",
    piKeyMissing:
      "Der PDF-Import gehört zu Pro und ist auf dieser Instanz noch nicht mit der KI verbunden. Bitte geben Sie die Rechnungsdaten im Generator von Hand ein.",
    piLimitReached:
      "Ihr Monatskontingent von 20 Importen ist erreicht. Der Import ist nächsten Monat wieder verfügbar.",
    piRequestFailed:
      "Der Import ist fehlgeschlagen. Bitte erneut versuchen oder manuell eingeben.",
    piStagedTitle: "Übernommene Daten — bitte prüfen",
    piStagedHint:
      "Jedes Feld ist editierbar. Korrigieren Sie, was nicht stimmt, dann erzeugen Sie die E-Rechnung wie oben.",
    piThenGenerate: "Mit diesen Daten E-Rechnung erzeugen",
    piUsage: "Importe diesen Monat",

    // Seller profile
    profTitle: "Verkäuferprofil",
    profHint:
      "Wird nur in diesem Browser gespeichert (localStorage) — kein Konto, kein Server.",
    profCompany: "Firma / Name",
    profVatId: "USt-IdNr.",
    profSave: "Profil speichern",
    profSaved: "Gespeichert auf diesem Gerät.",
    profExample: "Beispielfirma eintragen",
    profExampleLoaded: "Beispiel eingetragen – \"Speichern\" übernimmt es ins Rechnungsformular.",
    profExampleCredit:
      "Beispiel: fiktive Muster GmbH, USt-IdNr. DE123456789 – eigene Beispieldaten dieses Angebots. Lizenz: CC0 – frei verwendbar.",
    profCleared: "Profil gelöscht.",
    profClear: "Profil löschen",

    // Contact tool
    ctLabel: "Kontaktformular",
    ctMessage: "Ihre Nachricht",
    ctEmail: "Ihre E-Mail-Adresse (für die Antwort)",
    ctSend: "Nachricht senden",
    ctSending: "Senden …",
    ctSent:
      "Ihre Nachricht wurde gesendet. Wir antworten innerhalb von zwei Werktagen.",
    ctError: "Senden fehlgeschlagen. Bitte erneut versuchen.",
    ctRateLimited:
      "Zu viele Nachrichten in kurzer Zeit. Bitte versuchen Sie es später erneut.",
    ctInvalidEmail: "Bitte eine gültige E-Mail-Adresse angeben.",
    ctEmptyMessage: "Bitte schreiben Sie Ihre Nachricht.",
    profEmpty: "Bitte mindestens einen Wert angeben – Firma oder USt-ID.",
    btTableField: "Formularfeld",
    btTableBt: "EN 16931-Feld",
    btMapCaption:
      "Das Formular oben schreibt jedes Feld unter seinem EN 16931-BT-Namen in die XRechnung.",
    phMessage: "Worum geht es?",
    phEmail: "name@firma.de",

    // Shared tool chrome
    workingLabel: "Läuft …",
    privacyTitle: "Datenspur",
    faqTitle: "Häufige Fragen",
    planTagMostPopular: "Meistgewählt",
    homePhotoAlt:
      "Auf einem Schreibtisch liegt ein ausgefülltes Rechnungsformular auf Papier, daneben ein Laptop.",
    homePhotoCaption:
      "Das Papierformular ist der Ausgangspunkt: der Generator überführt dieselben Angaben in eine konforme E-Rechnung.",
    privacyLocal:
      "Generator und Prüfung laufen vollständig in Ihrem Browser: Formular und Dateien verlassen ihn nicht.",
    privacyNoAccount:
      "Kein Konto, keine Anmeldung, kein Download-Zwang per E-Mail.",
    privacyOnlyImport:
      "Nur der PDF-Import verlässt den Browser — mit Ihrer ausdrücklichen Freigabe.",
    privacyOnlyImportShort:
      "Nur der Import-Schritt verlässt den Browser — mit Ihrer Freigabe.",
    resetConfirmation: "Felder geleert.",

    // Checkout is paused; used by pricing + pdf gate copy if ever needed
    salesPaused:
      "Pro ist beschrieben, der Verkauf ist derzeit pausiert. Free deckt Generator und Prüfung vollständig ab.",
  },
} as const;

export type UiStrings = (typeof UI_STRINGS)["de"];
export type UiLanguage = keyof typeof UI_STRINGS;

export function uiStringsFor(language?: string): UiStrings {
  return UI_STRINGS[(language as UiLanguage) ?? "de"] ?? UI_STRINGS.de;
}
