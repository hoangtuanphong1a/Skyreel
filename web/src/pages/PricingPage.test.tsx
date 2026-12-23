import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { resetAll } from '../api/db'
import { signOut } from '../api/user'
import { Toaster } from '../ui/Toast'
import { PricingPage } from './PricingPage'

beforeEach(async () => { await resetAll(); await signOut() })

it('hiện giá 4 gói và báo sắp mở thanh toán', async () => {
  render(<MemoryRouter><PricingPage /><Toaster /></MemoryRouter>)
  for (const v of ['0đ', '299.000đ', '699.000đ', '1.990.000đ']) expect(screen.getByText(v)).toBeInTheDocument()
  await userEvent.click(screen.getAllByRole('button', { name: 'Nâng cấp' })[0])
  expect(await screen.findByText('Sắp mở thanh toán')).toBeInTheDocument()
})
