import { BadRequestException, Injectable, Logger, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { readFileSync } from 'node:fs';
import { extname } from 'node:path';
import { buildSpec, parsePrompt } from './prompt-parser';
import type { VideoSpec } from './spec';

export interface AgentInput {
  prompt: string;
  /** đường dẫn tuyệt đối tới ảnh khách gửi, theo thứ tự upload */
  images: string[];
  /** tên file ảnh dùng trong spec (tương đối theo thư mục job) */
  files: string[];
}
export interface AgentResult {
  spec: VideoSpec;
  usage?: { tokensIn: number; tokensOut: number };
}

/** Agent theo luật: đọc prompt mẫu bằng code. Miễn phí, không gọi mạng. */
export function ruleAgentPlan(input: AgentInput): AgentResult {
  const p = parsePrompt(input.prompt);
  if (p.missing.length) throw new BadRequestException(`Prompt chưa đúng khuôn, thiếu: ${p.missing.join(', ')}. Dùng prompt mẫu của SkyReel.`);
  return { spec: buildSpec(p, input.files) };
}

const SPEC_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['spec'],
  properties: { spec: { type: 'object', description: 'VideoSpec kiểu can-ho, đúng khuôn trong system prompt' } },
};

const SYSTEM = `Bạn là agent dựng video bất động sản của SkyReel. Bạn KHÔNG vẽ hình: bạn chỉ điền spec JSON cho kiểu video "can-ho".
Khuôn spec: { style:"can-ho", place?:{label,center:[lon,lat],note}, title?:[dòng1,dòng2], hero?:{img,chip,lines:[l1,l2]},
plan?:{img,floor,caption,headline:[l1,l2]}, rooms?:[{name,img,box:[x,y,w,h] tỉ lệ 0..1 trên ảnh layout}], price?:{code,value,unit}, specs?:[[nhãn,giá trị]] }.
Chỉ dùng tên file ảnh được cung cấp. Không bịa số liệu: thiếu thì bỏ trường. Chữ tiếng Việt, không dùng gạch ngang dài.`;

/**
 * Agent Claude. CHỈ được khởi tạo khi CLAUDE_AGENT_ENABLED=true (xem AgentsService).
 * Key đọc từ ANTHROPIC_API_KEY trong môi trường; không log, không ghi ra đâu.
 */
export class ClaudeAgent {
  // import động: khi cờ tắt, SDK không được nạp, không có client nào được tạo
  private client: any;
  constructor(private readonly model: string) {}

  private async sdk() {
    if (!this.client) {
      const { default: Anthropic } = await import('@anthropic-ai/sdk');
      this.client = new Anthropic();
    }
    return this.client;
  }

  private async call(content: any[]): Promise<AgentResult> {
    const client = await this.sdk();
    const res = await client.beta.messages.create({
      model: this.model,
      max_tokens: 16000,
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
      output_config: { effort: 'medium', format: { type: 'json_schema', schema: SPEC_SCHEMA } },
      system: SYSTEM,
      messages: [{ role: 'user', content }],
    });
    if (res.stop_reason === 'refusal') throw new BadRequestException('Agent từ chối yêu cầu này.');
    if (res.stop_reason === 'max_tokens') throw new ServiceUnavailableException('Agent trả lời bị cắt, thử lại.');
    const text = res.content.filter((b: any) => b.type === 'text').map((b: any) => b.text).join('');
    const spec = JSON.parse(text).spec as VideoSpec;
    return { spec: { ...spec, style: 'can-ho' }, usage: { tokensIn: res.usage.input_tokens, tokensOut: res.usage.output_tokens } };
  }

  /** Prompt tự do + ảnh → spec (Claude xem ảnh để gán vai trò và khoanh phòng). */
  plan(input: AgentInput): Promise<AgentResult> {
    const media = (p: string) => ({ '.png': 'image/png', '.webp': 'image/webp' })[extname(p).toLowerCase()] ?? 'image/jpeg';
    const content: any[] = [];
    input.images.forEach((p, i) => {
      content.push({ type: 'text', text: `Ảnh ${i + 1}: file "${input.files[i]}"` });
      content.push({ type: 'image', source: { type: 'base64', media_type: media(p), data: readFileSync(p).toString('base64') } });
    });
    content.push({ type: 'text', text: `Yêu cầu của khách:\n${input.prompt}` });
    return this.call(content);
  }

  /** Sửa spec theo lời khách ("đổi giá thành 4,5 tỷ, bỏ cảnh bếp"). */
  edit(spec: VideoSpec, instruction: string): Promise<AgentResult> {
    return this.call([{ type: 'text', text: `Spec hiện tại:\n${JSON.stringify(spec)}\n\nKhách muốn sửa:\n${instruction}\n\nTrả về spec đầy đủ sau khi sửa.` }]);
  }
}

@Injectable()
export class AgentsService {
  private readonly logger = new Logger(AgentsService.name);
  private claude?: ClaudeAgent;

  constructor(private readonly config: ConfigService) {}

  /** Cờ tắt (mặc định) thì mọi đường gọi Claude đều bị chặn tại đây. */
  claudeEnabled(): boolean {
    return this.config.get('CLAUDE_AGENT_ENABLED') === 'true' && !!this.config.get('ANTHROPIC_API_KEY');
  }

  /** Trả về agent Claude hoặc ném lỗi nếu chưa bật. Không bao giờ tạo ClaudeAgent khi cờ tắt. */
  getClaude(): ClaudeAgent {
    if (!this.claudeEnabled()) throw new ServiceUnavailableException('Agent AI chưa mở. Hiện chỉ dùng được prompt mẫu.');
    this.claude ??= new ClaudeAgent(this.config.get('CLAUDE_MODEL') || 'claude-opus-5-5');
    return this.claude;
  }

  /** Lập spec: prompt đúng khuôn thì đọc bằng luật (miễn phí); sai khuôn mới cần Claude. */
  async plan(input: AgentInput): Promise<AgentResult & { agent: 'rule' | 'claude' }> {
    try {
      return { ...ruleAgentPlan(input), agent: 'rule' };
    } catch (e) {
      if (!(e instanceof BadRequestException) || !this.claudeEnabled()) throw e;
      this.logger.log('Prompt không theo khuôn, chuyển cho agent Claude');
      return { ...(await this.getClaude().plan(input)), agent: 'claude' };
    }
  }
}
