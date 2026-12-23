import '@testing-library/jest-dom/vitest'
import 'fake-indexeddb/auto'

// jsdom không có IntersectionObserver (motion whileInView cần)
class IO { observe() {} unobserve() {} disconnect() {} takeRecords() { return [] } }
;(globalThis as unknown as { IntersectionObserver: unknown }).IntersectionObserver ??= IO

// jsdom không có ResizeObserver (khung xem trước editor cần)
class RO { observe() {} unobserve() {} disconnect() {} }
;(globalThis as unknown as { ResizeObserver: unknown }).ResizeObserver ??= RO
