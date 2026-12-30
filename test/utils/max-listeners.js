import assert from 'node:assert/strict';
import {EventEmitter} from 'node:events';
import test from 'node:test';
import {incrementMaxListeners} from '../../lib/utils/max-listeners.js';

// eslint-disable-next-line unicorn/prefer-event-target
const createEmitter = () => new EventEmitter();

test('incrementMaxListeners restores maxListeners on abort', () => {
	const emitter = createEmitter();
	emitter.setMaxListeners(10);
	const controller = new AbortController();

	incrementMaxListeners(emitter, 5, controller.signal);
	assert.equal(emitter.getMaxListeners(), 15);

	controller.abort();
	assert.equal(emitter.getMaxListeners(), 10);
});

test('incrementMaxListeners skips incrementing when maxListeners is 0 or Infinity', () => {
	for (const initial of [0, Infinity]) {
		const emitter = createEmitter();
		emitter.setMaxListeners(initial);
		const controller = new AbortController();

		incrementMaxListeners(emitter, 5, controller.signal);
		assert.equal(emitter.getMaxListeners(), initial);

		controller.abort();
		assert.equal(emitter.getMaxListeners(), initial);
	}
});

test('incrementMaxListeners leaves maxListeners unchanged on abort when set to 0 or Infinity before abort', () => {
	for (const updated of [0, Infinity]) {
		const emitter = createEmitter();
		emitter.setMaxListeners(10);
		const controller = new AbortController();

		incrementMaxListeners(emitter, 5, controller.signal);
		emitter.setMaxListeners(updated);

		controller.abort();
		assert.equal(emitter.getMaxListeners(), updated);
	}
});

test('incrementMaxListeners leaves maxListeners unchanged on abort when lowered to or below increment', () => {
	for (const updated of [2, 5]) {
		const emitter = createEmitter();
		emitter.setMaxListeners(10);
		const controller = new AbortController();

		incrementMaxListeners(emitter, 5, controller.signal);
		emitter.setMaxListeners(updated);

		controller.abort();
		assert.equal(emitter.getMaxListeners(), updated);
	}
});

test('incrementMaxListeners restores overlapping increments correctly', () => {
	const emitter = createEmitter();
	emitter.setMaxListeners(10);
	const controllerA = new AbortController();
	const controllerB = new AbortController();

	incrementMaxListeners(emitter, 5, controllerA.signal);
	incrementMaxListeners(emitter, 3, controllerB.signal);
	assert.equal(emitter.getMaxListeners(), 18);

	controllerA.abort();
	assert.equal(emitter.getMaxListeners(), 13);

	controllerB.abort();
	assert.equal(emitter.getMaxListeners(), 10);
});
