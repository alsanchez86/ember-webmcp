import { destroy } from '@ember/destroyable';
import { settled } from '@ember/test-helpers';
import { setupTest } from 'ember-qunit';
import { module, test } from 'qunit';
import type { ModelContext } from '#types/model-context.ts';
import { createMockTool } from '#tests/utils/create-mock-tool.ts';

/**
 * Defines a configurable native `document.modelContext` mock on `globalThis.document`.
 *
 * @param modelContext - The mock implementation to expose as the native API.
 */
function setNativeModelContext(modelContext: ModelContext): void {
  Object.defineProperty(globalThis.document, 'modelContext', {
    value: modelContext,
    writable: true,
    configurable: true,
  });
}

/**
 * Removes the `modelContext` property from `globalThis.document` if it is present.
 * Used during test setup and teardown to prevent state leakage across tests.
 */
function removeDocumentModelContext(): void {
  if ('modelContext' in globalThis.document) {
    delete (globalThis.document as { modelContext?: ModelContext }).modelContext;
  }
}

module('Unit | Service | webmcp-service', function (hooks) {
  setupTest(hooks);

  let originalDescriptor: PropertyDescriptor | undefined;

  hooks.beforeEach(function () {
    originalDescriptor = Object.getOwnPropertyDescriptor(globalThis.document, 'modelContext');
    removeDocumentModelContext();
  });

  hooks.afterEach(function () {
    if (originalDescriptor) {
      Object.defineProperty(globalThis.document, 'modelContext', originalDescriptor);
    } else {
      removeDocumentModelContext();
    }
  });

  test(`
    01 - GIVEN a browser without native document.modelContext
    WHEN the WebMcpService is instantiated and later destroyed
    THEN it installs the polyfill on document and cleans it up upon destruction
  `, async function (assert) {
    const webmcpService = this.owner.lookup('service:webmcp-service');

    assert.deepEqual(
      globalThis.document.modelContext,
      {
        registerTool: webmcpService.registerTool,
        unregisterTool: webmcpService.unregisterTool,
        provideContext: webmcpService.provideContext,
        getTools: webmcpService.getTools,
      },
      'Polyfill is installed on document with all service methods bound'
    );

    destroy(webmcpService);
    await settled();

    assert.false(
      'modelContext' in globalThis.document,
      'document.modelContext polyfill is deleted when the owning service is destroyed'
    );
  });

  test(`
    02 - GIVEN an active WebMcpService instance
    WHEN registering, querying, and unregistering tools
    THEN the local registry updates accurately and prevents duplicate tool names
  `, function (assert) {
    const webmcpService = this.owner.lookup('service:webmcp-service');
    const firstTool = createMockTool({ name: 'search-docs' });
    const duplicateTool = createMockTool({
      name: 'search-docs',
      description: 'Duplicate tool',
    });

    webmcpService.registerTool(firstTool);
    webmcpService.registerTool(duplicateTool);

    assert.deepEqual(
      webmcpService.getTools(),
      [firstTool],
      'Only the original tool is stored when registering a duplicate name'
    );
    assert.strictEqual(
      webmcpService.getTool({ name: 'search-docs' }),
      firstTool,
      'getTool retrieves the registered tool by name'
    );

    webmcpService.unregisterTool('non-existent-tool');

    assert.deepEqual(webmcpService.getTools(), [firstTool], 'Unregistering an unknown tool name is a safe no-op');

    webmcpService.unregisterTool('search-docs');

    assert.strictEqual(
      webmcpService.getTool({ name: 'search-docs' }),
      undefined,
      'getTool returns undefined after the tool is unregistered'
    );
    assert.deepEqual(webmcpService.getTools(), [], 'Registry is empty after removing the tool');
  });

  test(`
    03 - GIVEN a WebMcpService with existing registered tools
    WHEN provideContext is invoked with a new list of tools
    THEN all previous tools are removed and replaced with the new set
  `, function (assert) {
    const webmcpService = this.owner.lookup('service:webmcp-service');
    const nextToolA = createMockTool({ name: 'next-tool-a' });
    const nextToolB = createMockTool({ name: 'next-tool-b' });

    webmcpService.registerTool(createMockTool({ name: 'legacy-tool' }));
    webmcpService.provideContext({ tools: [nextToolA, nextToolB] });

    assert.deepEqual(
      webmcpService.getTools(),
      [nextToolA, nextToolB],
      'Previous tools are replaced with the new context tools in order'
    );
  });

  test(`
    04 - GIVEN a browser with native document.modelContext support
    WHEN registering, unregistering, and destroying the service
    THEN calls are forwarded to the native API without deleting native document.modelContext
  `, async function (assert) {
    const registeredInNative: string[] = [];
    const unregisteredInNative: string[] = [];

    const nativeMock: ModelContext = {
      registerTool: (tool) => {
        registeredInNative.push(tool.name);
      },
      unregisterTool: (name) => {
        unregisteredInNative.push(name);
      },
      provideContext: () => {},
      getTools: () => [],
    };

    setNativeModelContext(nativeMock);

    const webmcpService = this.owner.lookup('service:webmcp-service');

    webmcpService.registerTool(createMockTool({ name: 'native-tool' }));
    webmcpService.unregisterTool('native-tool');
    webmcpService.registerTool(createMockTool({ name: 'cleanup-tool' }));

    destroy(webmcpService);
    await settled();

    assert.deepEqual(
      registeredInNative,
      ['native-tool', 'cleanup-tool'],
      'registerTool forwards registrations to native document.modelContext'
    );
    assert.deepEqual(
      unregisteredInNative,
      ['native-tool', 'cleanup-tool'],
      'unregisterTool and willDestroy forward removals to native document.modelContext'
    );
    assert.strictEqual(
      globalThis.document.modelContext,
      nativeMock,
      'Native document.modelContext is preserved after service destruction'
    );
  });

  test(`
    05 - GIVEN a native document.modelContext that throws errors
    WHEN registerTool and unregisterTool are called
    THEN errors are caught without crashing the service and the local registry stays consistent
  `, function (assert) {
    setNativeModelContext({
      registerTool: () => {
        throw new Error('Native register failure');
      },
      unregisterTool: () => {
        throw new Error('Native unregister failure');
      },
      provideContext: () => {},
      getTools: () => [],
    });

    const webmcpService = this.owner.lookup('service:webmcp-service');
    const tool = createMockTool({ name: 'faulty-native-tool' });

    webmcpService.registerTool(tool);

    assert.strictEqual(
      webmcpService.getTool({ name: 'faulty-native-tool' }),
      tool,
      'Tool remains registered in local map even if native registration throws'
    );

    webmcpService.unregisterTool('faulty-native-tool');

    assert.strictEqual(
      webmcpService.getTool({ name: 'faulty-native-tool' }),
      undefined,
      'Tool is removed from local map even if native unregistration throws'
    );
  });

  test(`
    06 - GIVEN an unregistered tool name
    WHEN executeTool is invoked
    THEN it resolves with a structured error result instead of rejecting
  `, async function (assert) {
    const webmcpService = this.owner.lookup('service:webmcp-service');
    const result = await webmcpService.executeTool({
      name: 'missing-tool',
      args: {},
    });

    assert.deepEqual(
      result,
      {
        data: '',
        description: 'ERROR: Tool not found',
        stopPlanning: true,
        isError: true,
      },
      'Returns expected fallback error payload when tool is missing'
    );
  });

  test(`
    07 - GIVEN multiple asynchronous tools including one that rejects
    WHEN executeTool is called concurrently multiple times
    THEN executions run strictly sequentially and the queue survives errors
  `, async function (assert) {
    let releaseFirstTool!: () => void;
    const webmcpService = this.owner.lookup('service:webmcp-service');
    const timeline: string[] = [];
    const firstToolGate = new Promise<void>((resolve) => {
      releaseFirstTool = resolve;
    });

    webmcpService.provideContext({
      tools: [
        createMockTool({
          name: 'slow-tool',
          execute: async (args) => {
            timeline.push('slow:start');
            await firstToolGate;
            timeline.push('slow:end');

            return {
              data: JSON.stringify(args),
              description: 'Slow tool finished',
              stopPlanning: false,
              isError: false,
            };
          },
        }),
        createMockTool({
          name: 'failing-tool',
          execute: () => {
            timeline.push('failing:throw');
            throw new Error('Execution explosion');
          },
        }),
        createMockTool({
          name: 'recovery-tool',
          execute: () => {
            timeline.push('recovery:run');

            return {
              data: 'recovered',
              description: 'Queue recovered',
              stopPlanning: false,
              isError: false,
            };
          },
        }),
      ],
    });

    const firstPromise = webmcpService.executeTool({ name: 'slow-tool', args: { step: 1 } });
    const secondPromise = webmcpService.executeTool({ name: 'failing-tool', args: {} });
    const thirdPromise = webmcpService.executeTool({ name: 'recovery-tool', args: {} });

    // Yield one microtask so the first queued tool enters execution before assertions.
    await Promise.resolve();

    assert.deepEqual(timeline, ['slow:start'], 'Subsequent tools wait in queue while the first tool is pending');

    releaseFirstTool();

    const firstResult = await firstPromise;

    assert.strictEqual(firstResult.data, '{"step":1}', 'First tool receives its arguments and resolves');
    await assert.rejects(secondPromise, /Execution explosion/, 'Failing tool rejects its own returned promise');

    const thirdResult = await thirdPromise;

    assert.strictEqual(thirdResult.data, 'recovered', 'Queue stays alive after a rejection and executes the next tool');
    assert.deepEqual(
      timeline,
      ['slow:start', 'slow:end', 'failing:throw', 'recovery:run'],
      'All tool executions occurred in strict sequential order'
    );
  });
});
