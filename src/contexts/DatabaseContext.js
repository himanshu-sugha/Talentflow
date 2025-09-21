import React, { createContext, useContext, useEffect, useState } from 'react';
import Dexie from 'dexie';

// Initialize Dexie database
const db = new Dexie('TalentFlowDB');

db.version(1).stores({
  jobs: 'id, title, slug, status, tags, order, createdAt, updatedAt',
  candidates: 'id, name, email, stage, jobId, createdAt, updatedAt',
  assessments: 'jobId, sections, createdAt, updatedAt',
  assessmentResponses: 'id, assessmentId, candidateId, responses, submittedAt',
  timeline: 'id, candidateId, stage, note, createdAt, userId'
});

// Add indexes for better performance
db.version(2).stores({
  jobs: 'id, title, slug, status, tags, order, createdAt, updatedAt',
  candidates: 'id, name, email, stage, jobId, createdAt, updatedAt, [jobId+stage]',
  assessments: 'jobId, sections, createdAt, updatedAt',
  assessmentResponses: 'id, assessmentId, candidateId, responses, submittedAt, [assessmentId+candidateId]',
  timeline: 'id, candidateId, stage, note, createdAt, userId, [candidateId+createdAt]'
});

const DatabaseContext = createContext();

export const useDatabase = () => {
  const context = useContext(DatabaseContext);
  if (!context) {
    throw new Error('useDatabase must be used within a DatabaseProvider');
  }
  return context;
};

export const DatabaseProvider = ({ children }) => {
  const [isReady, setIsReady] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    const initializeDB = async () => {
      try {
        await db.open();
        setIsReady(true);
      } catch (err) {
        console.error('Failed to initialize database:', err);
        setError(err);
      }
    };

    initializeDB();
  }, []);

  const value = {
    db,
    isReady,
    error
  };

  return (
    <DatabaseContext.Provider value={value}>
      {children}
    </DatabaseContext.Provider>
  );
};

