export interface LessonSection {
  heading: string;
  paragraphs: string[];
  keyPoints?: string[];
  example?: { title: string; body: string };
}

export interface Lesson {
  slug: string;
  level: "Débutant" | "Intermédiaire" | "Confirmé";
  order: number;
  title: string;
  subtitle: string;
  emoji: string;
  readingMinutes: number;
  intro: string;
  sections: LessonSection[];
  toRemember: string[];
  exercise: { title: string; steps: string[] };
  voiceExtract: string;
  voiceMode?: "slam" | "chant";
}

export const LESSONS: Lesson[] = [
  {
    slug: "fondations-du-slam",
    level: "Débutant",
    order: 1,
    title: "Les fondations du slam",
    subtitle: "Naissance, esprit, différences avec le rap et la poésie",
    emoji: "🕯️",
    readingMinutes: 8,
    intro:
      "Le slam n'est ni du rap, ni de la poésie de bibliothèque. C'est une parole nue posée devant un public, sans musique obligatoire, sans décor, sans filtre. Comprendre son origine et son esprit, c'est déjà commencer à slamer juste.",
    sections: [
      {
        heading: "Une scène née dans un bar",
        paragraphs: [
          "Le slam est né en 1984 à Chicago, dans le bar Get Me High Lounge. Marc Kelly Smith, ouvrier du bâtiment et poète, veut sortir la poésie de son ronron académique. Il ouvre le micro : trois minutes par personne, un jury tiré au hasard dans la salle, des notes de 0 à 10, et surtout, une règle d'or — la parole est libre, mais elle se mérite.",
          "En France, c'est Pilote le Hot qui plante le drapeau en 1998 avec la Ligue Slam de France. Grand Corps Malade populariserait le mot dix ans plus tard, mais le slam n'a jamais été qu'un artiste : c'est une communauté, une scène ouverte, un moment.",
        ],
      },
      {
        heading: "Slam vs rap vs poésie",
        paragraphs: [
          "Le rap s'appuie sur un beat, une prod, un flow calé sur la mesure. Le slam, lui, peut être a cappella : le rythme est intérieur, porté par la voix et la respiration. Cela change tout — tu peux ralentir, suspendre, chuchoter, sans qu'un kick te rappelle à l'ordre.",
          "La poésie écrite se lit dans le silence d'une page. Le slam se donne. Il vit dans l'oreille et dans l'instant. Un texte peut être poétique et pas slamable, et inversement : un bon slam a besoin d'un souffle scénique.",
        ],
        keyPoints: [
          "Rap : beat obligatoire, flow calé sur la mesure",
          "Poésie : destinée à la page, silencieuse",
          "Slam : voix nue ou soutenue, écrite pour être dite",
        ],
      },
      {
        heading: "L'esprit slam",
        paragraphs: [
          "Trois principes fondent la scène slam partout dans le monde : ta parole vaut la mienne, on écoute avant de juger, on respecte le temps des autres (trois minutes, pas quatre). Ces règles simples créent un espace où quelqu'un qui n'a jamais tenu un micro peut monter à côté d'un pro et être entendu de la même manière.",
          "Le slameur ne cherche pas à être meilleur, il cherche à être vrai. La virtuosité arrive après. Beaucoup de textes qui font pleurer une salle sont écrits par des gens qui n'ont jamais publié une ligne ailleurs.",
        ],
        example: {
          title: "Extrait d'un slam de scène ouverte",
          body:
            "Je m'appelle pas encore. J'ai vingt-deux ans, un carnet, une peur. // Je monte sur cette scène parce que dans ma tête, il y a trop de silence. // Et le silence, il pèse plus lourd que trois minutes.",
        },
      },
    ],
    toRemember: [
      "Le slam est né en 1984 à Chicago, importé en France en 1998.",
      "Il peut se faire a cappella — la voix suffit.",
      "Trois minutes maximum, respect de la parole des autres.",
      "L'authenticité passe avant la performance.",
    ],
    exercise: {
      title: "Écris ta première déclaration",
      steps: [
        "En dix lignes maximum, dis qui tu es sans donner ton prénom.",
        "Interdiction d'utiliser les mots « slam », « scène » ou « micro ».",
        "Termine par un vers de six syllabes qui claque.",
      ],
    },
    voiceExtract:
      "[intime] Le slam, [souffle] c'est trois minutes pour dire ce que tu tais depuis trop longtemps. // Pose ta voix. // **Respire.** [souffle long] Et parle.",
  },
  {
    slug: "premier-texte",
    level: "Débutant",
    order: 2,
    title: "Écrire son premier texte",
    subtitle: "Choisir un thème, un angle, un « je » sincère",
    emoji: "✍️",
    readingMinutes: 9,
    intro:
      "La page blanche est une salle vide : impressionnante tant qu'on n'y a rien posé. Ce cours te donne trois méthodes concrètes pour trouver ton sujet, ton angle, et lancer tes premiers vers sans les censurer.",
    sections: [
      {
        heading: "Trouver un thème qui te tient",
        paragraphs: [
          "Un bon thème est un sujet dont tu ne peux pas te taire. Fais un test simple : écris cinq mots au hasard sur une feuille (nuit, mère, béton, promesse, absence). Regarde-les. Un seul va te serrer la gorge. C'est celui-là.",
          "Évite les thèmes trop larges (« la vie », « l'amour ») dès le premier texte. Descends d'un cran : « la vie » devient « la première fois que j'ai vu ma grand-mère pleurer ». Le concret est mille fois plus fort que l'abstrait.",
        ],
        keyPoints: [
          "Un thème = une émotion + un contexte précis",
          "Concret > abstrait : nomme des objets, des lieux, des dates",
          "Si tu peux le dire en une phrase, tu peux le slamer",
        ],
      },
      {
        heading: "Choisir un angle",
        paragraphs: [
          "L'angle, c'est la porte par laquelle tu entres dans le thème. Sur « la solitude », mille angles possibles : la solitude à deux, la solitude d'un père veuf, la solitude d'une prof devant sa classe. Chaque angle donne un texte totalement différent.",
          "Le meilleur angle est souvent le plus personnel. Ce que tu crois banal parce que tu le vis, un autre ne l'a jamais entendu formulé comme ça. C'est là que ta voix devient unique.",
        ],
        example: {
          title: "Un même thème, trois angles",
          body:
            "Thème : l'exil.\n— Angle 1 : la mère restée au pays.\n— Angle 2 : l'odeur du plat qu'on ne cuisine plus.\n— Angle 3 : la langue qu'on perd sans le vouloir.",
        },
      },
      {
        heading: "Le « je » sincère",
        paragraphs: [
          "Le slam est presque toujours écrit à la première personne. Ce « je » n'est pas ton CV — c'est un personnage taillé sur mesure pour dire une vérité. Tu peux inventer, exagérer, condenser plusieurs anecdotes en une. Ce qui compte, c'est que le sentiment soit vrai.",
          "Fuis les postures : le « je » qui donne des leçons ennuie très vite. Préfère le « je » qui doute, qui cherche, qui avoue. Une phrase comme « je ne sais pas si j'ai raison » vaut cent phrases sûres d'elles.",
        ],
      },
      {
        heading: "Le premier jet",
        paragraphs: [
          "Écris tout d'un trait, sans relire. Vingt minutes, chrono. Interdiction de corriger. Si un mot te manque, laisse un trou. Si une rime ne vient pas, écris [rime] et continue. L'important est de tenir le fil.",
          "Ensuite seulement, tu relis à voix haute. À voix haute, c'est non négociable — le slam s'entend, pas se voit. Tout ce qui accroche l'oreille est à retravailler.",
        ],
      },
    ],
    toRemember: [
      "Thème = émotion + contexte précis, jamais abstrait.",
      "L'angle personnel rend le texte universel.",
      "Le « je » qui doute touche plus que celui qui sait.",
      "Premier jet sans se relire, puis lecture à voix haute.",
    ],
    exercise: {
      title: "Vingt minutes chrono",
      steps: [
        "Choisis un objet posé à côté de toi.",
        "Écris un texte qui commence par : « Cet objet a vu… »",
        "Vingt minutes sans lever le stylo. Puis relis à voix haute.",
      ],
    },
    voiceExtract:
      "[tendre] Cet objet a vu ma mère pleurer un dimanche de novembre. // [souffle] Il n'a rien dit. // **Il a juste tenu.** Comme moi.",
  },
  {
    slug: "rimes-et-sonorites",
    level: "Intermédiaire",
    order: 3,
    title: "Rimes et sonorités",
    subtitle: "Riches, suffisantes, croisées, embrassées, internes",
    emoji: "🎼",
    readingMinutes: 10,
    intro:
      "La rime, c'est le clou qui plante un vers dans la mémoire. Bien posée, elle passe inaperçue et fait tout le boulot. Mal posée, elle sent la contrainte à trois mètres.",
    sections: [
      {
        heading: "Les trois qualités de rime",
        paragraphs: [
          "Une rime pauvre ne partage qu'un seul son : « allé » / « été ». Une rime suffisante en partage deux : « nation » / « passion ». Une rime riche en partage trois ou plus : « métro » / « bistro », « fumée » / « allumée ». Plus la rime est riche, plus l'oreille jouit.",
          "En slam, on mélange. Trois rimes riches d'affilée peuvent devenir prévisibles. Une pauvre glissée entre deux riches surprend l'oreille et relance l'attention.",
        ],
        keyPoints: [
          "Pauvre : 1 son commun",
          "Suffisante : 2 sons communs",
          "Riche : 3 sons ou plus",
        ],
      },
      {
        heading: "Schémas de rimes",
        paragraphs: [
          "AABB : rimes plates. Simples, efficaces, un peu comptines. À utiliser sur des passages narratifs.",
          "ABAB : rimes croisées. Créent une tension, une attente. Excellentes pour les couplets qui montent.",
          "ABBA : rimes embrassées. Referment le passage sur lui-même. Bien pour un refrain court.",
          "Aucun schéma n'est obligatoire en slam. Beaucoup de textes forts alternent, cassent, reviennent. Écoute d'abord, compte ensuite.",
        ],
        example: {
          title: "ABAB en action",
          body:
            "J'ai vu la ville s'endormir (A)\nles néons finir leur promesse (B)\nles derniers bus fuir (A)\nen laissant traîner leur tristesse (B)",
        },
      },
      {
        heading: "Rimes internes et allitérations",
        paragraphs: [
          "La rime interne est cachée à l'intérieur du vers : « le béton résonne, la nuit frissonne ». Deux rimes dans un seul souffle, l'oreille est piégée sans s'en rendre compte.",
          "L'allitération répète une consonne : « les serpents sifflent sur nos têtes ». L'assonance répète une voyelle : « je vois l'ombre de mon nom qui tombe ». Ces répétitions sonores créent une texture, une couleur.",
        ],
      },
      {
        heading: "Le piège des rimes faciles",
        paragraphs: [
          "Les rimes en -é, -ir, -tion sont surexploitées. Elles fonctionnent, mais elles fatiguent vite. Force-toi à chercher des rimes moins évidentes : -aille, -ombre, -ouille, -èque. Ton texte sonnera immédiatement plus original.",
          "Attention aux rimes chevilles : ces mots qu'on met juste pour rimer et qui ne veulent rien dire. Si tu peux enlever le mot sans changer le sens, c'est une cheville. Coupe.",
        ],
      },
    ],
    toRemember: [
      "Mélange rimes pauvres, suffisantes et riches.",
      "Le schéma sert le sens, pas l'inverse.",
      "Les rimes internes densifient sans alourdir.",
      "Une rime cheville est toujours à couper.",
    ],
    exercise: {
      title: "Trente rimes en cinq minutes",
      steps: [
        "Choisis un mot : « silence ».",
        "Écris trente rimes en cinq minutes chrono.",
        "Sur ces trente, entoure les cinq plus surprenantes. C'est ta réserve.",
      ],
    },
    voiceExtract:
      "[posé] Le **béton** résonne, la nuit **frissonne**, // [souffle] et moi je pose ma voix comme on pose une couronne // sur la tête de personne.",
  },
  {
    slug: "rythme-et-scansion",
    level: "Intermédiaire",
    order: 4,
    title: "Rythme et scansion",
    subtitle: "Pieds, syllabes, respirations",
    emoji: "🥁",
    readingMinutes: 9,
    intro:
      "Un bon slam a un pouls. Tu peux avoir les plus belles images du monde : si le rythme est plat, la salle décroche. Ce cours te donne les outils pour sentir et compter ton rythme.",
    sections: [
      {
        heading: "Compter les pieds",
        paragraphs: [
          "En français, un pied = une syllabe prononcée. « Je m'appelle Ali » = 4 pieds. En slam, on ne compte pas de manière académique : on écoute. Mais si tu veux poser un couplet régulier, compter aide.",
          "L'alexandrin (12 pieds) est majestueux, un peu solennel. L'octosyllabe (8) est plus vif. Le vers libre alterne. Beaucoup de slams tournent autour de 8 à 12 pieds : ça respire.",
        ],
      },
      {
        heading: "Les temps forts",
        paragraphs: [
          "Dans chaque vers, il y a des mots qui pèsent et d'autres qui glissent. Souligne les mots-clés : ce sont eux qui portent le sens et le rythme. Le reste doit s'effacer entre eux.",
          "Un bon exercice : prends un de tes vers, tape sur la table à chaque syllabe forte. Si tu tapes trop régulièrement, ton vers ronronne. Si tu tapes sans logique, ton vers boite. L'idéal : deux ou trois temps forts par vers, bien répartis.",
        ],
        example: {
          title: "Temps forts marqués en gras",
          body:
            "J'ai **traversé** la nuit sans **chercher** de lumière,\ncar la **lumière** ment quand la **nuit** dit la vérité.",
        },
      },
      {
        heading: "La respiration comme instrument",
        paragraphs: [
          "Ta respiration fait partie du texte. Marque-la dans ton écriture avec des tirets, des points, des retours à la ligne. Une virgule = souffle court. Un point = souffle marqué. Un blanc = suspension.",
          "N'aie pas peur du silence. Trois secondes de silence dans une salle qui écoute, c'est immense. Beaucoup de slameurs débutants parlent trop vite parce qu'ils ont peur du vide. Le vide est ton allié.",
        ],
      },
      {
        heading: "Casser le rythme",
        paragraphs: [
          "Après quatre vers réguliers, un vers court fait l'effet d'une claque. Après un couplet lent, un couplet rapide réveille la salle. La monotonie tue plus que la maladresse.",
          "Écoute des slameurs qui maîtrisent ça : Grand Corps Malade sur « Roméo kiffe Juliette » alterne vers longs et vers courts avec une précision d'horloger.",
        ],
      },
    ],
    toRemember: [
      "Compte les pieds pour poser un rythme régulier.",
      "Deux à trois temps forts par vers, bien placés.",
      "La respiration s'écrit et se joue.",
      "Casse le rythme pour réveiller la salle.",
    ],
    exercise: {
      title: "Réécris à trois vitesses",
      steps: [
        "Prends quatre vers que tu as écrits.",
        "Réécris-les en 6 pieds par vers, puis en 10, puis en 14.",
        "Lis les trois versions à voix haute. Laquelle te tient le mieux ?",
      ],
    },
    voiceExtract:
      "[médium] J'avance. [souffle] Je respire. [plus lent] Je pose. // [silence] // [staccato] Et là — je claque, je monte, je frappe.",
  },
  {
    slug: "figures-de-style",
    level: "Intermédiaire",
    order: 5,
    title: "Figures de style essentielles",
    subtitle: "Métaphore, anaphore, oxymore, hyperbole",
    emoji: "🎨",
    readingMinutes: 10,
    intro:
      "Les figures de style ne sont pas des ornements : ce sont des outils pour faire voir. Voici les quatre que tout slameur doit maîtriser.",
    sections: [
      {
        heading: "La métaphore",
        paragraphs: [
          "La métaphore compare sans dire « comme ». « Ton sourire est un phare » plutôt que « ton sourire est comme un phare ». La comparaison est plus faible, la métaphore plus tranchante.",
          "La métaphore filée reprend l'image sur plusieurs vers : si tu dis « ma ville est un océan », tu peux enchaîner sur les vagues, le sel, les naufragés. L'image tient tout le passage, elle devient un monde.",
        ],
        example: {
          title: "Métaphore filée",
          body:
            "Ma ville est un océan.\nLes voitures y sont des poissons pressés,\nles rues, des courants,\net moi, je nage à contre-marée.",
        },
      },
      {
        heading: "L'anaphore",
        paragraphs: [
          "L'anaphore répète un mot ou une formule en début de vers. « J'ai vu… j'ai vu… j'ai vu… ». Elle crée un effet d'insistance, d'accumulation, de martèlement.",
          "Attention à ne pas en abuser : trois à cinq répétitions, c'est puissant ; dix, ça devient lourd. L'anaphore fonctionne parce qu'on l'attend, puis on la casse.",
        ],
      },
      {
        heading: "L'oxymore",
        paragraphs: [
          "L'oxymore accole deux mots qui se contredisent : « un silence assourdissant », « une obscure clarté ». Il ouvre une brèche : l'oreille comprend qu'il y a plus à dire qu'il n'y paraît.",
          "L'oxymore réussi frappe une seule fois. Enchaîner les oxymores, c'est saouler la salle. Un par texte, bien placé, suffit.",
        ],
      },
      {
        heading: "L'hyperbole",
        paragraphs: [
          "L'hyperbole exagère : « j'ai pleuré tous les océans du monde ». Elle sert quand l'émotion dépasse ce qu'une mesure normale peut dire. Elle est le contraire de la litote (« ce n'est pas mal »).",
          "L'hyperbole passe bien en slam parce que la scène amplifie tout. Mais gardes-en pour les moments-clés : si tout est énorme, plus rien ne l'est.",
        ],
      },
    ],
    toRemember: [
      "Métaphore : dis, ne compare pas.",
      "Anaphore : répète pour marteler, puis casse.",
      "Oxymore : un par texte, à un moment fort.",
      "Hyperbole : à réserver aux pics émotionnels.",
    ],
    exercise: {
      title: "Une image par figure",
      steps: [
        "Choisis un mot : « peur ».",
        "Écris une métaphore, une anaphore de trois vers, un oxymore, une hyperbole autour de ce mot.",
        "Garde les deux meilleures. Elles serviront un futur texte.",
      ],
    },
    voiceExtract:
      "[grave] Ma ville est un océan, // [souffle] et je nage — je nage — je nage // dans **le silence assourdissant** des néons.",
  },
  {
    slug: "refrain-chante",
    level: "Confirmé",
    order: 6,
    title: "Le refrain chanté",
    subtitle: "Mélodie, mémorisation, contraste couplet/refrain",
    emoji: "🎶",
    readingMinutes: 8,
    intro:
      "Le refrain chanté est la signature d'un slam. C'est ce que la salle chante avec toi la troisième fois. Pour qu'il fonctionne, il doit être court, simple, et musicalement contrastant.",
    sections: [
      {
        heading: "La règle des trois",
        paragraphs: [
          "Un refrain efficace tient en 3 à 4 vers, chantés sur la même mélodie qui revient identique entre les couplets. Il doit être mémorisable dès la première écoute. Si tu dois le lire pour t'en souvenir, il est trop long.",
          "Les mots du refrain sont simples. Pas d'images obscures, pas de vocabulaire rare. Le refrain n'est pas là pour être compris, il est là pour être ressenti.",
        ],
      },
      {
        heading: "Contraster couplet et refrain",
        paragraphs: [
          "Si tes couplets sont parlés et rapides, ton refrain doit être chanté et posé. Le contraste crée l'effet. Un refrain qui a le même rythme que les couplets se noie dedans.",
          "Change aussi la tessiture : si tes couplets sont dans le grave, monte ton refrain d'une tierce. La salle sent la respiration, même sans savoir pourquoi.",
        ],
        example: {
          title: "Refrain simple et fort",
          body:
            "♪ Reste, reste, reste encore\n♪ Le monde peut attendre dehors\n♪ Reste, reste, reste encore",
        },
      },
      {
        heading: "La mélodie",
        paragraphs: [
          "Tu n'as pas besoin d'être chanteur pour poser une mélodie. Trois notes suffisent souvent. Fredonne ton refrain sans les paroles jusqu'à ce qu'une ligne s'installe. Ce sera ta mélodie.",
          "Enregistre-la vocalement dès qu'elle vient — la mémoire mélodique est courte. Beaucoup de refrains sont perdus parce qu'on ne les a pas notés à temps.",
        ],
      },
    ],
    toRemember: [
      "3 à 4 vers, jamais plus.",
      "Mots simples, image simple, émotion directe.",
      "Contraster rythme et tessiture avec les couplets.",
      "Enregistrer la mélodie dès qu'elle arrive.",
    ],
    exercise: {
      title: "Fabrique ton refrain",
      steps: [
        "Trouve un couplet déjà écrit.",
        "Résume-le en une phrase de dix mots max.",
        "Répète cette phrase trois fois avec de légères variations, sur trois notes.",
      ],
    },
    voiceExtract:
      "**Refrain (chanté) :** [mélodie douce]\n♪ Reste, reste, reste encore\n♪ Le monde peut attendre dehors\n♪ Reste, reste, reste encore",
    voiceMode: "chant",
  },
  {
    slug: "poser-sa-voix",
    level: "Confirmé",
    order: 7,
    title: "Poser sa voix",
    subtitle: "Diction, débit, silences, émotions",
    emoji: "🎙️",
    readingMinutes: 9,
    intro:
      "Un même texte peut ennuyer ou bouleverser une salle selon la voix qui le porte. Poser sa voix, c'est apprendre à ne plus se cacher derrière ses mots.",
    sections: [
      {
        heading: "La diction",
        paragraphs: [
          "Articule les finales. En français, on avale souvent la fin des mots : « j'suis all'à Paris ». Sur scène, redonne-leur leur place. « Je suis allé à Paris » claque cent fois mieux.",
          "Fais des exercices d'articulation avant chaque scène : « les chaussettes de l'archiduchesse », classique et efficace. Deux minutes suffisent à réveiller la bouche.",
        ],
      },
      {
        heading: "Le débit",
        paragraphs: [
          "Un débit trop rapide est un signe de stress. La salle ne suit pas, et toi tu te perds. Force-toi à ralentir de 20 % ce qui te paraît normal. Tu penseras que c'est lent, ce sera juste.",
          "Varie ton débit à l'intérieur du texte. Un couplet posé, un pont rapide, un refrain suspendu. La variation garde la salle en éveil.",
        ],
      },
      {
        heading: "Le silence",
        paragraphs: [
          "Le silence est la respiration du slam. Deux secondes de silence après un vers fort, et la salle est à toi. Beaucoup de débutants ont peur du silence et parlent par-dessus. Fais l'inverse : laisse la phrase tomber, compte deux, repars.",
          "Le silence marche parce que la salle attend. Pas de silence sans phrase forte avant : sinon c'est juste un blanc gênant.",
        ],
        example: {
          title: "Marquer le silence dans ton texte",
          body:
            "Elle est partie un mardi. // [silence] // Depuis, tous les mardis me ressemblent.",
        },
      },
      {
        heading: "Les émotions",
        paragraphs: [
          "Un slam n'a pas une émotion, il en a plusieurs. Un texte sur la perte peut commencer tendre, monter en colère, redescendre en acceptation. Ton corps et ta voix doivent suivre.",
          "Ne joue pas l'émotion : convoque-la. Repense à la situation qui a provoqué le texte, laisse le sentiment revenir. Le public sentira la différence entre un slameur qui mime et un slameur qui vit.",
        ],
      },
    ],
    toRemember: [
      "Articule les finales.",
      "Ralentis de 20 %.",
      "Deux secondes de silence après un vers fort.",
      "Convoque l'émotion, ne la mime pas.",
    ],
    exercise: {
      title: "Enregistre, écoute, réécris",
      steps: [
        "Enregistre un de tes textes sans travailler la voix.",
        "Écoute-le sans le lire.",
        "Note trois moments où tu perds l'attention. Réécris-les.",
      ],
    },
    voiceExtract:
      "[intime] Elle est partie un mardi. // [silence] // [grave] Depuis, tous les mardis me ressemblent.",
  },
  {
    slug: "monter-sur-scene",
    level: "Confirmé",
    order: 8,
    title: "Monter sur scène",
    subtitle: "Trac, regard, micro, connexion public",
    emoji: "🎤",
    readingMinutes: 8,
    intro:
      "Écrire un slam, c'est la moitié du chemin. Le porter en scène, c'est l'autre moitié. Voici les gestes concrets qui distinguent un slameur préparé d'un slameur débordé.",
    sections: [
      {
        heading: "Gérer le trac",
        paragraphs: [
          "Le trac ne disparaît jamais complètement — même les pros l'ont. Ce qui change, c'est la façon de l'accueillir. Trois respirations profondes, ventrales, juste avant de monter. Inspire quatre secondes, bloque quatre, expire six. Ton rythme cardiaque redescend.",
          "Le trac vient d'un excès d'attention sur soi. Renverse-le : au lieu de penser « je vais me planter », pense « je vais leur donner quelque chose ». Le trac se transforme en générosité.",
        ],
      },
      {
        heading: "Le regard",
        paragraphs: [
          "Regarde la salle, pas tes pieds. Si tu ne peux pas fixer quelqu'un, fixe un point au fond, entre deux têtes : personne ne verra que tu ne regardes personne.",
          "Varie le regard : côté cour, côté jardin, fond de salle. Ne fixe pas la même personne pendant trois minutes — c'est gênant pour toi et pour elle.",
        ],
      },
      {
        heading: "Le micro",
        paragraphs: [
          "Tiens le micro à deux ou trois centimètres de la bouche, jamais collé. Trop près, ça sature. Trop loin, on te perd. Fais un test son avant si tu le peux.",
          "Éloigne le micro sur les phrases fortes, rapproche-le sur les phrases intimes. C'est un outil dynamique, pas un objet passif.",
        ],
      },
      {
        heading: "Se connecter au public",
        paragraphs: [
          "Une salle sent en trois secondes si tu es là pour elle ou pour toi. Souris avant de commencer. Dis bonsoir. Cette humanité crée un contrat : « je vais vous donner quelque chose, écoutez-moi ».",
          "Après ton texte, ne t'enfuis pas. Laisse trois secondes, remercie, sors calmement. Le silence final est aussi important que le texte.",
        ],
        example: {
          title: "Rituel d'avant-scène",
          body:
            "1. Trois respirations ventrales.\n2. Un verre d'eau, petites gorgées.\n3. Répétition mentale du premier vers.\n4. Sourire, monter, saluer.",
        },
      },
    ],
    toRemember: [
      "Respiration ventrale 4-4-6 pour dompter le trac.",
      "Regard varié, jamais fixe.",
      "Micro à 2-3 cm, jamais collé.",
      "Trois secondes de silence avant de sortir.",
    ],
    exercise: {
      title: "Passe filmé",
      steps: [
        "Filme-toi en train de dire un de tes textes en pied.",
        "Regarde la vidéo sans le son. Observe ton corps.",
        "Regarde-la sans l'image. Écoute ta voix. Note trois choses à améliorer.",
      ],
    },
    voiceExtract:
      "[solennel] Bonsoir. [souffle long] Je m'appelle personne. // [tendre] Et j'ai trois minutes pour vous dire // **qui je suis vraiment.**",
  },
  {
    slug: "chant-poser-le-souffle",
    level: "Débutant",
    order: 9,
    title: "Chanteur — poser le souffle",
    subtitle: "Appui abdominal, colonne d'air, justesse de départ",
    emoji: "🫁",
    readingMinutes: 8,
    intro:
      "Un refrain chanté ne tient pas sur la gorge : il tient sur l'air. Avant la mélodie, avant le texte, il y a une colonne d'air stable que tu apprends à doser. Cette leçon te donne les appuis physiques du chant, ceux qui transforment un refrain fragile en refrain qui porte jusqu'au fond de la salle.",
    sections: [
      {
        heading: "La respiration costo-abdominale",
        paragraphs: [
          "Le chanteur ne gonfle pas la poitrine : il élargit le bas des côtes et laisse le ventre s'ouvrir. Les épaules restent basses, immobiles. C'est la seule respiration qui permet de tenir une phrase longue sans trembler.",
          "Pose une main sur le ventre, l'autre sur les côtes flottantes. Inspire par le nez en trois temps : seules tes mains doivent bouger, vers l'extérieur. Expire sur un « ssss » régulier, le plus longtemps possible, sans laisser le son faiblir.",
        ],
        keyPoints: [
          "Épaules basses, nuque longue, mâchoire relâchée.",
          "Inspiration silencieuse : un bruit d'aspiration = gorge serrée.",
          "L'expiration se pilote par le ventre, jamais par la gorge.",
        ],
        example: {
          title: "Le « ssss » chronométré",
          body:
            "Semaine 1 : tenir 15 secondes.\nSemaine 2 : 25 secondes.\nSemaine 3 : 35 secondes, débit parfaitement régulier.",
        },
      },
      {
        heading: "L'appui : soutenir sans pousser",
        paragraphs: [
          "L'appui, c'est la résistance douce des abdominaux qui freine l'air au lieu de le lâcher d'un coup. Sans appui, la note part trop fort puis s'écroule. Avec appui, elle reste égale du début à la fin.",
          "Pousser plus fort ne rend pas la voix plus belle : ça la rend criée. La puissance vient de la stabilité de l'air et de la résonance, pas de la force musculaire de la gorge.",
        ],
        keyPoints: [
          "Note égale = air égal.",
          "Si tu forces, tu perds le vibrato naturel.",
          "Toute douleur de gorge est un signal d'erreur technique.",
        ],
      },
      {
        heading: "Attaquer juste",
        paragraphs: [
          "La première note du refrain décide de tout. Entends-la mentalement avant de l'émettre : le corps préparera automatiquement la bonne tension des cordes vocales.",
          "Attaque « douce » : l'air part une fraction de seconde avant le son. Cela évite le coup de glotte, agressif pour la voix et désagréable à l'oreille.",
        ],
        keyPoints: [
          "Pré-entendre la note avant de la chanter.",
          "Air d'abord, son ensuite.",
          "Un refrain démarré faux ne se rattrape jamais complètement.",
        ],
      },
    ],
    toRemember: [
      "Le chant repose sur l'air, pas sur la gorge.",
      "Côtes et ventre s'ouvrent ; épaules immobiles.",
      "Appui = freiner l'air, pas le pousser.",
      "Pré-entends la première note du refrain.",
    ],
    exercise: {
      title: "Cinq minutes de colonne d'air",
      steps: [
        "Deux minutes de « ssss » chronométré, en cherchant la régularité avant la durée.",
        "Chante la voyelle « ou » sur une seule note pendant 8 secondes, cinq fois, sans variation de volume.",
        "Reprends le refrain de ton texte en respirant uniquement aux endroits que tu as notés à l'avance.",
      ],
    },
    voiceExtract:
      "♪ [tendre] Laisse l'air porter ta voix // ♪ jusqu'au dernier rang de la salle ♪",
    voiceMode: "chant",
  },
  {
    slug: "chant-melodie-et-justesse",
    level: "Intermédiaire",
    order: 10,
    title: "Chanteur — mélodie et justesse",
    subtitle: "Trouver sa tessiture, construire une ligne mémorable, rester juste",
    emoji: "🎼",
    readingMinutes: 9,
    intro:
      "Un refrain se retient en une écoute quand sa mélodie est simple, bien placée dans ta voix, et chantée juste. Cette leçon te fait choisir ta tonalité, dessiner une ligne mélodique efficace et corriger la justesse par l'oreille.",
    sections: [
      {
        heading: "Connaître sa tessiture",
        paragraphs: [
          "Ta tessiture est la zone où ta voix sonne pleine sans effort. Descends puis monte par demi-tons jusqu'à sentir la gêne : garde les notes confortables, oublie les extrêmes pour un refrain que tu répéteras dix fois par concert.",
          "Écrire un refrain trop haut est l'erreur la plus fréquente : au studio ça passe, en scène après deux textes, ça casse. Compose une tierce en dessous de ta limite.",
        ],
        keyPoints: [
          "Refrain = zone confortable, jamais la note limite.",
          "Le point culminant se place sur le mot le plus important.",
          "Transposer n'est pas tricher : c'est du métier.",
        ],
        example: {
          title: "Cartographie en trois minutes",
          body:
            "Note la plus grave confortable : ____\nNote la plus aiguë confortable : ____\nZone de refrain = du milieu jusqu'à une tierce sous l'aigu.",
        },
      },
      {
        heading: "Une ligne mélodique qui se retient",
        paragraphs: [
          "Les refrains mémorables tiennent en quatre à six notes différentes, avec un motif rythmique qui revient. La répétition est ton alliée : le cerveau retient ce qu'il reconnaît.",
          "Construis un contour : montée sur la question, sommet au milieu, descente apaisée sur la fin. Ce dessin donne au refrain une sensation d'histoire complète en huit secondes.",
        ],
        keyPoints: [
          "Peu de notes, un motif répété.",
          "Un seul sommet mélodique par refrain.",
          "La dernière note revient sur la fondamentale : sensation de repos.",
        ],
      },
      {
        heading: "Travailler la justesse",
        paragraphs: [
          "La justesse s'entraîne par l'écoute, pas par la volonté. Chante avec une note de référence tenue (bourdon) et cherche le moment où ta voix « fusionne » avec elle : plus aucun battement dans l'oreille.",
          "Enregistre-toi systématiquement. Ce que tu crois juste sur le moment est souvent légèrement bas en fin de phrase, quand l'air manque — d'où l'importance de la leçon précédente.",
        ],
        keyPoints: [
          "Bourdon + voix = l'outil de justesse le plus efficace.",
          "Le manque d'air fait chanter bas.",
          "Enregistre, écoute, corrige un seul point à la fois.",
        ],
      },
    ],
    toRemember: [
      "Compose ton refrain une tierce sous ta limite aiguë.",
      "Quatre à six notes, un motif répété, un seul sommet.",
      "La justesse se travaille sur un bourdon.",
      "Fin de phrase basse = problème de souffle.",
    ],
    exercise: {
      title: "Refrain en trois versions",
      steps: [
        "Chante ton refrain dans sa tonalité actuelle et enregistre-le.",
        "Transpose-le un ton plus bas, puis un ton plus haut, et enregistre les deux.",
        "Réécoute les trois : garde celle où ta voix reste pleine sans effort, même à la dixième reprise.",
      ],
    },
    voiceExtract:
      "♪ [lumineux] Quatre notes suffisent // ♪ pour qu'une salle entière chante avec toi ♪",
    voiceMode: "chant",
  },
  {
    slug: "chant-interpretation-scene",
    level: "Confirmé",
    order: 11,
    title: "Chanteur — interprétation et scène",
    subtitle: "Alterner slam parlé et refrain chanté, timbre, micro, émotion",
    emoji: "🎙️",
    readingMinutes: 9,
    intro:
      "Sur VerSlam, la forme reine est couplet parlé / refrain chanté. Tout l'art consiste à passer de l'un à l'autre sans casser l'émotion, et à faire chanter la salle sans jamais crier.",
    sections: [
      {
        heading: "La bascule couplet → refrain",
        paragraphs: [
          "Prépare la bascule dès les deux derniers vers du couplet : ralentis légèrement, baisse l'intensité, prends ton air. Le silence d'une demi-seconde avant le refrain vaut mieux qu'un enchaînement précipité.",
          "À la sortie du refrain, ne retombe pas brutalement dans le parlé : garde une ou deux syllabes portées, puis reviens au timbre parlé. La transition doit s'entendre comme un fondu, pas comme une coupure.",
        ],
        keyPoints: [
          "Ralentir avant le refrain, respirer, attaquer juste.",
          "Un demi-silence structure mieux qu'un enchaînement rapide.",
          "Sortie de refrain en fondu, jamais en rupture sèche.",
        ],
        example: {
          title: "Notation de bascule",
          body:
            "…et je n'ai plus rien à perdre. [souffle]\n♪ Refrain chanté ♪\n[reprise parlée, voix basse] Alors j'ai marché.",
        },
      },
      {
        heading: "Timbre et couleurs",
        paragraphs: [
          "Une même mélodie change totalement selon la couleur : voix de poitrine pour l'ancrage, voix mixte pour l'élan, voix de tête pour la fragilité. Choisis une couleur par refrain et tiens-la.",
          "Le souffle audible, les fins de note laissées vibrer, un léger craquement volontaire : ces imperfections choisies rendent l'interprétation humaine. Le refrain parfaitement lisse est le plus vite oublié.",
        ],
        keyPoints: [
          "Une couleur assumée par refrain.",
          "Voix mixte = passage sans cassure entre grave et aigu.",
          "L'imperfection choisie touche plus que la perfection lisse.",
        ],
      },
      {
        heading: "Micro, salle et public",
        paragraphs: [
          "En parlé, le micro est à 2-3 cm ; en chanté fort, éloigne-le à 10-15 cm pour éviter la saturation, et rapproche-le sur les passages murmurés. Ce jeu de distance est ta vraie table de mixage.",
          "Pour faire chanter la salle : chante le refrain une fois seul, une deuxième fois en tendant le micro, la troisième en le laissant partir. Trois répétitions suffisent pour qu'un public l'ait appris.",
        ],
        keyPoints: [
          "Distance micro = volume et intimité.",
          "Trois répétitions pour apprendre un refrain à une salle.",
          "Regarde la salle sur le refrain, pas tes pieds.",
        ],
      },
    ],
    toRemember: [
      "Prépare la bascule couplet/refrain deux vers à l'avance.",
      "Une couleur vocale assumée par refrain.",
      "Gère le volume par la distance micro, pas par la gorge.",
      "Trois passages du refrain pour embarquer le public.",
    ],
    exercise: {
      title: "Passage scénique complet",
      steps: [
        "Écris un couplet parlé de 8 vers et un refrain chanté de 4 vers.",
        "Enregistre l'enchaînement complet couplet → refrain → couplet, micro à distance variable.",
        "Réécoute et note : la bascule s'entend-elle comme un fondu ? Le refrain reste-t-il juste à la troisième reprise ?",
      ],
    },
    voiceExtract:
      "[grave] J'ai marché longtemps sans savoir où. [souffle] // ♪ [ample] Et la ville m'a répondu en chantant ♪",
    voiceMode: "chant",
  },
];

export function getLessonBySlug(slug: string): Lesson | undefined {
  return LESSONS.find((l) => l.slug === slug);
}