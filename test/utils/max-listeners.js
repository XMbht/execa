import assert from 'node:assert/strict';
import {EventEmitter} from 'node:events';
import test from 'node:test';
import {incrementMaxListeners} from '../../lib/utils/max-listeners.js';

// eslint-disable-next-line unicorn/prefer-event-target
const createEmitter = () => new EventEmitter();

test('increments and restores maxListeners on abort', () => {
	const emitter = createEmitter();
	const controller = new AbortController();
	assert.equal(emitter.getMaxListeners(), 10);

	incrementMaxListeners(emitter, 5, controller.signal);
	assert.equal(emitter.getMaxListeners(), 15);

	controller.abort();
	assert.equal(emitter.getMaxListeners(), 10);
});

test('handles overlapping increments and out-of-order aborts', () => {
	const emitter = createEmitter();
	const firstController = new AbortController();
	const secondController = new AbortController();

	incrementMaxListeners(emitter, 5, firstController.signal);
	incrementMaxListeners(emitter, 3, secondController.signal);
	assert.equal(emitter.getMaxListeners(), 18);

	secondController.abort();
	assert.equal(emitter.getMaxListeners(), 15);

	firstController.abort();
	assert.equal(emitter.getMaxListeners(), 10);
});

const testUnchangedInitialLimit = initialLimit => {
	const emitter = createEmitter();
	emitter.setMaxListeners(initialLimit);
	const controller = new AbortController();

	incrementMaxListeners(emitter, 5, controller.signal);
	assert.equal(emitter.getMaxListeners(), initialLimit);

	controller.abort();
	assert.equal(emitter.getMaxListeners(), initialLimit);
};

test('leaves initial maxListeners 0 unchanged', () => {
	testUnchangedInitialLimit(0);
});

test('leaves initial maxListeners Infinity unchanged', () => {
	testUnchangedInitialLimit(Infinity);
});

test('does not throw and preserves 0 when maxListeners is set to 0 before abort', () => {
	const emitter = createEmitter();
	const controller = new AbortController();
	incrementMaxListeners(emitter, 5, controller.signal);

	emitter.setMaxListeners(0);
	assert.doesNotThrow(() => {
		controller.abort();
	});
	assert.equal(emitter.getMaxListeners(), 0);
});

test('does not throw and preserves Infinity when maxListeners is set to Infinity before abort', () => {
	const emitter = createEmitter();
	const controller = new AbortController();
	incrementMaxListeners(emitter, 5, controller.signal);

	emitter.setMaxListeners(Infinity);
	assert.doesNotThrow(() => {
		controller.abort();
	});
	assert.equal(emitter.getMaxListeners(), Infinity);
});

test('does not throw and clamps to 1 when maxListeners is lowered below increment before abort', () => {
	const emitter = createEmitter();
	const controller = new AbortController();
	incrementMaxListeners(emitter, 5, controller.signal);

	emitter.setMaxListeners(2);
	assert.doesNotThrow(() => {
		controller.abort();
	});
	assert.equal(emitter.getMaxListeners(), 1);
});

test('clamps to 1 instead of 0 when maxListeners is lowered equal to increment before abort', () => {
	const emitter = createEmitter();
	const controller = new AbortController();
	incrementMaxListeners(emitter, 5, controller.signal);

	emitter.setMaxListeners(5);
	assert.doesNotThrow(() => {
		controller.abort();
	});
	assert.equal(emitter.getMaxListeners(), 1);
});
