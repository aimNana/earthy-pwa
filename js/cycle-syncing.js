/**
 * Cycle syncing guidance dictionary for Earthy (Home compact cards + rich Consigli guide)
 * plus live personalization reactive to today's logged symptoms and moods.
 */

export const CYCLE_DISCLAIMER =
  'Le fasi e le previsioni di Earthy sono stime statistiche basate sul tuo storico: non sostituiscono un parere medico né vanno usate come metodo contraccettivo.';

export const CYCLE_SYNCING = {
  menstrual: {
    phase: 'menstrual',
    subPhase: 'menstrual',
    title: 'Mestruazione',
    shortBadge: 'Rilascio e riposo',
    hormones: 'Estrogeni e progesterone ai livelli minimi: l’utero rinnova l’endometrio.',
    energy: 'Energia bassa · Bisogno di calma',
    homeSummary: {
      title: 'Rilascio e riposo',
      eat: 'Alimenti caldi, ferro e magnesio (zuppe, legumi, verdure a foglia, tisane).',
      move: 'Camminate leggere, stretching dolce o yoga ristorativo senza forzare.',
      do: 'Rallenta i ritmi, chiudi attività semplici e proteggi il calore e il sonno.'
    },
    guide: {
      eat: {
        badge: 'Nutrienti & Calore',
        primaryTitle: 'Cosa privilegiare',
        primaryBody:
          'Pasti caldi e facili da digerire ricchi di ferro e magnesio: zuppe di legumi, spinaci, avena, semi di zucca, cioccolato fondente e tisane allo zenzero.',
        extraTitle: 'Da moderare',
        extraBody: 'Caffeina eccessiva e cibi molto salati o freddi che possono accentuare crampi e tensione.'
      },
      move: {
        badge: 'Intensità dolce',
        primaryTitle: 'Movimento ideale',
        primaryBody:
          'Camminata lenta all’aria aperta, mobilità del bacino, stretching dolce o yoga ristorativo.',
        extraTitle: 'Ascolto del corpo',
        extraBody: 'Se i primi due giorni senti affaticamento, riposare è parte dell’allenamento.'
      },
      do: {
        badge: 'Focus & Cura',
        primaryTitle: 'Energia mentale',
        primaryBody:
          'Fase introspettiva: ideale per fare bilancio del mese, riorganizzare le priorità e dire qualche no in più.',
        extraTitle: 'Ritmo serale',
        extraBody: 'Calore locale sull’addome se hai crampi e almeno mezz’ora extra di sonno.'
      }
    }
  },
  follicular: {
    phase: 'follicular',
    subPhase: 'follicular',
    title: 'Fase Follicolare',
    shortBadge: 'Slancio e chiarezza',
    hormones: 'Estrogeni e FSH salgono progressivamente mentre il follicolo matura.',
    energy: 'Energia in risalita · Mente lucida',
    homeSummary: {
      title: 'Slancio e chiarezza',
      eat: 'Piatti freschi, proteine leggere, cereali integrali e semi di lino o zucca.',
      move: 'Ottimo momento per forza progressiva, corsa o provare nuove sfide.',
      do: 'Grande lucidità: pianifica nuovi progetti, studia e prendi iniziativa.'
    },
    guide: {
      eat: {
        badge: 'Freschezza & Energia',
        primaryTitle: 'Cosa privilegiare',
        primaryBody:
          'Verdure croccanti, proteine magre, cereali integrali, semi di zucca/lino e alimenti fermentati per sostenere il metabolismo degli estrogeni.',
        extraTitle: 'Spuntini leggeri',
        extraBody: 'Frutta fresca, yogurt e frutta secca mantengono alta la leggerezza senza appesantire.'
      },
      move: {
        badge: 'Intensità in salita',
        primaryTitle: 'Movimento ideale',
        primaryBody:
          'Riprendi allenamenti dinamici: sala pesi con carichi progressivi, corsa, bici o nuove discipline.',
        extraTitle: 'Recupero',
        extraBody: 'Il recupero muscolare tende a essere più veloce grazie alla spinta estrogenica.'
      },
      do: {
        badge: 'Focus & Iniziativa',
        primaryTitle: 'Energia mentale',
        primaryBody:
          'Curiosità e chiarezza al massimo: ottimo momento per impostare nuovi obiettivi, studiare e fare brainstorming.',
        extraTitle: 'Socialità',
        extraBody: 'Sfrutta la spinta naturale per sbloccare attività che rimandavi.'
      }
    }
  },
  ovulation: {
    phase: 'ovulation',
    subPhase: 'ovulation',
    title: 'Ovulazione',
    shortBadge: 'Picco vitale',
    hormones: 'Picco di estrogeni e ormone LH attorno al rilascio dell’ovulo.',
    energy: 'Energia massima · Estroversione',
    homeSummary: {
      title: 'Picco vitale',
      eat: 'Fibre, crucifere, frutti rossi e grassi buoni (avocado, olio EVO).',
      move: 'Finestra ideale per sessioni intense, pesi o sport di squadra.',
      do: 'Comunicazione al top: ottima per confronti, presentazioni e vita sociale.'
    },
    guide: {
      eat: {
        badge: 'Antiossidanti & Fibre',
        primaryTitle: 'Cosa privilegiare',
        primaryBody:
          'Verdure crucifere, frutti rossi, agrumi, avocado e olio extravergine per accompagnare il picco ormonale e l’idratazione.',
        extraTitle: 'Idratazione',
        extraBody: 'Bevi regolarmente durante la giornata, soprattutto se ti alleni ad alta intensità.'
      },
      move: {
        badge: 'Intensità alta',
        primaryTitle: 'Movimento ideale',
        primaryBody:
          'Se ti senti carica, puoi sostenere circuiti HIIT, pesi più impegnativi o sport di gruppo.',
        extraTitle: 'Attenzione pratica',
        extraBody: 'Cura sempre un buon riscaldamento per proteggere legamenti e articolazioni.'
      },
      do: {
        badge: 'Comunicazione & Socialità',
        primaryTitle: 'Energia mentale',
        primaryBody:
          'Massima espressività e sicurezza: ideale per riunioni importanti, colloqui o serate con amici.',
        extraTitle: 'Equilibrio',
        extraBody: 'Ricordati di lasciare piccoli spazi di pausa tra un impegno e l’altro.'
      }
    }
  },
  luteal_early: {
    phase: 'luteal',
    subPhase: 'luteal_early',
    title: 'Fase Luteale · Iniziale',
    shortBadge: 'Stabilità e continuità',
    hormones: 'Il progesterone sale e stabilizza l’organismo con un secondo picco moderato di estrogeni.',
    energy: 'Energia moderata e costante',
    homeSummary: {
      title: 'Stabilità e focus',
      eat: 'Carboidrati complessi, grassi buoni e magnesio per energia stabile.',
      move: 'Forza controllata, pilates o nuoto a ritmo regolare.',
      do: 'Buon focus per attività pratiche; proteggi il riposo serale.'
    },
    guide: {
      eat: {
        badge: 'Glicemia stabile',
        primaryTitle: 'Cosa privilegiare',
        primaryBody:
          'Avena, patate dolci, legumi, semi di sesamo/girasole, pesce azzurro e cioccolato fondente per stabilizzare la glicemia ed evitare cali pomeridiani.',
        extraTitle: 'Regolarità',
        extraBody: 'Non saltare i pasti: il metabolismo basale inizia a salire leggermente.'
      },
      move: {
        badge: 'Intensità moderata',
        primaryTitle: 'Movimento ideale',
        primaryBody:
          'Forza a ritmo controllato, pilates, nuoto o camminata sostenuta funzionano meglio degli sprint estremi.',
        extraTitle: 'Consistenza',
        extraBody: 'Punta sulla qualità del gesto e sulla respirazione invece che sul record personale.'
      },
      do: {
        badge: 'Focus & Cura',
        primaryTitle: 'Energia mentale',
        primaryBody:
          'Ottima tenuta per attività pratiche, revisioni e chiusura di lavori iniziati nella fase follicolare.',
        extraTitle: 'Ritmo serale',
        extraBody: 'Proteggi i tuoi confini orari e concediti almeno 30 minuti senza schermi prima di dormire.'
      }
    }
  },
  luteal_late: {
    phase: 'luteal',
    subPhase: 'luteal_late',
    title: 'Fase Luteale · Tardiva',
    shortBadge: 'Pre-mestruale · Rallentamento',
    hormones: 'Estrogeni e progesterone scendono verso la fine del ciclo, preparando la mestruazione.',
    energy: 'Energia in calo · Maggiore sensibilità',
    homeSummary: {
      title: 'Pre-mestruale · Rallenta',
      eat: 'Spuntini sazianti, magnesio, vitamina B6 e idratazione contro il gonfiore.',
      move: 'Camminate, pilates dolce o mobilità riducendo i carichi eccessivi.',
      do: 'Taglia il superfluo, evita il multitasking e cura la decompressione serale.'
    },
    guide: {
      eat: {
        badge: 'Anti-voglie & Sostegno',
        primaryTitle: 'Cosa privilegiare',
        primaryBody:
          'Banane, avocado, ceci, frutta secca, cereali integrali e cioccolato fondente (ricchi di B6 e magnesio) per placare voglie improvvise e sbalzi.',
        extraTitle: 'Contro il gonfiore',
        extraBody: 'Riduci leggermente sale e zuccheri semplici la sera e preferisci tisane drenanti.'
      },
      move: {
        badge: 'Intensità medio-bassa',
        primaryTitle: 'Movimento ideale',
        primaryBody:
          'Passa a ritmi più morbidi: camminate, pilates dolce, mobilità o yoga per sciogliere la zona lombare.',
        extraTitle: 'Senza sensi di colpa',
        extraBody: 'È fisiologico sentire i carichi più pesanti in questi 3–4 giorni.'
      },
      do: {
        badge: 'Protezione & Decompressione',
        primaryTitle: 'Energia mentale',
        primaryBody:
          'Riduci il multitasking: dai priorità all’essenziale e rimanda discussioni delicate se ti senti più sensibile.',
        extraTitle: 'Cura di sé',
        extraBody: 'Crea spazio per decomprimere la sera e dormire bene in vista dell’inizio ciclo.'
      }
    }
  }
};

const SYMPTOM_ADAPTATIONS = {
  Crampi: {
    area: 'move',
    title: 'Adattamento per i crampi',
    body: 'Evita addominali intensi o salti: preferisci mobilità dolce del bacino e applica calore locale.'
  },
  'Mal di testa': {
    area: 'do',
    title: 'Attenzione al mal di testa',
    body: 'Riduci l’esposizione agli schermi, idratati bene con acqua o magnesio e privilegia pause al buio/silenzio.'
  },
  Gonfiore: {
    area: 'eat',
    title: 'Per il gonfiore di oggi',
    body: 'Tisana di finocchio o zenzero, riduci leggermente il sale a cena e bevi a piccoli sorsi durante il pomeriggio.'
  },
  Stanchezza: {
    area: 'move',
    title: 'Adattamento stanchezza',
    body: 'Se le energie calano, riduci l’allenamento a 20–30 minuti di camminata o mobilità invece di forzare.'
  },
  'Sonno disturbato': {
    area: 'do',
    title: 'Supporto al riposo',
    body: 'Stop caffeina dopo le 14:00, cena leggera e 20–30 minuti senza telefono prima di coricarti.'
  },
  'Tensione al seno': {
    area: 'move',
    title: 'Comfort fisico',
    body: 'Scegli attività a basso impatto (senza corsa o salti) e un reggiseno sportivo morbido e sostenitivo.'
  },
  Acne: {
    area: 'eat',
    title: 'Sostegno pelle',
    body: 'Limita picchi glicemici da zuccheri raffinati e aggiungi zinco, omega-3 e verdure verdi.'
  },
  'Dolore lombare': {
    area: 'move',
    title: 'Scarico lombare',
    body: 'Inserisci 10 minuti di allungamento dolce della schiena e glutei ed evita carichi pesanti in flessione.'
  }
};

const MOOD_ADAPTATIONS = {
  Stressata: {
    area: 'do',
    title: 'Per lo stress di oggi',
    body: 'Scegli 1–2 priorità reali e taglia il resto; 5 minuti di respirazione lenta aiutano a scaricare il cortisolo.'
  },
  Ansiosa: {
    area: 'do',
    title: 'Calma mentale',
    body: 'Limita caffeina e notizie rapide; una camminata ritmica all’aperto aiuta a radicare i pensieri.'
  },
  Irritabile: {
    area: 'do',
    title: 'Proteggi i tuoi confini',
    body: 'Concediti micro-pause lontano da stimoli intensi prima di rispondere o prendere decisioni.'
  },
  Giù: {
    area: 'do',
    title: 'Gentilezza con te stessa',
    body: 'Abbassa l’asticella delle aspettative di oggi e cerca luce naturale, calore e una piccola cosa piacevole.'
  },
  Assonnata: {
    area: 'eat',
    title: 'Energia senza crolli',
    body: 'Preferisci spuntini con proteine e grassi buoni invece di soli zuccheri veloci.'
  }
};

/**
 * Returns enriched Eat / Move / Do guidance dynamically adapted to today's symptoms and moods.
 */
export function getPersonalizedTips(subPhase = 'follicular', todaySymptoms = [], todayMoods = []) {
  const base = CYCLE_SYNCING[subPhase] || CYCLE_SYNCING.follicular;
  const eat = { ...base.guide.eat };
  const move = { ...base.guide.move };
  const doGuide = { ...base.guide.do };

  const activeLabels = [...todaySymptoms, ...todayMoods];
  const adaptNotes = [];

  for (const sym of todaySymptoms) {
    const ad = SYMPTOM_ADAPTATIONS[sym];
    if (!ad) continue;
    adaptNotes.push(sym);
    if (ad.area === 'eat') {
      eat.extraTitle = ad.title;
      eat.extraBody = ad.body;
    } else if (ad.area === 'move') {
      move.extraTitle = ad.title;
      move.extraBody = ad.body;
    } else {
      doGuide.extraTitle = ad.title;
      doGuide.extraBody = ad.body;
    }
  }

  for (const mood of todayMoods) {
    const ad = MOOD_ADAPTATIONS[mood];
    if (!ad) continue;
    adaptNotes.push(mood);
    if (ad.area === 'eat') {
      eat.extraTitle = ad.title;
      eat.extraBody = ad.body;
    } else if (ad.area === 'move') {
      move.extraTitle = ad.title;
      move.extraBody = ad.body;
    } else {
      doGuide.extraTitle = ad.title;
      doGuide.extraBody = ad.body;
    }
  }

  const contextNote =
    activeLabels.length > 0
      ? `Oggi hai registrato ${activeLabels.join(', ')}: i suggerimenti qui sotto sono stati calibrati su come ti senti.`
      : `${base.hormones} ${base.energy}.`;

  return {
    base,
    contextNote,
    eat,
    move,
    do: doGuide
  };
}
