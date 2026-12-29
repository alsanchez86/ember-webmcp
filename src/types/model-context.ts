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
  provideContext: ({ tools }: { tools: Array<ModelContextTool> }) => void;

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
  name: string; // Unique identifier used to look up and invoke the tool.
  description: string; // Human- and model-readable explanation of what the tool does and when to use it.
  parameters?: ModelContextToolSchema; // Optional JSON Schema definition describing the expected input arguments.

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
  type: 'string' | 'number' | 'integer' | 'boolean' | 'array' | 'object'; // Primitive or structural JSON data type of the schema node.
  description?: string; // Optional description explaining the purpose or format of the value.
  properties?: Record<string, ModelContextToolSchema>; // Map of property names to their nested schemas (applicable when `type` is `'object'`).
  enum?: Array<unknown>; // Optional fixed list of allowed values.
  items?: ModelContextToolSchema; // Schema describing the elements of an array (applicable when `type` is `'array'`).
  required?: Array<string>; // List of required property names (applicable when `type` is `'object'`).
}

/**
 * Payload representing a request to invoke a registered tool.
 */
export interface ModelContextToolCall {
  name: ModelContextTool['name']; // Unique name of the tool to execute.
  args: unknown; // Input arguments to pass to the tool's `execute` handler.
}

/**
 * Standardized outcome returned after executing a `ModelContextTool`.
 */
export interface ModelContextToolResult {
  data: unknown; // Output payload produced by the tool execution.
  description: string; // Summary or diagnostic message describing the execution outcome.
  isError: boolean; // Indicates whether the tool execution failed.
  stopPlanning?: boolean; // Optional flag signaling the caller/agent to halt further planning steps.
}
