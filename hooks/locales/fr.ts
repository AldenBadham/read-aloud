import type { Messages } from './index'

export const fr: Messages = {
  enable: 'Activer la voix',
  disable: 'Désactiver la voix',
  play: 'Lire le dernier message',
  stop: 'Arrêter la lecture',
  enableAuto: 'Faire parler toutes les sessions',
  disableAuto: 'Ne faire parler que les sessions choisies',

  commandDescription: 'Lire les réponses à voix haute : on, off, play, stop, auto ou une voix',
  commandHelp: (command, voices) =>
    `Commandes : /${command} on, off, play, stop, auto, ${voices}.`,
  status: (isEnabled, voice, isAuto) =>
    `Voix ${isEnabled ? 'activée' : 'désactivée'} ici, ${voice}, auto ${isAuto ? 'activé' : 'désactivé'}.`,

  nothingToRead: 'Aucun message à lire',
  engineFailed: reason => `La commande vocale a échoué (${reason})`,
  windowUnknown: reason => `Session affichée inconnue, rien n'est lu (${reason})`,
  trackingStopped: reason => `La lecture n'est plus suivie (${reason})`,
}
