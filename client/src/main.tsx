import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { BrowserRouter } from 'react-router-dom'
import { ClerkProvider } from '@clerk/clerk-react'
import { dark } from '@clerk/themes'
import { SettingsProvider } from './contexts/SettingsContext'

const PUBLISHABLE_KEY = import.meta.env.VITE_CLERK_PUBLISHABLE_KEY

if (!PUBLISHABLE_KEY) {
    throw new Error('Add your Clerk Publishable Key to the .env file')
}

createRoot(document.getElementById('root')!).render(
    <ClerkProvider
        appearance={{
            theme: dark,
            variables: {
                colorPrimary: '#4f39f6',
                colorTextOnPrimaryBackground: '#ffffff'
            }
        }}
        publishableKey={PUBLISHABLE_KEY}>
            <BrowserRouter>
                <SettingsProvider>
                    <App />
                </SettingsProvider>
            </BrowserRouter>
    </ClerkProvider>
)
