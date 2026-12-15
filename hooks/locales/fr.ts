import type { Messages } from './index'

export const fr: Messages = {
  enable: 'Activer la voix',
  disable: 'Désactiver la voix',
  play: 'Lire le dernier message',
  stop: 'Arrêter la lecture',
  enableAuto: 'Faire parler toutes les sessions',
  disableAuto: 'Ne faire parler que les sessions choisies',
  openSettings: voice => (voice ? `Réglages de la voix (${voice})` : 'Choisir une voix'),
  chooseVoice: 'Choisir une voix',

  settings: 'Réglages de la voix',
  voice: 'Voix',
  language: 'Langue',
  accent: language => `accent : ${language}`,
  size: megabytes => `${megabytes} Mo`,
  license: license => {
    if (license === null) {
      return 'licence non précisée'
    }

    return license.includes('NC') ? `${license}, non commercial` : license
  },
  voiceInUse: name => `${name}, voix actuelle : réécouter`,
  useVoice: name => `Utiliser ${name}`,
  downloadVoice: (name, megabytes) =>
    `Télécharger ${name}${megabytes ? ` (${megabytes} Mo)` : ''} et l'utiliser`,
  showAllVoices: count => `Afficher d'autres voix, avec un accent (${count})`,
  stillInUse: (language, voice) =>
    `Les réponses restent lues en ${language} par ${voice}, tant que tu n'as pas téléchargé de voix ici.`,
  firstVoice: megabytes =>
    `Choisis une voix pour la télécharger${megabytes ? ` (${megabytes} Mo)` : ''}. Elle fonctionne ensuite hors ligne.`,
  downloading: name => `Téléchargement de ${name}`,
  received: (megabytes, total) =>
    total ? `${Math.min(megabytes, total)} sur ${total} Mo` : `${megabytes} Mo`,
  downloadFailed: name => `${name} n'a pas pu être téléchargée`,
  cancel: 'Annuler',
  retry: 'Réessayer',
  dismiss: 'Fermer',

  reading: 'Lecture',
  autoSetting: 'Lire les réponses de toutes les sessions',
  cutByPrompt: "Arrêter la lecture quand j'envoie un message",
  extent: 'Lire automatiquement',
  extentFull: 'Toute la réponse',
  extentOpening: 'Son premier paragraphe',
  volume: 'Volume',
  licenseNotice:
    'Les voix ne font pas partie de ce mod : chacune est téléchargée chez son auteur et garde sa propre licence.',
  modelLicense: 'Modèle : Pocket TTS, CC BY 4.0',
  addLanguage: 'Ajouter une langue',

  commandDescription: 'Lire les réponses à voix haute : on, off, play, stop, auto ou settings',
  commandHelp: command => `Commandes : /${command} on, off, play, stop, auto, settings.`,
  status: (isEnabled, voice, isAuto) =>
    `Voix ${isEnabled ? 'activée' : 'désactivée'} ici, ${voice}, auto ${isAuto ? 'activé' : 'désactivé'}.`,

  nothingToRead: 'Aucun message à lire',
  engineFailed: reason => `La commande vocale a échoué (${reason})`,
  windowUnknown: reason => `Session affichée inconnue, rien n'est lu (${reason})`,
  trackingStopped: reason => `La lecture n'est plus suivie (${reason})`,
}
