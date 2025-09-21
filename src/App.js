import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import Layout from './components/Layout';
import JobsBoard from './pages/JobsBoard';
import JobDetail from './pages/JobDetail';
import CandidatesList from './pages/CandidatesList';
import CandidateProfile from './pages/CandidateProfile';
import AssessmentBuilder from './pages/AssessmentBuilder';
import AssessmentForm from './pages/AssessmentForm';
import { DatabaseProvider } from './contexts/DatabaseContext';
import { MSWProvider } from './contexts/MSWContext';

function App() {
  return (
    <DatabaseProvider>
      <MSWProvider>
        <Router>
          <div className="App">
            <Layout>
              <Routes>
                <Route path="/" element={<JobsBoard />} />
                <Route path="/jobs" element={<JobsBoard />} />
                <Route path="/jobs/:jobId" element={<JobDetail />} />
                <Route path="/candidates" element={<CandidatesList />} />
                <Route path="/candidates/:candidateId" element={<CandidateProfile />} />
                <Route path="/assessments/:jobId" element={<AssessmentBuilder />} />
                <Route path="/assessments/:jobId/form" element={<AssessmentForm />} />
              </Routes>
            </Layout>
            <Toaster 
              position="top-right"
              toastOptions={{
                duration: 4000,
                style: {
                  background: '#363636',
                  color: '#fff',
                },
                success: {
                  duration: 3000,
                  iconTheme: {
                    primary: '#4ade80',
                    secondary: '#fff',
                  },
                },
                error: {
                  duration: 5000,
                  iconTheme: {
                    primary: '#ef4444',
                    secondary: '#fff',
                  },
                },
              }}
            />
          </div>
        </Router>
      </MSWProvider>
    </DatabaseProvider>
  );
}

export default App;

