import { callLLM, AgentMessage, LLMPlan } from '../services/llmProviderService';

export interface AgentTool {
  name: string;
  description: string;
  input_schema: {
    type: 'object';
    properties: Record<string, unknown>;
    required?: string[];
  };
}

export interface AgentRunOptions {
  systemPrompt: string;
  userMessage: string;
  tools: AgentTool[];
  toolHandlers: Record<string, (input: Record<string, unknown>) => Promise<string>>;
  maxIterations?: number;
  /** 'free' → Groq llama-3.3-70b  |  'pro' → Anthropic claude-sonnet-4-6 */
  llmPlan?: LLMPlan;
}

export interface AgentResult {
  success: boolean;
  output: string;
  iterations: number;
  toolCallsLog: Array<{ tool: string; input: unknown; output: string }>;
  modelUsed: string;
}

/**
 * Core agentic loop.
 * Routes to Groq (free tier) or Anthropic Claude (pro tier) transparently.
 * Both providers support tool_use — format differences are handled in llmProviderService.
 */
export async function runAgent(options: AgentRunOptions): Promise<AgentResult> {
  const {
    systemPrompt,
    userMessage,
    tools,
    toolHandlers,
    maxIterations = 10,
    llmPlan = 'free',
  } = options;

  const messages: AgentMessage[] = [{ role: 'user', content: userMessage }];
  const toolCallsLog: Array<{ tool: string; input: unknown; output: string }> = [];
  let iterations = 0;

  while (iterations < maxIterations) {
    iterations++;

    const response = await callLLM({ plan: llmPlan, systemPrompt, messages, tools });

    // Add assistant turn to history
    messages.push(response.rawAssistantMessage);

    if (response.stopReason === 'end_turn') {
      return {
        success: true,
        output: response.textContent,
        iterations,
        toolCallsLog,
        modelUsed: llmPlan === 'free' ? 'groq/llama-3.3-70b-versatile' : 'anthropic/claude-sonnet-4-6',
      };
    }

    // Execute tool calls
    if (response.stopReason === 'tool_use') {
      for (const toolCall of response.toolCalls) {
        const handler = toolHandlers[toolCall.name];
        let toolOutput: string;

        if (!handler) {
          toolOutput = JSON.stringify({ error: `Unknown tool: ${toolCall.name}` });
        } else {
          try {
            toolOutput = await handler(toolCall.input);
          } catch (err: unknown) {
            const message = err instanceof Error ? err.message : String(err);
            toolOutput = JSON.stringify({ error: message });
          }
        }

        toolCallsLog.push({ tool: toolCall.name, input: toolCall.input, output: toolOutput });

        messages.push({ role: 'tool', content: toolOutput, tool_call_id: toolCall.id });
      }
    }
  }

  return {
    success: false,
    output: 'Agent reached maximum iterations without completing the task.',
    iterations,
    toolCallsLog,
    modelUsed: llmPlan === 'free' ? 'groq/llama-3.3-70b-versatile' : 'anthropic/claude-sonnet-4-6',
  };
}
