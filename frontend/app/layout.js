import './globals.css';
import Navbar from '../components/Navbar';

export const metadata = {
    title: 'NoteMark - Personal Notes & Bookmark Manager',
    description: 'Organize your thoughts and bookmarks in one beautiful place',
};

export default function RootLayout({ children }) {
    return (
        <html lang="en" suppressHydrationWarning>
            <body className="antialiased min-h-screen">
                <Navbar />
                <main>{children}</main>
            </body>
        </html>
    );
}
