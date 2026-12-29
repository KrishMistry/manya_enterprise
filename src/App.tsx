import React, { useEffect, useState } from 'react';
import { PageType, ServiceType } from './types';
import { COMPANY_DETAILS } from './data/companyData';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { InquiryModal } from './components/InquiryModal';
import { HomePage } from './components/pages/HomePage';
import { AboutPage } from './components/pages/AboutPage';
import { ServicesPage } from './components/pages/ServicesPage';
import { IndustriesPage } from './components/pages/IndustriesPage';
import { ContactPage } from './components/pages/ContactPage';
import { AdminPage } from './components/pages/AdminPage';

const PAGE_TITLES: Record<PageType, string> = {
  home: `${COMPANY_DETAILS.name} | ${COMPANY_DETAILS.tagline}`,
  about: `About Us | ${COMPANY_DETAILS.name}`,
  services: `Products & Services | ${COMPANY_DETAILS.name}`,
  industries: `Industries We Serve | ${COMPANY_DETAILS.name}`,
  contact: `Contact Us | ${COMPANY_DETAILS.name}`,
  admin: `Admin | ${COMPANY_DETAILS.name}`,
};

function normalizeRouteKey(raw: string): PageType {
  const key = raw.replace(/^[#/]+|\/+$/g, '').toLowerCase();
  if (key === 'about' || key === 'about-us') return 'about';
  if (key === 'services' || key === 'products') return 'services';
  if (key === 'industries' || key === 'projects') return 'industries';
  if (key === 'contact' || key === 'contact-us') return 'contact';
  if (key === 'admin') return 'admin';
  return 'home';
}

function getInitialPage(): PageType {
  if (window.location.hash) {
    return normalizeRouteKey(window.location.hash);
  }
  return normalizeRouteKey(window.location.pathname);
}

export function App() {
  const [currentPage, setCurrentPage] = useState<PageType>(getInitialPage);
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedService, setSelectedService] =
    useState<ServiceType>('ETP Plant Setup');

  useEffect(() => {
    document.title = PAGE_TITLES[currentPage];
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [currentPage]);

  useEffect(() => {
    const onRouteChange = () => setCurrentPage(getInitialPage());
    window.addEventListener('hashchange', onRouteChange);
    window.addEventListener('popstate', onRouteChange);
    return () => {
      window.removeEventListener('hashchange', onRouteChange);
      window.removeEventListener('popstate', onRouteChange);
    };
  }, []);

  if (currentPage === 'admin') return <AdminPage />;

  const handleNavigate = (page: PageType) => {
    setCurrentPage(page);
    const nextHash = page === 'home' ? '' : `#${page}`;
    if (window.location.hash !== nextHash) {
      if (nextHash) {
        window.location.hash = nextHash;
      } else if (window.history.replaceState) {
        window.history.replaceState(null, '', window.location.pathname + window.location.search);
      } else {
        window.location.hash = '';
      }
    }
  };

  const handleOpenInquiry = (service?: ServiceType) => {
    if (service) setSelectedService(service);
    setModalOpen(true);
  };

  return (
    <div className="min-h-screen flex flex-col bg-white text-[#1E293B]">
      <Navbar
        currentPage={currentPage}
        onNavigate={handleNavigate}
        onOpenInquiry={() => handleOpenInquiry('ETP Plant Setup')}
      />

      <main className="flex-1">
        {currentPage === 'home' && (
          <HomePage
            onNavigate={handleNavigate}
            onOpenInquiry={handleOpenInquiry}
          />
        )}
        {currentPage === 'about' && <AboutPage onNavigate={handleNavigate} />}
        {currentPage === 'services' && (
          <ServicesPage onOpenInquiry={handleOpenInquiry} />
        )}
        {currentPage === 'industries' && (
          <IndustriesPage
            onNavigate={handleNavigate}
            onOpenInquiry={handleOpenInquiry}
          />
        )}
        {currentPage === 'contact' && (
          <ContactPage initialService={selectedService} />
        )}
      </main>

      <Footer onNavigate={handleNavigate} />

      <InquiryModal
        open={modalOpen}
        initialService={selectedService}
        onClose={() => setModalOpen(false)}
      />
    </div>
  );
}

export default App;
