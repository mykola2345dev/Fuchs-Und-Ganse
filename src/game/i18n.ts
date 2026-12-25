import { Difficulty, Language, WinReason } from './types';

export interface Translations {
  title: string;
  subtitle: string;
  geeseTurn: string;
  foxTurn: string;
  aiThinking: string;
  chainJumpPrompt: string;
  endTurn: string;
  capturedLabel: string;
  remainingLabel: string;
  movesLabel: string;
  undo: string;
  restart: string;
  rules: string;
  setup: string;
  mute: string;
  unmute: string;
  close: string;
  gameMode: string;
  vsAi: string;
  passAndPlay: string;
  playAs: string;
  geese: string;
  fox: string;
  difficulty: string;
  difficulties: Record<Difficulty, string>;
  boardSetup: string;
  geese13: string;
  geese17: string;
  firstMove: string;
  geeseFirst: string;
  foxFirst: string;
  applyRestart: string;
  howToPlayTitle: string;
  howToPlaySubtitle: string;
  rulesBullets: [string, string, string, string];
  victoryFox: string;
  victoryGeese: string;
  winReasons: Record<WinReason, string>;
  playAgain: string;
  undoLastMove: string;
  capturedTrayTitle: string;
  noCapturesYet: string;
  backRowHint: string;
  selectGooseHint: string;
  selectFoxTargetHint: string;
}

export const TRANSLATIONS: Record<Language, Translations> = {
  en: {
    title: 'Fuchs und Gänse',
    subtitle: 'Traditional Medieval Fox & Geese',
    geeseTurn: "Geese's Turn",
    foxTurn: "Fox's Turn",
    aiThinking: 'Thinking…',
    chainJumpPrompt: 'Another capture is available — jump again or end your turn.',
    endTurn: 'End Turn',
    capturedLabel: 'Captured',
    remainingLabel: 'Remaining',
    movesLabel: 'Moves',
    undo: 'Undo',
    restart: 'Restart',
    rules: 'Rules',
    setup: 'Setup',
    mute: 'Mute sound',
    unmute: 'Unmute sound',
    close: 'Close',
    gameMode: 'Game Mode',
    vsAi: '1P vs AI',
    passAndPlay: '2P Local',
    playAs: 'Play As',
    geese: 'Geese',
    fox: 'Fox',
    difficulty: 'AI Difficulty',
    difficulties: {
      easy: 'Easy',
      medium: 'Medium',
      hard: 'Hard',
    },
    boardSetup: 'Geese Setup',
    geese13: '13 Geese',
    geese17: '17 Geese',
    firstMove: 'First Turn',
    geeseFirst: 'Geese',
    foxFirst: 'Fox',
    applyRestart: 'Start New Match',
    howToPlayTitle: 'How to Play',
    howToPlaySubtitle: 'Classic Medieval Rules of Fuchs und Gänse',
    rulesBullets: [
      'Geese move 1 step forward (downward) or sideways along a brass inlay line to an adjacent empty socket. Geese may never move backward and cannot jump.',
      'The Fox moves 1 step in any connected direction (including diagonally or backward), or captures a Goose by jumping straight over it into an empty socket beyond.',
      'After capturing a Goose, the Fox may continue chaining additional jumps in the same turn, or click "End Turn" to stop early.',
      'Geese win by trapping the Fox with zero legal moves. The Fox wins by capturing enough Geese so fewer than 4 remain, or by breaking through to the top back row.',
    ],
    victoryFox: 'The Fox Wins',
    victoryGeese: 'The Geese Win',
    winReasons: {
      fox_trapped: 'The Fox has been completely surrounded with no legal moves left.',
      too_few_geese: 'Fewer than 4 Geese remain — the flock can no longer trap the Fox.',
      fox_breakthrough: 'The Fox slipped past the flock and reached the top back row.',
      geese_immobilized: 'No Goose has a legal move remaining on the board.',
    },
    playAgain: 'Play Again',
    undoLastMove: 'Undo Last Move',
    capturedTrayTitle: 'Captured Geese',
    noCapturesYet: 'None captured yet',
    backRowHint: 'Fox Breakthrough Row',
    selectGooseHint: 'Select a Goose to advance or shift sideways.',
    selectFoxTargetHint: 'Move 1 step or leap over an adjacent Goose.',
  },
  de: {
    title: 'Fuchs und Gänse',
    subtitle: 'Traditionelles mittelalterliches Brettspiel',
    geeseTurn: 'Gänse am Zug',
    foxTurn: 'Fuchs am Zug',
    aiThinking: 'Überlegt…',
    chainJumpPrompt: 'Weiterer Sprung möglich — schlagen oder Zug beenden.',
    endTurn: 'Zug beenden',
    capturedLabel: 'Gefangen',
    remainingLabel: 'Verbleibend',
    movesLabel: 'Züge',
    undo: 'Zurück',
    restart: 'Neu',
    rules: 'Regeln',
    setup: 'Spiel',
    mute: 'Ton aus',
    unmute: 'Ton an',
    close: 'Schließen',
    gameMode: 'Spielmodus',
    vsAi: '1S gegen KI',
    passAndPlay: '2 Spieler',
    playAs: 'Spielen als',
    geese: 'Gänse',
    fox: 'Fuchs',
    difficulty: 'KI-Stärke',
    difficulties: {
      easy: 'Leicht',
      medium: 'Mittel',
      hard: 'Schwer',
    },
    boardSetup: 'Aufstellung',
    geese13: '13 Gänse',
    geese17: '17 Gänse',
    firstMove: 'Erster Zug',
    geeseFirst: 'Gänse',
    foxFirst: 'Fuchs',
    applyRestart: 'Neues Spiel starten',
    howToPlayTitle: 'Spielregeln',
    howToPlaySubtitle: 'Klassische Regeln für Fuchs und Gänse',
    rulesBullets: [
      'Gänse ziehen 1 Feld entlang einer Linie vorwärts (nach unten) oder seitwärts auf ein freies Feld. Sie dürfen weder rückwärts ziehen noch überspringen.',
      'Der Fuchs zieht 1 Feld in jede verbundene Richtung (auch diagonal und rückwärts) oder fängt eine Gans durch gerades Überspringen auf das freie Feld dahinter.',
      'Nach einem Fang darf der Fuchs im selben Zug weitere Gänse in Folge überspringen — oder den Zug mit „Zug beenden“ abschließen.',
      'Die Gänse gewinnen, wenn der Fuchs vollständig eingekreist ist. Der Fuchs gewinnt bei weniger als 4 verbleibenden Gänsen oder sobald er die oberste Grundreihe erreicht.',
    ],
    victoryFox: 'Der Fuchs gewinnt',
    victoryGeese: 'Die Gänse gewinnen',
    winReasons: {
      fox_trapped: 'Der Fuchs wurde vollständig eingekreist und hat keinen legalen Zug mehr.',
      too_few_geese: 'Weniger als 4 Gänse übrig — der Fuchs kann nicht mehr eingekreist werden.',
      fox_breakthrough: 'Der Fuchs hat die Gänse durchbrochen und die oberste Reihe erreicht.',
      geese_immobilized: 'Keine Gans hat mehr einen legalen Zug frei.',
    },
    playAgain: 'Nochmal spielen',
    undoLastMove: 'Letzten Zug zurück',
    capturedTrayTitle: 'Gefangene Gänse',
    noCapturesYet: 'Noch keine gefangen',
    backRowHint: 'Durchbruch-Reihe des Fuchses',
    selectGooseHint: 'Wähle eine Gans zum Vorrücken oder Seitwärtsziehen.',
    selectFoxTargetHint: 'Ziehe 1 Feld oder überspringe eine benachbarte Gans.',
  },
};
