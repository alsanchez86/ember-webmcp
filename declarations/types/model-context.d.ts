/**
 * Browser-facing WebMCP API exposed on `document.modelContext` for registering,
 * replacing, and discovering tools available to AI models.
 */
export interface ModelContext {
    /**
     * Registers a tool so it can be discovered and invoked through the model context.
     *
     * @param tool - The tool definition to register.
     */
    registerTool: (tool: ModelContextTool) => void;
    /**
     * Removes a previously registered tool by its unique name.
     *
     * @param name - The unique name of the tool to unregister.
     */
    unregisterTool: (name: ModelContextTool['name']) => void;
    /**
     * Replaces all currently registered tools with a new set of tools.
     *
     * @param options - Options object containing the replacement tools.
     * @param options.tools - The list of tools that will replace the current context.
     */
    provideContext: ({ tools }: {
        tools: Array<ModelContextTool>;
    }) => void;
    /**
     * Retrieves all tools currently registered in the model context.
     *
     * @returns An array of all registered tool definitions.
     */
    getTools: () => Array<ModelContextTool>;
}
/**
 * Definition of a tool that can be registered in a `ModelContext` and executed by a model.
 */
export interface ModelContextTool {
    name: string;
    description: string;
    parameters?: ModelContextToolSchema;
    /**
     * Handler invoked when the tool is called.
     *
     * @param args - Input arguments supplied by the caller.
     * @returns The execution result, either synchronously or as a promise.
     */
    execute: (args: ModelContextToolCall['args']) => Promise<ModelContextToolResult> | ModelContextToolResult;
}
/**
 * JSON Schema-like definition describing the structure and constraints of tool parameters.
 */
export interface ModelContextToolSchema {
    type: 'string' | 'number' | 'integer' | 'boolean' | 'array' | 'object';
    description?: string;
    properties?: Record<string, ModelContextToolSchema>;
    enum?: Array<unknown>;
    items?: ModelContextToolSchema;
    required?: Array<string>;
}
/**
 * Payload representing a request to invoke a registered tool.
 */
export interface ModelContextToolCall {
    name: ModelContextTool['name'];
    args: unknown;
}
/**
 * Standardized outcome returned after executing a `ModelContextTool`.
 */
export interface ModelContextToolResult {
    data: unknown;
    description: string;
    isError: boolean;
    stopPlanning?: boolean;
}
//# sourceMappingURL=model-context.d.ts.map