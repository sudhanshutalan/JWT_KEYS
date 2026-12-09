import { permitsVendor, type Consent } from '../../config/integrations';
import { tools } from '../../data/tools';

const registryIds = new Set(tools.map(tool => tool.id));

type Event =
  | { event: 'theme_change'; theme: 'system' | 'light' | 'dark' }
  | { event: 'tool_open'; tool_id: string }
  | { event: 'tool_copy'; tool_id: string; success: boolean }
  | { event: 'tool_result'; tool_id: string; result: 'success' | 'failure' | 'unsupported' };

// Start with only these reviewed shapes; never forward the caller's object.
export function safeEvent(input: Event): Event | undefined {
  if (input.event === 'theme_change') {
    if (['system', 'light', 'dark'].includes(input.theme)) return { event: input.event, theme: input.theme };
    return;
  }
  if (!registryIds.has(input.tool_id)) return;
  switch (input.event) {
    case 'tool_open': return { event: input.event, tool_id: input.tool_id };
    case 'tool_copy':
      if (typeof input.success === 'boolean') return { event: input.event, tool_id: input.tool_id, success: input.success };
      break;
    case 'tool_result':
      if (['success', 'failure', 'unsupported'].includes(input.result)) {
        return { event: input.event, tool_id: input.tool_id, result: input.result };
      }
  }
}

export function track(input: Event, consent: Consent, dispatch: (event: Event) => void): void {
  if (!permitsVendor('ga4', consent)) return;
  const payload = safeEvent(input);
  if (payload) dispatch(payload);
}
