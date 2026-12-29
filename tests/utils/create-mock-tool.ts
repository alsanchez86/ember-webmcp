import type { ModelContextTool } from '#types/model-context.ts';

/**
 * Creates a mock `ModelContextTool` for unit testing.
 *
 * @param options - Tool configuration options.
 * @param options.name - The unique name of the mock tool.
 * @param options.description - Optional custom description; defaults to a generated mock description.
 * @param options.execute - Optional execution handler; defaults to returning a successful stub result.
 * @returns A complete `ModelContextTool` object ready to be registered in `WebMcpService`.
 */
export function createMockTool({
  name,
  description,
  parameters,
  execute,
}: Pick<ModelContextTool, 'name'> & Partial<Omit<ModelContextTool, 'name'>>): ModelContextTool {
  const defaultExecute = () => ({
    data: `executed:${name}`,
    description: `Executed ${name}`,
    stopPlanning: false,
    isError: false,
  });

  return {
    name,
    description: description ?? `Mock description for ${name}`,
    parameters,
    execute: execute ?? defaultExecute,
  };
}
