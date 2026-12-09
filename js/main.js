import { GameEngine } from './engine.js';

document.addEventListener('DOMContentLoaded', () => {
  const game = new GameEngine();
  game.start();
});