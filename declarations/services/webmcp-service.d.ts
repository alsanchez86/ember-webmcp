import type Owner from '@ember/owner';
import Service from '@ember/service';
import type { ModelContext, ModelContextTool, ModelContextToolCall, ModelContextToolResult } from '#types/model-context.ts';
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
    #private;
    /**
     * Initializes the service and installs a `document.modelContext` polyfill
     * when native browser support is unavailable.
     *
     * @param owner - The Ember application owner instance.
     */
    constructor(owner: Owner);
    /**
     * Cleans up registered tools and removes the polyfill (if installed by this instance)
     * when the service is destroyed.
     */
    willDestroy(): void;
    /**
     * Registers a tool in the local registry and forwards it to the native
     * `document.modelContext` API when supported.
     *
     * @param tool - The tool definition to register.
     */
    registerTool: (tool: ModelContextTool) => void;
    /**
     * Unregisters a tool by name from the local registry and from the native
     * `document.modelContext` API when supported.
     *
     * @param name - The unique name of the tool to remove.
     */
    unregisterTool: (name: ModelContextTool["name"]) => void;
    /**
     * Replaces the entire set of registered tools with a new list.
     *
     * @param options - Options object containing the new list of tools.
     * @param options.tools - The tools that will replace the current context.
     */
    provideContext: ({ tools }: {
        tools: Array<ModelContextTool>;
    }) => void;
    /**
     * Retrieves a registered tool by its unique name.
     *
     * @param options - Lookup options.
     * @param options.name - The name of the tool to retrieve.
     * @returns The matching tool, or `undefined` if not found.
     */
    getTool({ name }: {
        name: ModelContextTool['name'];
    }): ModelContextTool | undefined;
    /**
     * Returns all currently registered tools.
     *
     * @returns An array of all registered tool definitions.
     */
    getTools: () => Array<ModelContextTool>;
    /**
     * Executes a registered tool sequentially through an internal promise queue.
     * If the tool does not exist, resolves with an error result instead of throwing.
     *
     * @param options - Execution arguments.
     * @param options.name - The name of the tool to execute.
     * @param options.args - The input arguments passed to the tool's `execute` handler.
     * @returns A promise resolving to the tool execution result.
     */
    executeTool: ({ name, args }: ModelContextToolCall) => Promise<ModelContextToolResult>;
}
declare module '@ember/service' {
    interface Registry {
        'webmcp-service': WebMcpService;
    }
}
//# sourceMappingURL=webmcp-service.d.ts.map