export type Capability = 'ok' | 'browser' | 'gpu'
export interface RenderStats { gpu: string; loadMs: number; renderMs: number; audioMs: number; frames: number; bytes: number; slow: number[] }
export interface RenderOptions {
  spec: Record<string, unknown>
  /** thư mục chứa compose.html, kết thúc bằng "/" */
  template: string
  audio?: ArrayBuffer
  from?: number
  to?: number
  skip?: number
  host?: HTMLElement
  signal?: AbortSignal
  onProgress?: (done: number, total: number, frame: HTMLCanvasElement) => void
}
export function check(): Promise<Capability>
export function render(o: RenderOptions): Promise<{ blob: Blob; stats: RenderStats }>
