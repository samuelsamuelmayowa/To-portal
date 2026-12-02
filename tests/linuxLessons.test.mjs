import test from 'node:test';
import assert from 'node:assert/strict';
import { execute } from '../src/lib/linuxEngine.mjs';
import { lessons, prepareLesson, explainResult } from '../src/lib/linuxLessons.mjs';

for (const lesson of lessons) {
  test(`${lesson.title}: independent setup and all teaching checkpoints`, () => {
    let state = prepareLesson(lesson);
    for (const step of lesson.steps) {
      assert.equal(step.check(state, { output: '', state }), false, `Checkpoint must need learner action: ${step.task}`);
      const result = execute(state, step.command);
      assert.equal(step.check(result.state, result), true, `${step.task}: ${result.output}`);
      assert.ok(explainResult(state, result, step.command).trim());
      state = result.state;
    }
  });
}
test('Lessons isolate environments and expose expected failures', () => {
  const files = lessons.find(item => item.id === 'files');
  const first = prepareLesson(files), second = prepareLesson(files);
  const changed = execute(first, files.steps[0].command);
  assert.ok(changed.state.fs['/home/student/practice/hello.txt']);
  assert.equal(second.fs['/home/student/practice/hello.txt'], undefined);
  const permissions = lessons.find(item => item.id === 'permissions');
  const denied = execute(prepareLesson(permissions), permissions.steps[1].command);
  assert.equal(denied.error, true);
  assert.equal(permissions.steps[1].check(denied.state, denied), true);
  const services = lessons.find(item => item.id === 'services');
  assert.equal(execute(prepareLesson(services), services.steps[0].command).error, true);
});
test('Feedback explains actual changes and gives useful recovery guidance', () => {
  const before = prepareLesson(lessons[0]);
  const created = execute(before, 'mkdir demo');
  assert.match(explainResult(before, created, 'mkdir demo'), /Created directory \/home\/student\/demo/);
  const missing = execute(before, 'cat missing.txt');
  assert.match(explainResult(before, missing, 'cat missing.txt'), /pwd/);
  const inspected = execute(before, 'pwd');
  assert.match(explainResult(before, inspected, 'pwd'), /without changing/);
});
test('Metadata is visible for an unreadable file while its contents stay protected', () => {
  const state = prepareLesson(lessons.find(item => item.id === 'permissions'));
  const listing = execute(state, 'ls -l /tmp/team/report.txt');
  assert.equal(listing.error, undefined);
  assert.match(listing.output, /-rw-------.*root tolab/);
  assert.equal(execute(state, 'cat /tmp/team/report.txt').error, true);
});
