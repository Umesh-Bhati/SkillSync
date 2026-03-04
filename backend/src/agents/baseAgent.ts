import Anthropic from '@anthropic-ai/sdk';

export interface AgentTool {
  name: string;
  description: string;
  input_schema: {
    type: 'object';
    properties: Record<string, unknown>;
    required?: string[];
  };
}

export interface AgentToolResult {
  tool_use_id: string;
  content: string;
}

export interface AgentRunOptions {
  systemPrompt: string;
  userMessage: string;
  tools: AgentTool[];
  toolHandlers: Record<string, (input: Record<string, unknown>) => Promise<string>>;
  maxIterations?: number;
  model?: string;
}

export interface AgentResult {
  success: boolean;
  output: string;
  iterations: number;
  toolCallsLog: Array<{ tool: string; input: unknown; output: string }>;
}

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

/**
 * Core agentic loop: Runs a Claude agent with tool_use until it produces a final answer.
 * Each agent specializes in a specific task and has its own set of tools.
 */
export async function runAgent(options: AgentRunOptions): Promise<AgentResult> {
  const {
    systemPrompt,
    userMessage,
    tools,
    toolHandlers,
    maxIterations = 10,
    model = 'claude-sonnet-4-6',
  } = options;

  const messages: Anthropic.MessageParam[] = [
    { role: 'user', content: userMessage },
  ];

  const toolCallsLog: Array<{ tool: string; input: unknown; output: string }> = [];
  let iterations = 0;

  while (iterations < maxIterations) {
    iterations++;

    const response = await client.messages.create({
      model,
      max_tokens: 8096,
      system: systemPrompt,
      tools: tools as Anthropic.Tool[],
      messages,
    });

    // Push assistant response to message history
    messages.push({ role: 'assistant', content: response.content });

    // If Claude decided to stop, return the final text output
    if (response.stop_reason === 'end_turn') {
      const textBlock = response.content.find((b) => b.type === 'text');
      return {
        success: true,
        output: textBlock ? textBlock.text : '',
        iterations,
        toolCallsLog,
      };
    }

    // Process tool calls
    if (response.stop_reason === 'tool_use') {
      const toolResults: Anthropic.ToolResultBlockParam[] = [];

      for (const block of response.content) {
        if (block.type !== 'tool_use') continue;

        const handler = toolHandlers[block.name];
        let toolOutput: string;

        if (!handler) {
          toolOutput = JSON.stringify({ error: `Unknown tool: ${block.name}` });
        } else {
          try {
            toolOutput = await handler(block.input as Record<string, unknown>);
          } catch (err: unknown) {
            const message = err instanceof Error ? err.message : String(err);
            toolOutput = JSON.stringify({ error: message });
          }
        }

        toolCallsLog.push({ tool: block.name, input: block.input, output: toolOutput });
        toolResults.push({
          type: 'tool_result',
          tool_use_id: block.id,
          content: toolOutput,
        });
      }

      messages.push({ role: 'user', content: toolResults });
    }
  }

  return {
    success: false,
    output: 'Agent reached maximum iterations without completing the task.',
    iterations,
    toolCallsLog,
  };
}
