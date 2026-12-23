/// <reference types="jest" />
import { BadRequestException, ServiceUnavailableException } from '@nestjs/common';
import type { ConfigService } from '@nestjs/config';
import { AgentsService } from './agents';
import { creditCost } from './credits';

const cfg = (env: Record<string, string>) => ({ get: (k: string) => env[k] }) as unknown as ConfigService;
const PROMPT = 'Dự án: Nhà A\nẢnh 1: phối cảnh';

describe('AgentsService khi CLAUDE_AGENT_ENABLED tắt', () => {
  const svc = new AgentsService(cfg({ CLAUDE_AGENT_ENABLED: 'false', ANTHROPIC_API_KEY: 'x' }));

  it('không bật Claude dù có key', () => {
    expect(svc.claudeEnabled()).toBe(false);
    expect(() => svc.getClaude()).toThrow(ServiceUnavailableException);
  });

  it('prompt đúng khuôn chạy agent luật, không đụng Claude', async () => {
    const spy = jest.spyOn(svc, 'getClaude');
    const r = await svc.plan({ prompt: PROMPT, files: ['input/01.jpg'], images: ['/x/01.jpg'] });
    expect(r.agent).toBe('rule');
    expect(r.spec.hero?.img).toBe('input/01.jpg');
    expect(spy).not.toHaveBeenCalled();
  });

  it('prompt sai khuôn báo lỗi rõ ràng thay vì gọi Claude', async () => {
    const spy = jest.spyOn(svc, 'getClaude');
    await expect(svc.plan({ prompt: 'làm video đẹp', files: ['a.jpg'], images: ['/x/a.jpg'] })).rejects.toThrow(BadRequestException);
    expect(spy).not.toHaveBeenCalled();
  });
});

describe('AgentsService khi bật cờ', () => {
  it('thiếu key thì vẫn coi là tắt', () => {
    expect(new AgentsService(cfg({ CLAUDE_AGENT_ENABLED: 'true' })).claudeEnabled()).toBe(false);
  });
  it('đủ cờ + key thì bật (không gọi API trong test)', () => {
    expect(new AgentsService(cfg({ CLAUDE_AGENT_ENABLED: 'true', ANTHROPIC_API_KEY: 'x' })).claudeEnabled()).toBe(true);
  });
});

describe('creditCost', () => {
  const r = { perMTokIn: 200, perMTokOut: 1000, minToCall: 5 };
  it('không dùng token thì không trừ', () => expect(creditCost(0, 0, r)).toBe(0));
  it('dùng ít vẫn trừ tối thiểu 1', () => expect(creditCost(100, 10, r)).toBe(1));
  it('làm tròn lên', () => expect(creditCost(20_000, 3_000, r)).toBe(7)); // 4 + 3
});
