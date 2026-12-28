import type Owner from '@ember/owner';
import Service from '@ember/service';
import type {
  ModelContext,
  ModelContextTool,
  ModelContextToolCall,
  ModelContextToolResult,
} from '#types/model-context.ts';

declare global {
  interface Document {
    modelContext: ModelContext;
  }
}

/**
 * Manages registration, discovery, and sequential execution of WebMCP tools,
 * falling back to a `document.modelContext` polyfill when native browser support is unavailable.
 */
export default class WebMcpService extends Service {
  static #polyfillOwner: WebMcpService | null = null;
  readonly #tools = new Map<string, ModelContextTool>();
  readonly #isNativeSupported: boolean;
  #executionQueue: Promise<unknown> = Promise.resolve();

  /**
   * Initializes the service and installs a `document.modelContext` polyfill
   * when native browser support is unavailable.
   *
   * @param owner - The Ember application owner instance.
   */
  constructor(owner: Owner) {
    super(owner);

    const hasDocument = typeof globalThis.document !== 'undefined';
    const hasModelContext =
      hasDocument && 'modelContext' in globalThis.document;

    this.#isNativeSupported =
      hasModelContext && WebMcpService.#polyfillOwner === null;

    if (hasDocument && !hasModelContext) {
      const polyfill: ModelContext = {
        registerTool: this.registerTool,
        unregisterTool: this.unregisterTool,
        provideContext: this.provideContext,
        getTools: this.getTools,
      };

      Object.defineProperty(globalThis.document, 'modelContext', {
        value: polyfill,
        writable: false,
        configurable: true,
      });
      WebMcpService.#polyfillOwner = this;
    }
  }

  /**
   * Cleans up registered tools and removes the polyfill (if installed by this instance)
   * when the service is destroyed.
   */
  willDestroy(): void {
    super.willDestroy();

    for (const name of this.#tools.keys()) {
      this.unregisterTool(name);
    }

    if (WebMcpService.#polyfillOwner === this) {
      delete (globalThis.document as { modelContext?: ModelContext })
        .modelContext;
      WebMcpService.#polyfillOwner = null;
    }
  }

  /**
   * Registers a tool in the local registry and forwards it to the native
   * `document.modelContext` API when supported.
   *
   * @param tool - The tool definition to register.
   */
  registerTool = (tool: ModelContextTool): void => {
    if (this.#tools.has(tool.name)) {
      console.warn(`[WMCP] Tool already registered: ${tool.name}`);
      return;
    }

    this.#tools.set(tool.name, tool);

    if (this.#isNativeSupported) {
      try {
        globalThis.document.modelContext.registerTool(tool);
      } catch (error) {
        console.error('[WMCP] Error in native registerTool:', error);
      }
    }
  };

  /**
   * Unregisters a tool by name from the local registry and from the native
   * `document.modelContext` API when supported.
   *
   * @param name - The unique name of the tool to remove.
   */
  unregisterTool = (name: ModelContextTool['name']): void => {
    if (!this.#tools.delete(name)) {
      return;
    }

    if (this.#isNativeSupported) {
      try {
        globalThis.document.modelContext.unregisterTool(name);
      } catch (error) {
        console.error('[WMCP] Error in native unregisterTool:', error);
      }
    }
  };

  /**
   * Replaces the entire set of registered tools with a new list.
   *
   * @param options - Options object containing the new list of tools.
   * @param options.tools - The tools that will replace the current context.
   */
  provideContext = ({ tools }: { tools: Array<ModelContextTool> }): void => {
    for (const name of this.#tools.keys()) {
      this.unregisterTool(name);
    }

    for (const tool of tools) {
      this.registerTool(tool);
    }
  };

  /**
   * Retrieves a registered tool by its unique name.
   *
   * @param options - Lookup options.
   * @param options.name - The name of the tool to retrieve.
   * @returns The matching tool, or `undefined` if not found.
   */
  getTool({
    name,
  }: {
    name: ModelContextTool['name'];
  }): ModelContextTool | undefined {
    return this.#tools.get(name);
  }

  /**
   * Returns all currently registered tools.
   *
   * @returns An array of all registered tool definitions.
   */
  getTools = (): Array<ModelContextTool> => Array.from(this.#tools.values());

  /**
   * Executes a registered tool sequentially through an internal promise queue.
   * If the tool does not exist, resolves with an error result instead of throwing.
   *
   * @param options - Execution arguments.
   * @param options.name - The name of the tool to execute.
   * @param options.args - The input arguments passed to the tool's `execute` handler.
   * @returns A promise resolving to the tool execution result.
   */
  executeTool = ({
    name,
    args,
  }: ModelContextToolCall): Promise<ModelContextToolResult> => {
    const execution = this.#executionQueue.then(
      async (): Promise<ModelContextToolResult> => {
        const tool = this.#tools.get(name);

        if (!tool) {
          return {
            data: '',
            description: 'ERROR: Tool not found',
            stopPlanning: true,
            isError: true,
          };
        }

        return tool.execute(args);
      },
    );

    // Keep the queue alive even if a tool throws an error.
    this.#executionQueue = execution.catch(() => {});

    return execution;
  };
}

declare module '@ember/service' {
  interface Registry {
    'webmcp-service': WebMcpService;
  }
}
