# LineSplit 0.2.1 per PixInsight
Prototipo sperimentale per ASI585MC Pro. Dialogo provato in PixInsight 1.9.6 build 1727 su dati sintetici. Il modello della 0.1.1 è stato provato anche su NGC 2175. Purezza spettrale non verificata. Pacchetto sperimentale non firmato.

## Modifiche e riapertura

Il pacchetto contiene LineSplit e la sua icona SVG. Apri Script → NAAMAH Systems → LineSplit. Scegli i master tra le immagini RGB aperte. Le dimensioni compaiono accanto a ogni selettore.

- Standard seleziona le mappe principali disponibili.
- Completa con controlli include tutte le mappe disponibili.
- Personalizzata permette di abilitare ogni mappa separatamente.
- Il prefisso predefinito è LS_. Con 64 bit anche PixelMath lavora in doppia precisione.
- Trascina il triangolo sul workspace per salvare le impostazioni. Richiamando una istanza, controlla gli ID delle immagini prima di applicare.
- Il quadrato avvia una nuova estrazione. Il foglio apre la guida. Le frecce ripristinano i valori iniziali.

**Attenzione** — L’apertura standard su questa build taglia i valori fuori da [0,1]. Usa il parametro di lettura XISF no-normalize per preservare tutti i campioni. Conserva gli originali, perché salvare dopo una lettura con clipping può perdere dati.

## Prova
1. Apri i due master RGB WBPP lineari registrati sullo stesso riferimento e con ritaglio identico. Lavora su copie senza maschere. Sottrai fondo e gradienti per canale, scegliendo zone prive di nebulosità. Evita SPCC, bilanciamenti RGB, stretch e clipping. La sola STF è innocua. Per valutare la nebulosa usa preferibilmente copie starless lineari e controlla i residui stellari.
2. Usa il comando Execute Script File e scegli LineSplit.js, oppure aprilo nello Script Editor ed eseguilo.
3. Associa i due ID ai filtri. Se hai un solo master lascia l'altro su Nessuno. Scegli Completa con controlli per confrontare i due OIII.
4. Applica AutoSTF alle nuove finestre monocromatiche e salva in XISF floating point. Valori negativi e superiori a 1 sono intenzionali. Verifica scala e fondo prima di ChannelCombination. Nessun file viene sovrascritto.

## Modello
Per ciascun pixel y = A x + rumore. y contiene RGB dopo sottrazione del fondo. Le colonne di A sono le risposte relative RGB alle righe trasmesse. Il codice risolve separatamente i due sistemi con QR e minimi quadrati ordinari. Nessuna ipotesi sul rapporto Ha/Hb e nessuna media tra notti. L-eNhance stima Ha, Hb e OIII da tre misure, senza ridondanza. L-Synergy stima SII e OIII da tre misure. Con entrambi i master l'uscita principale OIII proviene da L-Synergy. La modalità completa mostra Hb e l'altro OIII per diagnosi. Senza L-Synergy non viene creato SII.

## Limiti
Le risposte nel JS sono stime visive arrotondate dal grafico relativo della camera indicato in testa al codice. Le bande sono nominali. I valori rappresentano segnale trasmesso in unità arbitrarie. Non usare per rapporti di flusso. Il profilo ignora variazioni di esemplare, angolo, redshift, guadagni RGB, normalizzazione dei flat e variazione spaziale del rapporto del doppietto SII. Continuo, stelle e altre righe, in particolare [N II] nella banda Ha, possono finire nelle mappe. Due OIII con STF indipendenti non danno una misura del rapporto segnale/rumore.
Per calibrare le colonne usare per ogni componente j e canale c la somma sulle righe k di frazione fotonica(k) × trasmissione(k) × risposta(c,k) × guadagno(c), con dati del treno ottico reale. Verificare anche la scala dei master prima di un fit congiunto.

## Verifica
Con Node.js eseguire node test.cjs nella cartella src del repository. Verifica la sintassi JS, il recupero di 2000 vettori simulati e il rifiuto di colonne duplicate. Non verifica PJSR, PixelMath o accuratezza fisica. Prima di un utilizzo scientifico confrontare le uscite con dati mono di riferimento e verificare in PixInsight che i campioni negativi siano conservati.
