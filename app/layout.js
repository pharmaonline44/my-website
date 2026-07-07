import './globals.css'
import { Toaster } from 'sonner'

export const metadata = {
  title: 'PRAKASH MEDS | Trusted Pharmaceutical Distribution Since 35+ Years',
  description: 'B2B Pharmaceutical Product Discovery Platform. Search thousands of medicines, brands, companies and salts. For Retail Medical Stores, Hospitals, Clinics and Healthcare Buyers.',
  keywords: 'pharmaceutical distribution, medicine wholesale, pharma stockist, B2B pharma, medical store supplies',
}

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className="antialiased">
        {children}
        <Toaster position="top-center" richColors />
      </body>
    </html>
  )
}
