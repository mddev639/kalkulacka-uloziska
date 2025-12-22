document.addEventListener('DOMContentLoaded', () => {
    
    // ⚠️ Konštanty a Dáta
    
    // Dahua Bitrate konfiguračná tabuľka (v kbps)
    const DAHUA_BITRATES = {
        'D1':          { 'H.264': 1024, 'H.265': 512,  'Smart264': 768,  'Smart265': 384 },
        '720P':        { 'H.264': 2048, 'H.265': 1024, 'Smart264': 1536, 'Smart265': 768 },
        '960P':        { 'H.264': 2048, 'H.265': 1024, 'Smart264': 1536, 'Smart265': 768 },
        '1080P':       { 'H.264': 4096, 'H.265': 2048, 'Smart264': 3072, 'Smart265': 1536 },
        '3MP':         { 'H.264': 6144, 'H.265': 3072, 'Smart264': 4608, 'Smart265': 2304 },
        '4MP':         { 'H.264': 6144, 'H.265': 3072, 'Smart264': 4608, 'Smart265': 2304 },
        '5MP':         { 'H.264': 8192, 'H.265': 4096, 'Smart264': 6144, 'Smart265': 3072 }, // Opravený preklep H.H.265 -> H.265
        '6MP':         { 'H.264': 8192, 'H.265': 4096, 'Smart264': 6144, 'Smart265': 3072 },
        '8MP':         { 'H.264': 12288, 'H.265': 6144, 'Smart264': 9216, 'Smart265': 4608 },
        '4K':          { 'H.264': 12288, 'H.265': 6144, 'Smart264': 9216, 'Smart265': 4608 }
    };

    // Faktor pre Dahua prepočet kbps na GB/deň (24h záznam)
    const DAHUA_KBPS_TO_GB_DAY = 0.011328125;
    
    
    // ⚠️ POMOCNÉ FUNKCIE PRE SLOVENSKÚ GRAMATIKU
    
    /**
     * Vráti správny gramatický tvar slova "kamera" na základe počtu.
     * Použité tvary: 1 kameru | 2,3,4 kamery | 0, 5+ kamier
     */
    function getPluralCamera(count) {
        if (count === 1) return 'kameru';
        if (count >= 2 && count <= 4) return 'kamery';
        return 'kamier'; // 0, 5 a viac
    }

    /**
     * Vráti správny gramatický tvar slova "deň" na základe počtu.
     * Použité tvary: na 1 deň | na 2,3,4 dni | na 0, 5+ dní
     */
    function getPluralDay(count) {
        if (count === 1) return 'deň';
        if (count >= 2 && count <= 4) return 'dni';
        return 'dní'; // 0, 5 a viac
    }
    
    
    // ⚠️ Inicializácia a Event Listenery

    const inputsToWatch = [
        'typ-vypoctu', 'rozlisenie', 'bitrate-vstup', 'kodek', 
        'kamery', 'dni'
    ];
    inputsToWatch.forEach(id => {
        const element = document.getElementById(id);
        if (element) {
            element.addEventListener('input', vypocitajKapacitu);
            element.addEventListener('change', vypocitajKapacitu);
        }
    });

    const typVypoctuElement = document.getElementById('typ-vypoctu');
    if (typVypoctuElement) {
        typVypoctuElement.addEventListener('change', prepniTypVypoctu);
    }
    
    prepniTypVypoctu(); 
    vypocitajKapacitu(); 

    // ⚠️ Prepínanie Vstupov

    /**
     * Prepína viditeľnosť blokov pre Rozlíšenie a Bitrate
     */
    function prepniTypVypoctu() {
        const typVypoctu = document.getElementById('typ-vypoctu').value;
        const blockRozlisenie = document.getElementById('block-rozlisenie');
        const blockBitrate = document.getElementById('block-bitrate');

        if (typVypoctu === 'resolution') {
            blockRozlisenie.classList.remove('hidden');
            blockBitrate.classList.add('hidden');
        } else { // 'bitrate'
            blockRozlisenie.classList.add('hidden');
            blockBitrate.classList.remove('hidden');
        }
        vypocitajKapacitu();
    }


    // ⚠️ Hlavná Funkcia Výpočtu

    /**
     * Hlavná funkcia pre výpočet požadovanej kapacity úložiska
     */
    function vypocitajKapacitu() {
        
        // 1. Získanie a normalizácia vstupov
        
        const typVypoctu = document.getElementById('typ-vypoctu').value;
        const kodek = document.getElementById('kodek').value; 
        
        // Vždy zaokrúhlime na celé číslo, pretože počet kamier/dní musí byť celé
        let kamery = Math.floor(parseFloat(document.getElementById('kamery').value) || 0);
        let dni = Math.floor(parseFloat(document.getElementById('dni').value) || 0);
        
        let bitrateKbps = 0;
        let paramDisplay = ''; 

        if (typVypoctu === 'resolution') {
            const resolutionSelect = document.getElementById('rozlisenie');
            const resolutionLabel = resolutionSelect.options[resolutionSelect.selectedIndex].text;
            const resolutionKey = resolutionSelect.value;
            
            const kbpsConfig = DAHUA_BITRATES[resolutionKey];
            if (kbpsConfig) {
                bitrateKbps = kbpsConfig[kodek] || 0; 
            } else {
                bitrateKbps = 0;
            }
            
            paramDisplay = `${resolutionLabel} (${kodek})`;
        } else { // 'bitrate'
            bitrateKbps = parseFloat(document.getElementById('bitrate-vstup').value) || 0;
            paramDisplay = `${bitrateKbps} kbps`;
        }
        
        // 2. Validácia a Výpočet
        
        // Výpočet kapacity v GB
        const dahuaCelkovaKapacitaGB = bitrateKbps * DAHUA_KBPS_TO_GB_DAY * dni * kamery;
        
        // ******************************************************************
        // 3. Zobrazenie výsledku a súhrnného textu
        // ******************************************************************
        
        let finalVysledokText = '';
        let finalKapacitaNaFormatovanie = dahuaCelkovaKapacitaGB;
        
        // Konverzia na TB ak > 1000 GB
        if (dahuaCelkovaKapacitaGB >= 1000) { 
            finalKapacitaNaFormatovanie = dahuaCelkovaKapacitaGB / 1000;
            finalVysledokText = ' TB';
        } else {
            finalVysledokText = ' GB';
        }
        
        // Formátovanie pre súhrn (2 desatinné miesta)
        const finalFormatKapacita = (value) => value.toLocaleString('sk-SK', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
        
        // Zobrazenie kapacity (ak sú vstupy neplatné, zobraz 0.00)
        const vysledokText = (bitrateKbps <= 0 || kamery <= 0 || dni <= 0) ? 
                             '0.00 GB' : 
                             finalFormatKapacita(finalKapacitaNaFormatovanie) + finalVysledokText;

        document.getElementById('vysledok-kapacita').innerText = vysledokText;
        
        // Gramatická korekcia
        document.getElementById('kamery-display').innerText = `${kamery} ${getPluralCamera(kamery)}`;
        document.getElementById('dni-display').innerText = `${dni} ${getPluralDay(dni)}`;
        document.getElementById('param-display').innerText = paramDisplay;

        // ******************************************************************
        // 4. Logika pre tlačidlo "Zobraziť vhodné zariadenia"
        // ******************************************************************
        
        const linkContainer = document.getElementById('product-link-container');
        const linkElement = document.getElementById('link-zariadenia');

        // Overíme, či prvky existujú v HTML (pre istotu)
        if (linkContainer && linkElement) {
            
            // Ak je výsledok <= 0 alebo neplatný, skryjeme tlačidlo
            if (dahuaCelkovaKapacitaGB <= 0 || kamery <= 0 || dni <= 0) {
                linkContainer.style.display = 'none';
            } else {
                linkContainer.style.display = 'block';
                
                // Prepočet na TB pre porovnanie s kategóriami
                // Používame logiku: 1000 GB = 1 TB (pre konzistenciu s výpočtom vyššie)
                const kapacitaTB = dahuaCelkovaKapacitaGB / 1000;
                
                let anchorId = '';

                // Logika priradenia kotvy podľa vypočítanej kapacity
                if (kapacitaTB < 10) {
                    // Kategória: Úložisko do 10 TB
                    anchorId = 'do-10tb';
                } else if (kapacitaTB >= 10 && kapacitaTB <= 32) {
                    // Kategória: Úložisko 10 TB až 32 TB
                    anchorId = '10tb-32tb';
                } else {
                    // Kategória: Úložisko nad 32 TB
                    anchorId = 'nad-32tb';
                }

                // Nastavenie odkazu na kotvu
                // target="_parent" je nastavený priamo v HTML, tu meníme len cieľ
                linkElement.href = "#" + anchorId;
            }
        }
    }

});
