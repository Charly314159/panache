// Commentaires du jeu : piquants, sans jamais répéter la même phrase deux fois de suite. Affichage seulement, aucune règle ici.
(() => {
  const M = {
    head: ['Une tête de moins', 'Coupe au carré', 'Il en fallait une, pourtant', 'Le chapeau est à vendre', 'Ça allège', 'Perdre la tête, étape 1', 'Elle ne servait pas beaucoup', 'Coiffeur radical', 'Décapitation offerte'],
    half: ['Deux pour le prix d’un', 'En kit', 'Moitié-moitié', 'Format voyage', 'À suivre… plus bas', 'Le haut salue le bas', 'Séparation à l’amiable', 'Existe aussi en entier'],
    arm: ['Un coup de main ?', 'Applaudir sera compliqué', 'Bras d’honneur, sans le bras', 'Manchot, option gratuite', 'Il traînait, ce bras', 'Rends-lui sa main'],
    leg: ['Ça ne tient pas debout', 'À cloche-pied !', 'Une chaussure à donner', 'Pied à terre, l’autre aussi', 'Raccourci par le bas', 'Les jambes, c’est surfait'],
    stab: ['Courant d’air', 'Aération gratuite', 'Trou de mémoire', 'Bien vu, la garde. Non.', 'Brochette, à point', 'C’était l’organe utile', 'Ça va piquer un peu', 'Livraison en main propre', 'L’acier, riche en fer'],
    empale: ['Empalement en libre-service', 'La lame ne bougeait même pas', 'Elle était pourtant visible', 'Un beau coup. De l’autre.', 'Personne n’a rien fait', 'Foncer, ce grand classique', 'Pointu au bout. Noté ?', 'Brochette volontaire', 'L’autre n’a même pas transpiré'],
    trou: ['Le sol, c’était à côté', 'La gravité, encore elle', 'Le vide mène au score', 'Un trou bat un génie', 'Regarder en bas, une idée', 'Bon débarras', 'Sortie côté jardin', 'Le vide dit merci'],
    jet: ['Reçu par la poste', 'Colis bien arrivé', 'Attrape !', 'Les mains, c’était pour ça', 'Livraison express', 'Le ciel lui tombe dessus'],
    fleche: ['Vous avez un message', 'Pelote d’épingles', 'Même pas eu à se lever', 'Acupuncture ratée', 'Dans le mille, hélas', 'Esquiver était gratuit'],
    lameP: ['Pile à l’heure', 'Le piège n’avait qu’un métier', 'Défaite contre un meuble', 'Il prévenait, pourtant'], marteau: ['Aplati', 'Crêpe maison', 'Moins haut, plus large', 'Le marteau avait raison'],
    dos: ['Dans le dos, comme en famille', 'L’honneur était en congé', 'Derrière toi. Trop tard.', 'Les yeux dans le dos, ça manque', 'Lâche, mais efficace'],
    spec: ['C’était beau. Pas pour tous.', 'Tout ça pour ça', 'Légèrement excessif', 'On ne recollera pas', 'Prévoir une serpillière', 'Spectacle compris'],
    finish: ['Il ne bougeait déjà plus', 'Par pure politesse', 'Service après-vente', 'Juste pour être sûr', 'C’était nécessaire ?', 'Travail soigné', 'La famille appréciera'],
    encore: ['Encore ? Vraiment ?', 'Même mort, même talent', 'Une méthode, sans doute', 'On prend un abonnement ?', 'Apprendre, c’est pour les autres', 'Au moins, c’est constant'],
    pique: ['Aïe', 'Ça pique, hein', 'Mauvaise idée', 'Recule, génie', 'C’est une épée, oui'],
    porte: ['Fermé. Frappe !', 'Une porte, ça se cogne', 'Toc toc ? Avec la lame !', 'Frappe avant d’entrer'],
    // Charly : dans l'attente, quand il tue, quand il meurt
    nerfs: ['C’est une dinguerie !', 'My dream!', 'C’est une dinguerie !', 'My dream!', 'Oh la dinguerie', 'Allez allez allez !', 'On y va ? On y va ?', 'J’ai pas que ça à faire', 'Café. Maintenant.', 'Je suis très calme.', 'Bon. Alors ? ALORS ?', 'Touche pas à ma banane'],
    nerfsT: ['C’est une dinguerie !', 'My dream!', 'Dinguerie totale !', 'Trop lent !', 'Next!', 'J’ai déjà fini, moi', 'Même pas transpiré'],
    nerfsM: ['Not my dream…', 'Dinguerie, mais pas la bonne', 'Pas la banane !', 'Mes baskets !', 'J’étais pas prêt', 'On la refait !'],
    pare: ['Paré !', 'Non.', 'Bien tenté', 'Refusé', 'Raté, suivant'], parfait: ['Parfait !', 'Insolent !', 'Sans regarder', 'Presque vexant'],
    pousse: ['Déséquilibré !', 'Les bras en mousse', 'Mange tes légumes', 'Musculation conseillée'],
    premier: ['Premier sang', 'Ça commence fort', 'Déjà ?', 'Même pas eu le temps'],
    casse: ['Retour sur terre', 'Fin de la légende', 'C’était trop beau', 'On redescend'], sauve: ['Sauvé de justesse !', 'Si près, si bête', 'La porte était là', 'Presque ! Donc non.'],
    serie: [['Triplé !', 'Et de trois', 'Ça s’enchaîne'], ['Carnage !', 'Il y a quelqu’un en face ?', 'Un entraînement, donc'], ['Inarrêtable !', 'Ça devient gênant', 'Arrêtez le massacre'], ['Légendaire !', 'Appelez un prêtre', 'C’est du harcèlement', 'Rangez les enfants']]
  };
  const FIN = {
    zero: ['Aucune élimination. Un pacifisme remarquable.', 'Zéro touche : l’épée est restée neuve, elle peut être rendue.'],
    trous: ['Le vide remercie {p} pour sa fidélité.', 'Principal adversaire de {p} : le sol, surtout quand il n’y en a pas.'],
    pieges: ['{p} a testé tous les pièges. Ils fonctionnent.', 'Les pièges demandent à revoir {p} très vite.'],
    empale: ['{p} et les objets pointus : une histoire d’amour.', 'Rappel pour {p} : le bout pointu se tient, il ne se rejoint pas.'],
    serre: ['Ça s’est joué à rien. Ce sera long à digérer pour {p}.', 'Si près du but… Personne ne s’en souviendra.'],
    large: ['{p} était là aussi, paraît-il.', 'Un duel ? Une démonstration, plutôt.', 'Les corbeaux recommandent {p}.'],
    autre: ['{p} a perdu, mais avec beaucoup de sang.', 'Il reste à {p} une belle carrière dans la poterie.', '{p} a tout donné, surtout des litres.', '{p} accuse la manette. La manette se tait.', 'Selon les experts, {p} aurait dû esquiver.']
  };
  const vus = {}, prend = (k, L) => { let i; do i = Math.random() * L.length | 0; while (L.length > 1 && (vus[k] || []).includes(i)); (vus[k] = vus[k] || []).push(i); if (vus[k].length > L.length >> 1) vus[k].shift(); return L[i]; };
  let der = [null, null], nb = [0, 0], emp = [0, 0];
  const Mots = {
    M, FIN,
    neuf() { der = [null, null]; nb = [0, 0]; emp = [0, 0]; },
    dit: k => prend(k, M[k]),
    serie: n => { const i = Math.min(3, n - 3); return prend('serie' + i, M.serie[i]) + (n > 6 ? ` ×${n}` : ''); },
    // Une mort : la cause la plus parlante d'abord ; trois fois la même bêtise d'affilée, on le fait remarquer
    mort(d) {
      const k = d.how === 'piege' ? (d.pg === 'lame' ? 'lameP' : 'marteau') : d.how === 'finish' || d.how === 'spec' || d.how === 'trou' || d.how === 'empale' ? d.how : d.dos ? 'dos' : M[d.how] ? d.how : M[d.cut] ? d.cut : 'stab', v = d.i;
      nb[v] = der[v] === k ? nb[v] + 1 : 1; der[v] = k; if (k === 'empale') emp[v]++;
      return nb[v] >= 3 && Math.random() < 0.6 ? Mots.dit('encore') : Mots.dit(k);
    },
    // Fin de partie : une pique pour le perdant, choisie d'après ce qu'il a fait
    fin(nom, p, s) { const k = !s.tues ? 'zero' : s.chutes >= 3 ? 'trous' : s.pieges >= 3 ? 'pieges' : emp[p] >= 3 ? 'empale' : s.subis - s.tues >= 6 ? 'large' : Math.abs(s.subis - s.tues) <= 1 ? 'serre' : 'autre'; return prend('f' + k, FIN[k]).replace('{p}', nom); }
  };
  if (typeof module !== 'undefined') module.exports = Mots; else window.Mots = Mots;
})();
