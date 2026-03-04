/**
 * LLM Provider Abstraction Layer
 *
 * FREE tier  → Groq (llama-3.3-70b-versatile) - OpenAI-compatible tool_use
 * PRO  tier  → Anthropic (claude-sonnet-4-6)  - Native tool_use
 *
 * Both providers expose the same `AgentMessage` interface so the base agent
 * doesn't need to know which backend it's talking to.
 */

import Anthropic from '@anthropic-ai/sdk';
import OpenAI from 'openai'; // used for Groq (OpenAI-compatible endpoint)
import { AgentTool } from '../agents/baseAgent';

export type LLMPlan = 'free' | 'pro';

export interface AgentMessage {
  role: 'user' | 'assistant' | 'tool';
  content: string | ContentBlock[];
  tool_call_id?: string;
}

export interface ContentBlock {
  type: 'text' | 'tool_use' | 'tool_result';
  id?: string;
  text?: string;
  name?: string;
  input?: Record<string, unknown>;
  tool_use_id?: string;
  content?: string;
}

export interface ProviderResponse {
  stopReason: 'end_turn' | 'tool_use';
  textContent: string;
  toolCalls: Array<{
    id: string;
    name: string;
    input: Record<string, unknown>;
  }>;
  /** Raw message to push back into history */
  rawAssistantMessage: AgentMessage;
}

// ─── Groq client (OpenAI-compatible) ──────────────────────────────────────────

const groqClient = new OpenAI({
  apiKey: process.env.GROQ_API_KEY || '',
  baseURL: 'https://api.groq.com/openai/v1',
});

// Model that supports tool_use on Groq
const GROQ_MODEL = 'llama-3.3-70b-versatile';

// ─── Anthropic client ─────────────────────────────────────────────────────────

const anthropicClient = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
const ANTHROPIC_MODEL = 'claude-sonnet-4-6';

// ─── Provider call ────────────────────────────────────────────────────────────

/**
 * Single turn call to the LLM provider.
 * Handles message format differences between Groq (OpenAI) and Anthropic.
 */
export async function callLLM(params: {
  plan: LLMPlan;
  systemPrompt: string;
  messages: AgentMessage[];
  tools: AgentTool[];
  maxTokens?: number;
}): Promise<ProviderResponse> {
  const { plan, systemPrompt, messages, tools, maxTokens = 8096 } = params;

  if (plan === 'free') {
    return callGroq({ systemPrompt, messages, tools, maxTokens });
  }
  return callAnthropic({ systemPrompt, messages, tools, maxTokens });
}

// ─── Groq (OpenAI format) ─────────────────────────────────────────────────────

async function callGroq(params: {
  systemPrompt: string;
  messages: AgentMessage[];
  tools: AgentTool[];
  maxTokens: number;
}): Promise<ProviderResponse> {
  const { systemPrompt, messages, tools, maxTokens } = params;

  // Convert to OpenAI message format
  const openAiMessages: OpenAI.Chat.ChatCompletionMessageParam[] = [
    { role: 'system', content: systemPrompt },
    ...messages.map(toOpenAiMessage),
  ];

  // Convert tools to OpenAI function-call format
  const openAiTools: OpenAI.Chat.ChatCompletionTool[] = tools.map((t) => ({
    type: 'function',
    function: {
      name: t.name,
      description: t.description,
      parameters: t.input_schema as Record<string, unknown>,
    },
  }));

  const response = await groqClient.chat.completions.create({
    model: GROQ_MODEL,
    max_tokens: maxTokens,
    messages: openAiMessages,
    tools: openAiTools.length > 0 ? openAiTools : undefined,
    tool_choice: openAiTools.length > 0 ? 'auto' : undefined,
  });

  const choice = response.choices[0];
  const msg = choice.message;
  const toolCalls = msg.tool_calls || [];

  const rawAssistantMessage: AgentMessage = {
    role: 'assistant',
    content: msg.content || '',
    // Attach tool call info for history reconstruction
  };

  // If there are tool calls, encode them into content so we can replay history
  if (toolCalls.length > 0) {
    const blocks: ContentBlock[] = toolCalls.map((tc) => ({
      type: 'tool_use' as const,
      id: tc.id,
      name: tc.function.name,
      input: JSON.parse(tc.function.arguments || '{}'),
    }));
    rawAssistantMessage.content = blocks;
  }

  return {
    stopReason: toolCalls.length > 0 ? 'tool_use' : 'end_turn',
    textContent: msg.content || '',
    toolCalls: toolCalls.map((tc) => ({
      id: tc.id,
      name: tc.function.name,
      input: JSON.parse(tc.function.arguments || '{}'),
    })),
    rawAssistantMessage,
  };
}

// ─── Anthropic (native format) ────────────────────────────────────────────────

async function callAnthropic(params: {
  systemPrompt: string;
  messages: AgentMessage[];
  tools: AgentTool[];
  maxTokens: number;
}): Promise<ProviderResponse> {
  const { systemPrompt, messages, tools, maxTokens } = params;

  const anthropicMessages = messages.map(toAnthropicMessage);

  const response = await anthropicClient.messages.create({
    model: ANTHROPIC_MODEL,
    max_tokens: maxTokens,
    system: systemPrompt,
    tools: tools as Anthropic.Tool[],
    messages: anthropicMessages,
  });

  const toolCalls = response.content
    .filter((b): b is Anthropic.ToolUseBlock => b.type === 'tool_use')
    .map((b) => ({ id: b.id, name: b.name, input: b.input as Record<string, unknown> }));

  const textBlock = response.content.find((b: Anthropic.ContentBlock): b is Anthropic.TextBlock => b.type === 'text');

  return {
    stopReason: response.stop_reason === 'tool_use' ? 'tool_use' : 'end_turn',
    textContent: textBlock?.text || '',
    toolCalls,
    rawAssistantMessage: {
      role: 'assistant',
      content: response.content as ContentBlock[],
    },
  };
}

// ─── Message format converters ────────────────────────────────────────────────

function toOpenAiMessage(msg: AgentMessage): OpenAI.Chat.ChatCompletionMessageParam {
  if (msg.role === 'tool') {
    return {
      role: 'tool',
      tool_call_id: msg.tool_call_id || '',
      content: typeof msg.content === 'string' ? msg.content : JSON.stringify(msg.content),
    };
  }

  if (msg.role === 'assistant') {
    // Reconstruct tool_calls from our ContentBlock format
    if (Array.isArray(msg.content)) {
      const toolBlocks = msg.content.filter((b) => b.type === 'tool_use');
      const textBlocks = msg.content.filter((b) => b.type === 'text');
      return {
        role: 'assistant',
        content: textBlocks.map((b) => b.text || '').join('') || null,
        tool_calls: toolBlocks.map((b) => ({
          id: b.id || '',
          type: 'function' as const,
          function: {
            name: b.name || '',
            arguments: JSON.stringify(b.input || {}),
          },
        })),
      };
    }
    return { role: 'assistant', content: msg.content as string };
  }

  return {
    role: msg.role as 'user',
    content: typeof msg.content === 'string' ? msg.content : JSON.stringify(msg.content),
  };
}

function toAnthropicMessage(msg: AgentMessage): Anthropic.MessageParam {
  if (msg.role === 'tool') {
    return {
      role: 'user',
      content: [{
        type: 'tool_result',
        tool_use_id: msg.tool_call_id || '',
        content: typeof msg.content === 'string' ? msg.content : JSON.stringify(msg.content),
      }],
    };
  }

  return {
    role: msg.role as 'user' | 'assistant',
    content: msg.content as Anthropic.ContentBlock[],
  };
}

/** Returns a display name for the model being used */
export function getModelName(plan: LLMPlan): string {
  return plan === 'free' ? `Groq ${GROQ_MODEL}` : `Anthropic ${ANTHROPIC_MODEL}`;
}
