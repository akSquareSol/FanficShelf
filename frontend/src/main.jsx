import React from 'react'
import ReactDOM from 'react-dom/client'
import { createBrowserRouter, RouterProvider } from 'react-router-dom'
import './styles.css'
import RootLayout from './routes/RootLayout.jsx'
import HomePage from './routes/HomePage.jsx'
import LibraryPage from './routes/LibraryPage.jsx'
import UploadPage from './routes/UploadPage.jsx'
import RecommendationPage from './routes/RecommendationPage.jsx'
import ContactPage from './routes/ContactPage.jsx'
import AboutPage from './routes/AboutPage.jsx'
import ReportsPage from './routes/ReportsPage.jsx'

const router = createBrowserRouter([
  {
    path: '/',
    element: <RootLayout />,
    children: [
      { index: true, element: <HomePage /> },
      { path: 'library', element: <LibraryPage /> },
      { path: 'upload', element: <UploadPage /> },
      { path: 'recommendation', element: <RecommendationPage /> },
      { path: 'contact', element: <ContactPage /> },
      { path: 'about', element: <AboutPage /> },
      { path: 'reports', element: <ReportsPage /> }
    ]
  }
])

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <RouterProvider router={router} />
  </React.StrictMode>
)


