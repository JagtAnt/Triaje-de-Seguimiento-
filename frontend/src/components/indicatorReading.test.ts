import test from 'node:test';
import assert from 'node:assert/strict';
import {
  contextSwitchesHint,
  readDispersion,
  readFocus,
  readResolved,
  readStalled,
} from './indicatorReading';

test('readDispersion: 0–2 bien, 3–5 atento, más de 5 revisar; sin datos es neutral', () => {
  assert.equal(readDispersion(0, false).tone, 'good');
  assert.equal(readDispersion(2, false).tone, 'good');
  assert.equal(readDispersion(3, false).tone, 'watch');
  assert.equal(readDispersion(5, false).tone, 'watch');
  assert.equal(readDispersion(22, false).tone, 'alert');
  assert.equal(readDispersion(22, false).toneLabel, 'Revisar');
  assert.equal(readDispersion(1, false).text, '1 vez saltaste entre más de 3 casos en 20 min. Lo ideal: 0–2.');
  const none = readDispersion(0, true);
  assert.equal(none.tone, 'neutral');
  assert.equal(none.toneLabel, '');
});

test('readStalled: cero es bien, cualquier estancado pide revisar, con singular y plural', () => {
  assert.equal(readStalled(0, 20).tone, 'good');
  assert.equal(readStalled(1, 20).text, '1 caso lleva más de 20 min sin avance.');
  assert.equal(readStalled(2, 30).text, '2 casos llevan más de 30 min sin avance.');
  assert.equal(readStalled(2, 30).tone, 'alert');
});

test('readFocus y readResolved: frases en voz activa', () => {
  assert.equal(readFocus(0, 0, true).tone, 'neutral');
  assert.equal(readFocus(0, 0, false).tone, 'watch');
  assert.equal(readFocus(4, 9, false).text, '9 tareas hechas en 4 rachas sin cambiar de caso.');
  assert.equal(readFocus(1, 2, false).text, '2 tareas hechas en 1 racha sin cambiar de caso.');
  assert.equal(readResolved(0).text, 'Aún no cierras ningún caso.');
  assert.equal(readResolved(1).text, '1 caso cerrado en total.');
});

test('contextSwitchesHint aclara la diferencia con la dispersión', () => {
  assert.equal(contextSwitchesHint(0), 'Hoy no pasaste de un caso a otro.');
  assert.match(contextSwitchesHint(35), /^35 veces pasaste de un caso a otro hoy\. La dispersión solo cuenta/);
});
