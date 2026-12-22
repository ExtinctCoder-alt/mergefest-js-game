import { timeText } from '../game/game.js';
import { t } from '../i18n/t.js';
import en, { calendarWords } from '../i18n/en.js';

export function formatResult(date, { day, score }, crossings, translate, formatTime) {
  const meals = crossings.map(({ place, time }) => translate({ id: 'meal.' + place }) + ' ' + formatTime(time));
  return translate({
    id: 'dailyResult', date, day, score: score.toLocaleString('en-US'),
    meals: meals.join('\n') || translate({ id: 'noCrossings' }),
  });
}

export function resultText(date, state, crossings) {
  Object.assign(en, calendarWords);
  return formatResult(date, state, crossings, t, timeText);
}
