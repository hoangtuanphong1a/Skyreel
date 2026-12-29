import { DEMO_MSG, demoResponse } from './demo'

const body = async (r: Response) => (await r.json()) as { data?: unknown; message?: string }

it('bản demo tự có phiên: refresh, me, login đều trả khách xem thử', async () => {
  expect((await body(demoResponse('/auth/refresh', 'POST'))).data).toEqual({ accessToken: 'demo' })
  const me = await body(demoResponse('/auth/me', 'GET'))
  expect(me.data).toMatchObject({ username: 'demo', role: 'USER' })
  const r = await body(demoResponse('/auth/login', 'POST'))
  expect(r.data).toMatchObject({ accessToken: 'demo', user: { username: 'demo' } })
})

it('danh sách trống, việc cần máy chủ thì báo bản demo', async () => {
  expect((await body(demoResponse('/video-jobs', 'GET'))).data).toEqual([])
  expect((await body(demoResponse('/orders?x=1', 'GET'))).data).toEqual([])
  const r = demoResponse('/video-jobs', 'POST')
  expect(r.status).toBe(503)
  expect((await body(r)).message).toBe(DEMO_MSG)
})
