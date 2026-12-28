export interface ModelContext {
  registerTool: (tool: ModelContextTool) => void;
  unregisterTool: (name: ModelContextTool['name']) => void;
  provideContext: ({ tools }: { tools: Array<ModelContextTool> }) => void;
  getTools: () => Array<ModelContextTool>;
}

export interface ModelContextTool {
  name: string;
  description: string;
  parameters?: ModelContextToolSchema;
  execute: (
    args: ModelContextToolCall['args'],
  ) => Promise<ModelContextToolResult> | ModelContextToolResult;
}

export interface ModelContextToolSchema {
  type: 'string' | 'number' | 'integer' | 'boolean' | 'array' | 'object';
  description?: string;
  properties?: Record<string, ModelContextToolSchema>;
  enum?: Array<unknown>;
  items?: ModelContextToolSchema;
  required?: Array<string>;
}

export interface ModelContextToolCall {
  name: ModelContextTool['name'];
  args: unknown;
}

export interface ModelContextToolResult {
  data: unknown;
  description: string;
  isError: boolean;
  stopPlanning?: boolean;
}
