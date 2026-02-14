import * as assert from 'assert';
import * as vscode from 'vscode';

suite('Extension Test Suite', () => {
  test('Extension should be present', () => {
    assert.ok(vscode.extensions.getExtension('your-publisher-name.code-observatory'));
  });

  test('Extension should activate', async () => {
    const extension = vscode.extensions.getExtension('your-publisher-name.code-observatory');
    assert.ok(extension);
    await extension?.activate();
    assert.strictEqual(extension?.isActive, true);
  });
});
