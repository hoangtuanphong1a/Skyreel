import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { resetAll } from '../../api/db'
import { useMediaFiles } from '../../api/media'
import { createVideoProject } from '../../api/projects'
import { useLang } from '../../i18n'
import * as info from '../../lib/mediaInfo'
import { signInAs } from '../../test/fakeUser'
import { useEditor } from '../store'
import { AudioSource } from './AudioSource'

it('tải nhạc lên: vào timeline, có tiếng thật, không xoá được khi đang dùng', async () => {
  await resetAll(); signInAs('month'); useLang.getState().setLang('vi'); useMediaFiles.setState({}, true)
  URL.createObjectURL = vi.fn(() => 'blob:x')
  vi.spyOn(info, 'probe').mockResolvedValue({ duration: 30, width: 0, height: 0 })
  await useEditor.getState().load((await createVideoProject('A')).id)
  const { container } = render(<AudioSource />)
  await userEvent.upload(container.querySelector<HTMLInputElement>('input[type=file]')!, new File(['x'], 'nhac.mp3', { type: 'audio/mpeg' }))
  await waitFor(() => expect(useEditor.getState().project!.audio).toMatchObject([{ track: 'music', mediaId: expect.any(String) }]))
  expect((await screen.findAllByText('nhac.mp3')).length).toBeGreaterThan(0)
  expect(screen.queryByRole('button', { name: 'Xoá nhac.mp3 khỏi máy' })).toBeNull()
  vi.restoreAllMocks()
})
