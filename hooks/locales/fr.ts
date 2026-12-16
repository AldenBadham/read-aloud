import type { Messages } from './index'

export const fr: Messages = {
  enable: 'Activer la voix',
  disable: 'Désactiver la voix',
  play: 'Lire le dernier message',
  stop: 'Arrêter la lecture',
  enableAuto: 'Activer la voix par défaut dans toutes les sessions',
  disableAuto: 'Ne plus activer la voix par défaut',
  openSettings: (voice, download) => {
    if (download) {
      return `Réglages de la voix, téléchargement de ${download.name}`
    }

    return voice ? `Réglages de la voix (${voice})` : 'Choisir une voix'
  },
  percent: percent => (percent === null ? '…' : `${percent} %`),
  chooseVoice: 'Choisir une voix',

  settings: 'Réglages de la voix',
  language: 'Langue',
  noVoice: 'Aucune voix',
  native: 'voix native',
  hear: name => `Écouter ${name}`,
  hearShort: 'Écouter',
  changeVoice: 'Changer de voix',
  back: 'Retour',
  onThisComputer: 'Sur cet ordinateur',
  toDownload: 'À télécharger',
  inUse: 'utilisée',
  use: 'Utiliser',
  download: 'Télécharger',
  accent: language => `accent : ${language}`,
  size: megabytes => `${megabytes} Mo`,
  license: license => {
    if (license === null) {
      return 'licence non précisée'
    }

    return license.includes('NC') ? `${license}, non commercial` : license
  },
  useVoice: name => `Utiliser ${name}`,
  downloadVoice: (name, megabytes, license) =>
    `Télécharger ${name}${megabytes ? `, ${megabytes} Mo` : ''}, ${license}`,
  licenseUnknown:
    "Son auteur n'indique aucune licence. Vérifie sa source avant tout usage autre que personnel.",
  licenseNonCommercial: 'Cette voix est réservée à un usage non commercial.',
  confirmDownload: megabytes => (megabytes ? `Télécharger (${megabytes} Mo)` : 'Télécharger'),
  showAllVoices: count => `Afficher les ${count} autres`,
  stillInUse: (language, voice) =>
    `Les réponses restent lues en ${language} par ${voice}, tant que tu n'as pas téléchargé de voix ici.`,
  firstVoice: megabytes =>
    `Choisis une voix pour la télécharger${megabytes ? ` (${megabytes} Mo)` : ''}. Elle fonctionne ensuite hors ligne, et s'active ici.`,
  downloading: name => `Téléchargement de ${name}`,
  received: (megabytes, total) =>
    total ? `${Math.min(megabytes, total)} sur ${total} Mo` : `${megabytes} Mo`,
  downloadFailed: name => `Échec du téléchargement de ${name}`,
  voiceReady: name => `Voix installée : ${name}`,
  interrupted: 'Le téléchargement a été interrompu.',
  checkConnection: 'Vérifie ta connexion, puis réessaie.',
  cancel: 'Annuler',
  retry: 'Réessayer',
  dismiss: 'Fermer',

  on: 'activé',
  off: 'désactivé',
  sessionSetting: 'Lire cette session',
  autoSetting: 'Lire toutes les sessions par défaut',
  autoNotice: "Seule la session affichée à l'écran est lue.",
  cutByPrompt: "Couper quand j'envoie un message",
  extent: 'Partie à lire',
  extents: { full: 'Tout', opening: 'Début' },
  chosen: 'choisi',
  volume: 'Volume',
  licenseNotice:
    'Les voix ne font pas partie de ce mod : chacune est téléchargée chez son auteur et garde sa propre licence.',
  licenses: 'Licences',
  addLanguage: 'Ajouter une langue',

  commandDescription: 'Lire les réponses à voix haute : on, off, play, stop, auto ou settings',
  commandHelp: command => `Commandes : /${command} on, off, play, stop, auto, settings.`,
  status: (isEnabled, voice, isAuto) =>
    `Voix ${isEnabled ? 'activée' : 'désactivée'} ici, ${voice}, auto ${isAuto ? 'activé' : 'désactivé'}.`,

  nothingToRead: 'Aucun message à lire',
  engineFailed: reason => `La voix est indisponible (${reason})`,
  windowUnknown: reason => `Session affichée inconnue, rien n'est lu (${reason})`,
  trackingStopped: reason => `La lecture n'est plus suivie (${reason})`,
}
